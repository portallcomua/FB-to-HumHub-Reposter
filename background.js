const API_PREFIX = '/api/v1';
const TRIAL_DURATION_MS = 24 * 60 * 60 * 1000;
const FREEMIUS_PRODUCT_ID = 49637;
const FREEMIUS_PLAN_ID = 87701;
const PAYMENT_URL = 'https://checkout.freemius.com/product/49637/plan/87701/';

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'TEST_HUMHUB_CONNECTION') {
    testConnection()
      .then((data) => sendResponse({ success: true, data }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (request.action === 'PUBLISH_TO_HUMHUB') {
    handlePublish(request)
      .then((data) => sendResponse({ success: true, data }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function validateStoredLicense() {
  const state = await chrome.storage.local.get([
    'licenseKey', 'licenseUid', 'licenseInstallId', 'licensePlanId',
    'licenseLastVerifiedAt', 'licenseSiteUrl', 'siteUrl'
  ]);
  if (!state.licenseKey || !state.licenseUid || !state.licenseInstallId) return false;
  if (!state.siteUrl || state.licenseSiteUrl !== state.siteUrl) return false;

  const url = new URL(
    '/v1/products/' + FREEMIUS_PRODUCT_ID + '/installs/' +
    encodeURIComponent(state.licenseInstallId) + '/license.json',
    'https://api.freemius.com'
  );
  url.searchParams.set('uid', state.licenseUid);
  url.searchParams.set('license_key', state.licenseKey);

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      cache: 'no-store'
    });
    if (!response.ok) throw new Error('Freemius HTTP ' + response.status);
    const payload = await response.json();
    const license = payload.license || payload;
    const planId = Number(license.plan_id || payload.license_plan_id || state.licensePlanId);
    const expiration = license.expiration || null;
    const valid = planId === FREEMIUS_PLAN_ID &&
      license.is_cancelled !== true &&
      (!expiration || new Date(expiration.replace(' ', 'T') + (expiration.includes('Z') ? '' : 'Z')).getTime() > Date.now());

    if (!valid) {
      await chrome.storage.local.remove(['licenseActive', 'licenseLastVerifiedAt']);
      return false;
    }
    await chrome.storage.local.set({
      licenseActive: true,
      licensePlanId: planId,
      licenseLastVerifiedAt: Date.now()
    });
    return true;
  } catch (error) {
    const lastVerified = Number(state.licenseLastVerifiedAt) || 0;
    // Keep an already verified lifetime license usable during a temporary Freemius outage,
    // but never extend this offline grace beyond 24 hours.
    if (lastVerified && Date.now() - lastVerified <= 24 * 60 * 60 * 1000) return true;
    throw new Error('Не вдалося перевірити ліцензію у Freemius. Перевірте інтернет і повторіть. ' + error.message);
  }
}

async function assertTrialAvailable() {
  if (await validateStoredLicense()) return;

  const state = await chrome.storage.local.get(['trialStartedAt', 'trialLastSeenAt']);
  const started = Number(state.trialStartedAt);
  if (!started) {
    throw new Error('Спочатку збережіть налаштування та успішно перевірте підключення HumHub. Після цього почнеться 24-годинний пробний період.');
  }
  const now = Date.now();
  const lastSeen = Number(state.trialLastSeenAt) || 0;
  if (lastSeen && now + 5 * 60 * 1000 < lastSeen) {
    throw new Error('Виявлено зміну системного часу. Виправте дату й час пристрою та повторіть.');
  }
  if (now >= started + TRIAL_DURATION_MS) {
    throw new Error('24-годинний пробний період завершився. Активуйте довічну ліцензію: ' + PAYMENT_URL);
  }
  await chrome.storage.local.set({ trialLastSeenAt: now });
}

async function getSettings() {
  const settings = await chrome.storage.local.get(['siteUrl', 'apiToken', 'spacesList']);
  if (!settings.siteUrl || !settings.apiToken) {
    throw new Error('Спочатку вкажіть адресу HumHub і API Bearer Token у налаштуваннях розширення.');
  }

  let site;
  try { site = new URL(settings.siteUrl.trim()); }
  catch (_) { throw new Error('Неправильна адреса HumHub. Вкажіть повний URL, наприклад https://ukrbook.pp.ua'); }
  if (site.protocol !== 'https:') {
    throw new Error('Для безпечного підключення HumHub потрібен HTTPS.');
  }

  return {
    ...settings,
    siteUrl: site.origin + site.pathname.replace(/\/$/, ''),
    apiToken: settings.apiToken.trim()
  };
}

function apiUrl(siteUrl, path) {
  return new URL(API_PREFIX + path, siteUrl + '/').toString();
}

async function apiRequest(siteUrl, apiToken, path, options = {}) {
  const response = await fetch(apiUrl(siteUrl, path), {
    ...options,
    headers: {
      'Authorization': 'Bearer ' + apiToken,
      'Accept': 'application/json',
      ...(options.headers || {})
    },
    cache: 'no-store'
  });
  return readResponse(response);
}

async function readResponse(response) {
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch (_) { data = { message: text }; }
  }
  if (!response.ok) {
    const detail = data?.message || data?.error || data?.name || text || response.statusText;
    throw new Error('HumHub HTTP ' + response.status + ': ' + String(detail).slice(0, 700));
  }
  return data;
}

async function testConnection() {
  const { siteUrl, apiToken } = await getSettings();
  const user = await apiRequest(siteUrl, apiToken, '/auth/current');
  return { message: 'Підключення до HumHub успішне.', user };
}

async function resolveContentContainer(siteUrl, apiToken, spaceId) {
  const space = await apiRequest(siteUrl, apiToken, '/space/' + encodeURIComponent(spaceId));
  const containerId = space?.contentcontainer_id;
  if (!containerId || !/^\d+$/.test(String(containerId))) {
    throw new Error('HumHub не повернув contentcontainer_id для простору ID ' + spaceId + '. Публікацію скасовано.');
  }
  return { containerId: String(containerId), spaceName: space.name || ('ID ' + spaceId) };
}

async function handlePublish({ containerId: spaceId, message, imageUrls = [] }) {
  await assertTrialAvailable();
  const { siteUrl, apiToken } = await getSettings();
  const id = String(spaceId || '').trim();
  if (!/^\d+$/.test(id)) throw new Error('Некоректний ID простору HumHub: ' + id);
  if (!String(message || '').trim()) throw new Error('Не вдалося отримати текст допису Facebook.');

  const target = await resolveContentContainer(siteUrl, apiToken, id);
  const postData = await apiRequest(siteUrl, apiToken, '/post/container/' + encodeURIComponent(target.containerId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: { message: String(message).trim() } })
  });
  const postId = postData?.id;
  if (!postId) throw new Error('HumHub не повернув ID створеного допису. Відповідь: ' + JSON.stringify(postData).slice(0, 500));

  let attachedCount = 0;
  let failedImages = 0;
  const urls = [...new Set((Array.isArray(imageUrls) ? imageUrls : []).filter(url => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' &&
        (parsed.hostname === 'fbcdn.net' || parsed.hostname.endsWith('.fbcdn.net') ||
         parsed.hostname === 'facebook.com' || parsed.hostname.endsWith('.facebook.com'));
    } catch (_) { return false; }
  }))].slice(0, 10);

  if (urls.length) {
    const formData = new FormData();
    for (let i = 0; i < urls.length; i++) {
      try {
        const imageResponse = await fetch(urls[i], { method: 'GET', credentials: 'include', cache: 'no-store' });
        if (!imageResponse.ok) { failedImages++; continue; }
        const blob = await imageResponse.blob();
        if (!blob.type.startsWith('image/') || blob.size === 0 || blob.size > 20 * 1024 * 1024) { failedImages++; continue; }
        const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : blob.type.includes('gif') ? 'gif' : 'jpg';
        formData.append('files[]', blob, 'facebook-image-' + (i + 1) + '.' + ext);
        attachedCount++;
      } catch (error) {
        failedImages++;
        console.warn('Не вдалося завантажити зображення Facebook:', error);
      }
    }
    if (attachedCount) {
      await apiRequest(siteUrl, apiToken, '/post/' + encodeURIComponent(postId) + '/upload-files', {
        method: 'POST',
        body: formData
      });
    }
  }
  return {
    postId, spaceId: id, spaceName: target.spaceName, attachedCount, failedImages,
    message: failedImages
      ? 'Опубліковано у просторі «' + target.spaceName + '». Фото додано: ' + attachedCount + ', не вдалося завантажити: ' + failedImages + '.'
      : 'Опубліковано у просторі «' + target.spaceName + '».'
  };
}