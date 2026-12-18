document.addEventListener('DOMContentLoaded', async () => {
  const $ = (id) => document.getElementById(id);
  const status = $('status');
  const licenseStatus = $('licenseStatus');
  const TRIAL_MS = 24 * 60 * 60 * 1000;
  const PRODUCT_ID = 49637;
  const PLAN_ID = 87701;
  const PAYMENT_URL = 'https://checkout.freemius.com/product/49637/plan/87701/';
  let trialStartedAt = null;
  let clockTimer = null;

  function setMessage(node, message, good = false) {
    node.style.color = good ? '#188038' : '#c62828';
    node.textContent = message;
  }

  function renderTrial() {
    const clock = $('trialClock');
    const note = $('trialNote');
    if (!trialStartedAt) {
      clock.textContent = 'Ще не розпочато';
      note.textContent = 'Почнеться після збереження налаштувань і успішного тесту HumHub.';
      return;
    }
    const remaining = Math.max(0, trialStartedAt + TRIAL_MS - Date.now());
    if (remaining <= 0) {
      clock.textContent = 'Пробний період завершився';
      clock.style.color = '#c62828';
      note.textContent = 'Активуйте довічну ліцензію для продовження публікацій.';
      return;
    }
    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    clock.style.color = '#0878ed';
    clock.textContent = String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
    note.textContent = 'Залишок пробного періоду (години : хвилини : секунди).';
  }

  async function makeUid(siteUrl) {
    const canonical = new URL(siteUrl).origin.toLowerCase() + new URL(siteUrl).pathname.replace(/\\/$/, '');
    const bytes = new TextEncoder().encode('FB-to-HumHub-Reposter:' + canonical);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest).slice(0, 16), b => b.toString(16).padStart(2, '0')).join('');
  }

  function freemiusUrl(path) {
    return 'https://api.freemius.com/v1/products/' + PRODUCT_ID + path;
  }

  async function freemiusRequest(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: { 'Accept': 'application/json', ...(options.headers || {}) },
      cache: 'no-store'
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const code = payload.error?.code || payload.code || payload.error || '';
      const message = payload.error?.message || payload.message || 'Freemius HTTP ' + response.status;
      throw new Error((code ? code + ': ' : '') + message);
    }
    return payload;
  }

  async function validateLicense(showResult = true) {
    const saved = await chrome.storage.local.get([
      'licenseKey', 'licenseUid', 'licenseInstallId', 'licensePlanId',
      'licenseSiteUrl', 'siteUrl'
    ]);
    if (!saved.licenseKey || !saved.licenseUid || !saved.licenseInstallId) {
      $('licenseState').textContent = 'Ліцензія не активована';
      return false;
    }
    if (!saved.siteUrl || saved.licenseSiteUrl !== saved.siteUrl) {
      $('licenseState').textContent = 'Ліцензія прив’язана до іншого сайту HumHub';
      if (showResult) setMessage(licenseStatus, 'Деактивуйте ліцензію або поверніть адресу раніше прив’язаного HumHub.');
      return false;
    }
    const url = new URL(freemiusUrl('/installs/' + encodeURIComponent(saved.licenseInstallId) + '/license.json'));
    url.searchParams.set('uid', saved.licenseUid);
    url.searchParams.set('license_key', saved.licenseKey);
    const payload = await freemiusRequest(url.toString());
    const license = payload.license || payload;
    const planId = Number(license.plan_id || payload.license_plan_id || saved.licensePlanId);
    const expiry = license.expiration || null;
    const valid = planId === PLAN_ID && license.is_cancelled !== true &&
      (!expiry || new Date(expiry.replace(' ', 'T') + (expiry.includes('Z') ? '' : 'Z')).getTime() > Date.now());
    if (!valid) {
      await chrome.storage.local.remove(['licenseActive', 'licenseLastVerifiedAt']);
      $('licenseState').textContent = 'Ліцензія недійсна або скасована';
      if (showResult) setMessage(licenseStatus, 'Freemius не підтвердив активну ліцензію.');
      return false;
    }
    await chrome.storage.local.set({
      licenseActive: true,
      licensePlanId: planId,
      licenseLastVerifiedAt: Date.now()
    });
    $('licenseState').textContent = 'PRO активовано ✓';
    if (showResult) setMessage(licenseStatus, 'Ліцензію підтверджено Freemius. PRO активовано.', true);
    return true;
  }

  const data = await chrome.storage.local.get([
    'siteUrl', 'apiToken', 'spacesList', 'trialStartedAt', 'licenseKey', 'licenseActive'
  ]);
  if (data.siteUrl) $('siteUrl').value = data.siteUrl;
  if (data.apiToken) $('apiToken').value = data.apiToken;
  if (data.spacesList) $('spacesList').value = data.spacesList;
  if (data.licenseKey) $('licenseKey').value = data.licenseKey;
  trialStartedAt = Number(data.trialStartedAt) || null;
  renderTrial();
  clockTimer = setInterval(renderTrial, 1000);
  window.addEventListener('unload', () => clearInterval(clockTimer));
  if (data.licenseActive) {
    $('licenseState').textContent = 'Перевіряю ліцензію...';
    validateLicense(false).catch(error => {
      $('licenseState').textContent = 'Не вдалося перевірити ліцензію';
      setMessage(licenseStatus, error.message);
    });
  }

  $('saveBtn').addEventListener('click', async () => {
    const rawUrl = $('siteUrl').value.trim();
    const apiToken = $('apiToken').value.trim();
    const spacesList = $('spacesList').value.trim();
    let site;
    try {
      site = new URL(rawUrl);
      if (site.protocol !== 'https:' || site.username || site.password) throw new Error();
    } catch (_) {
      setMessage(status, 'Вкажіть коректну HTTPS-адресу HumHub, наприклад https://ukrbook.pp.ua');
      return;
    }
    if (!apiToken) { setMessage(status, 'Вкажіть API Bearer Token.'); return; }

    $('saveBtn').disabled = true;
    try {
      const originPattern = site.origin + '/*';
      const alreadyGranted = await chrome.permissions.contains({ origins: [originPattern] });
      if (!alreadyGranted) {
        const granted = await chrome.permissions.request({ origins: [originPattern] });
        if (!granted) throw new Error('Дозвіл на підключення до цього сайту не надано.');
      }
      const siteUrl = site.origin + site.pathname.replace(/\/$/, '');
      await chrome.storage.local.set({ siteUrl, apiToken, spacesList });
      setMessage(status, 'Налаштування збережено. Тепер натисніть «Перевірити підключення».', true);
    } catch (error) {
      setMessage(status, error.message);
    } finally {
      $('saveBtn').disabled = false;
    }
  });

  $('testBtn').addEventListener('click', async () => {
    $('testBtn').disabled = true;
    status.style.color = '#555';
    status.textContent = 'Перевіряю API HumHub...';
    try {
      const response = await chrome.runtime.sendMessage({ action: 'TEST_HUMHUB_CONNECTION' });
      if (!response?.success) throw new Error(response?.error || 'Невідома помилка');
      const user = response.data?.user || {};
      const stored = await chrome.storage.local.get(['trialStartedAt']);
      if (!Number(stored.trialStartedAt)) {
        trialStartedAt = Date.now();
        await chrome.storage.local.set({ trialStartedAt, trialLastSeenAt: trialStartedAt });
      }
      renderTrial();
      setMessage(status, 'Підключення успішне. Пробний період 24 години активовано.' +
        (user.display_name ? '\nКористувач: ' + user.display_name : ''), true);
    } catch (error) {
      setMessage(status, 'Помилка підключення:\n' + (error.message || error));
    } finally {
      $('testBtn').disabled = false;
    }
  });

  $('activateBtn').addEventListener('click', async () => {
    const licenseKey = $('licenseKey').value.trim();
    if (!licenseKey) { setMessage(licenseStatus, 'Вставте ліцензійний ключ Freemius.'); return; }
    $('activateBtn').disabled = true;
    licenseStatus.style.color = '#555';
    licenseStatus.textContent = 'Активую ліцензію у Freemius...';
    try {
      const settings = await chrome.storage.local.get(['siteUrl']);
      if (!settings.siteUrl) throw new Error('Спочатку збережіть HTTPS-адресу HumHub.');
      const saved = await chrome.storage.local.get(['licenseUid', 'licenseInstallId', 'licenseKey', 'licenseSiteUrl']);
      if (saved.licenseKey && saved.licenseInstallId &&
          (saved.licenseKey !== licenseKey || saved.licenseSiteUrl !== settings.siteUrl)) {
        throw new Error('Спочатку деактивуйте поточну ліцензію. Один ключ прив’язується до одного HumHub-сайту.');
      }
      const uid = saved.licenseUid || await makeUid(settings.siteUrl);
      if (saved.licenseKey && saved.licenseInstallId && saved.licenseKey === licenseKey) {
        await validateLicense(true);
        return;
      }
      const payload = await freemiusRequest(freemiusUrl('/licenses/activate.json'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid,
          license_key: licenseKey,
          title: 'HumHub: ' + settings.siteUrl,
          url: settings.siteUrl,
          version: chrome.runtime.getManifest().version
        })
      });
      const installId = payload.install_id || payload.install?.id || payload.id;
      const planId = Number(payload.license_plan_id || payload.license?.plan_id || payload.plan_id);
      if (!installId) throw new Error('Freemius не повернув install_id. Активацію не збережено.');
      if (planId !== PLAN_ID) throw new Error('Freemius повернув інший або невідомий тариф. Потрібен саме PRO Lifetime (Plan ID 87701).');
      await chrome.storage.local.set({
        licenseKey,
        licenseUid: uid,
        licenseInstallId: String(installId),
        licensePlanId: planId,
        licenseSiteUrl: settings.siteUrl,
        licenseActive: true,
        licenseLastVerifiedAt: 0
      });
      await validateLicense(true);
      await chrome.storage.local.remove(['trialStartedAt', 'trialLastSeenAt']);
      trialStartedAt = null;
      renderTrial();
    } catch (error) {
      setMessage(licenseStatus, 'Помилка активації: ' + error.message);
    } finally {
      $('activateBtn').disabled = false;
    }
  });

  $('deactivateBtn').addEventListener('click', async () => {
    const saved = await chrome.storage.local.get(['licenseKey', 'licenseUid', 'licenseInstallId']);
    if (!saved.licenseKey || !saved.licenseUid || !saved.licenseInstallId) {
      setMessage(licenseStatus, 'Немає активної ліцензії для деактивації.');
      return;
    }
    $('deactivateBtn').disabled = true;
    try {
      await freemiusRequest(freemiusUrl('/licenses/deactivate.json?fields=id%2Cname%2Cslug'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: saved.licenseUid,
          install_id: saved.licenseInstallId,
          license_key: saved.licenseKey
        })
      });
      await chrome.storage.local.remove([
        'licenseKey', 'licenseUid', 'licenseInstallId', 'licensePlanId', 'licenseSiteUrl',
        'licenseActive', 'licenseLastVerifiedAt'
      ]);
      $('licenseKey').value = '';
      $('licenseState').textContent = 'Ліцензію деактивовано';
      setMessage(licenseStatus, 'Ліцензію деактивовано у Freemius.', true);
    } catch (error) {
      setMessage(licenseStatus, 'Не вдалося деактивувати: ' + error.message);
    } finally {
      $('deactivateBtn').disabled = false;
    }
  });
});