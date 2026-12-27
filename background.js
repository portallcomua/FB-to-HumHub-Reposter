const API_PREFIX = '/api/v1';
const TRIAL_DURATION_MS = 24 * 60 * 60 * 1000;
const UPB_LICENSE_STATUS_URL = 'https://uaserver.pp.ua/wp-json/upb/v1/license/status';
const UPB_SERVICE_ID = '67';
const PAYMENT_URL = 'https://checkout.freemius.com/product/49637/plan/87701/';

// Keep connection settings in Chrome Sync so they can be restored after reinstall.
chrome.runtime.onInstalled.addListener(async () => {
  try {
    const keys = ['siteUrl', 'apiToken'];
    const [local, synced] = await Promise.all([
      chrome.storage.local.get(keys),
      chrome.storage.sync.get(keys)
    ]);
    const restored = {};
    keys.forEach(key => {
      if (typeof synced[key] === 'string' && synced[key]) restored[key] = synced[key];
      else if (typeof local[key] === 'string' && local[key]) restored[key] = local[key];
    });
    if (Object.keys(restored).length) {
      await Promise.all([
        chrome.storage.local.set(restored),
        chrome.storage.sync.set(restored)
      ]);
    }
  } catch (error) {
    console.warn('FB to HumHub: could not migrate settings to Chrome Sync:', error);
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'TEST_HUMHUB_CONNECTION') {
    testConnection()
      .then((data) => sendResponse({ success: true, data }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (request.action === 'CHECK_PRO_PAYMENT') {
    checkProPayment()
      .then((data) => sendResponse({ success: true, data }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (request.action === 'GET_HUMHUB_SPACES') {
    listHumHubSpaces()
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

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

async function checkProPayment() {
  const settings = await chrome.storage.local.get(['siteUrl', 'licenseSiteUrl']);
  if (!settings.siteUrl) throw new Error('HumHub site is not configured.');
  const { siteUrl, apiToken } = await getSettings();
  const site = new URL(siteUrl);
  let email = '';
  try {
    const current = await apiRequest(siteUrl, apiToken, '/auth/current');
    email = normalizeEmail(current?.email || current?.user?.email || current?.profile?.email || '');
  } catch (_) {
    // Domain whitelist checks remain available even when the API omits the user's email.
  }

  const url = new URL(UPB_LICENSE_STATUS_URL);
  url.searchParams.set('service', UPB_SERVICE_ID);
  url.searchParams.set('domain', site.hostname);
  if (email) url.searchParams.set('email', email);
  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { 'Accept': 'application/json' },
    cache: 'no-store'
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || 'UAServer license service returned HTTP ' + response.status + '.');
  if (payload.valid !== true || !['active', 'unlimited'].includes(payload.status) || payload.environment === 'sandbox') {
    await chrome.storage.local.remove(['licenseActive', 'licenseLastVerifiedAt']);
    const error = new Error('PRO entitlement is not active for this HumHub domain.');
    error.paymentInvalid = true;
    throw error;
  }
  const now = Date.now();
  await chrome.storage.local.set({
    licenseActive: true,
    licenseExpires: Number(payload.expires) || 0,
    licenseEnvironment: payload.environment || 'production',
    licenseSiteUrl: settings.siteUrl,
    licenseLastVerifiedAt: now
  });
  await chrome.storage.local.remove(['trialStartedAt', 'trialLastSeenAt']);
  return { valid: true, lifetime: payload.lifetime === true || !Number(payload.expires), expires: Number(payload.expires) || 0 };
}
async function validateStoredLicense() {
  const state = await chrome.storage.local.get([
    'licenseActive', 'licenseLastVerifiedAt', 'licenseSiteUrl', 'siteUrl'
  ]);
  if (!state.siteUrl) return false;
  if (state.licenseSiteUrl && state.licenseSiteUrl !== state.siteUrl) return false;

  // Check every time before publishing so a completed Freemius purchase activates
  // automatically without a separate email field or activation button.
  try {
    await checkProPayment();
    return true;
  } catch (error) {
    if (error.paymentInvalid) return false;
    const lastVerified = Number(state.licenseLastVerifiedAt) || 0;
    // A prior confirmed PRO entitlement survives a temporary UAServer outage.
    if (state.licenseActive && lastVerified && Date.now() - lastVerified <= 24 * 60 * 60 * 1000) return true;
    // The free trial must keep working when the license service is temporarily unavailable.
    return false;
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
    throw new Error('24-годинний пробний період завершився. Придбайте PRO: ' + PAYMENT_URL);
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

async function listHumHubSpaces() {
  const { siteUrl, apiToken } = await getSettings();
  const candidates = [];
  let pages = 1;
  for (let page = 1; page <= Math.min(pages, 100); page++) {
    const response = await apiRequest(siteUrl, apiToken, '/space?page=' + page + '&limit=50');
    const results = Array.isArray(response?.results) ? response.results
      : Array.isArray(response) ? response
      : Array.isArray(response?.items) ? response.items : [];
    candidates.push(...results);
    pages = Number(response?.pages) || (results.length === 50 ? page + 1 : page);
    if (!results.length) break;
  }
  const spaces = candidates
    .filter(space => space && /^\d+$/.test(String(space.id || space.space_id || '')) && String(space.name || space.title || '').trim())
    .map(space => ({ id: String(space.id || space.space_id), name: String(space.name || space.title).trim() }))
    .filter((space, index, all) => all.findIndex(item => item.id === space.id) === index)
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!spaces.length) throw new Error('No accessible HumHub spaces were returned by the REST API.');
  await chrome.storage.local.set({ spacesCache: spaces, spacesCacheAt: Date.now() });
  return spaces;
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

async function handlePublish({ containerId: spaceId, message, imageUrls = [], sourceUrl = '', contentType = 'post' }) {
  await assertTrialAvailable();
  const { siteUrl, apiToken } = await getSettings();
  const id = String(spaceId || '').trim();
  if (!/^\\d+$/.test(id)) throw new Error('Некоректний ID простору HumHub: ' + id);

  const safeSourceUrl = (() => {
    try {
      const url = new URL(sourceUrl);
      return url.protocol === 'https:' && (url.hostname === 'facebook.com' || url.hostname.endsWith('.facebook.com')) &&
        (/\\/reel\\//i.test(url.pathname) || /\\/videos?\\//i.test(url.pathname))
        ? url.origin + url.pathname : '';
    } catch (_) { return ''; }
  })();
  const postMessage = [String(message || '').trim(), safeSourceUrl].filter(Boolean).join('\\n\\n');
  if (!postMessage) throw new Error('Не вдалося отримати текст або посилання на допис Facebook.');

  const target = await resolveContentContainer(siteUrl, apiToken, id);
  const postData = await apiRequest(siteUrl, apiToken, '/post/container/' + encodeURIComponent(target.containerId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: { message: postMessage } })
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
