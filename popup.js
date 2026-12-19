document.addEventListener('DOMContentLoaded', async () => {
  const $ = (id) => document.getElementById(id);
  const status = $('status');
  let language = 'en';
  const tr = (key, vars) => HHLocale.t(key, language, vars);

  function applyLanguage() {
    document.documentElement.lang = language;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = tr(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = tr(el.dataset.i18nPlaceholder); });
  }

  await new Promise(resolve => HHLocale.getLanguage(lang => { language = lang; resolve(); }));
  const languageSelect = $('language');
  const savedLanguage = await chrome.storage.local.get(['preferredLanguage']);
  languageSelect.value = savedLanguage.preferredLanguage || 'auto';
  applyLanguage();
  languageSelect.addEventListener('change', async () => {
    const selected = languageSelect.value;
    await chrome.storage.local.set({ preferredLanguage: selected === 'auto' ? '' : selected });
    language = selected === 'auto' ? HHLocale.systemLanguage() : selected;
    applyLanguage();
    renderTrial();
  });

  const TRIAL_MS = 24 * 60 * 60 * 1000;
  let trialStartedAt = null;
  let clockTimer = null;
  function setMessage(message, good = false) {
    status.style.color = good ? '#188038' : '#c62828';
    status.textContent = message;
  }
  function renderTrial() {
    const clock = $('trialClock');
    const note = $('trialNote');
    if (!trialStartedAt) {
      clock.textContent = tr('notStarted');
      note.textContent = tr('trialStart');
      return;
    }
    const remaining = Math.max(0, trialStartedAt + TRIAL_MS - Date.now());
    if (remaining <= 0) {
      clock.textContent = tr('trialExpired');
      clock.style.color = '#c62828';
      note.textContent = tr('buyContinue');
      return;
    }
    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    clock.style.color = '#0878ed';
    clock.textContent = String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
    note.textContent = tr('remaining');
  }

  const data = await chrome.storage.local.get(['siteUrl', 'apiToken', 'trialStartedAt']);
  if (data.siteUrl) $('siteUrl').value = data.siteUrl;
  if (data.apiToken) $('apiToken').value = data.apiToken;
  trialStartedAt = Number(data.trialStartedAt) || null;
  renderTrial();
  clockTimer = setInterval(renderTrial, 1000);
  window.addEventListener('unload', () => clearInterval(clockTimer));

  $('saveBtn').addEventListener('click', async () => {
    const rawUrl = $('siteUrl').value.trim();
    const apiToken = $('apiToken').value.trim();
    let site;
    try {
      site = new URL(rawUrl);
      if (site.protocol !== 'https:' || site.username || site.password) throw new Error();
    } catch (_) {
      setMessage(tr('invalidUrl'));
      return;
    }
    if (!apiToken) { setMessage(tr('enterToken')); return; }
    $('saveBtn').disabled = true;
    try {
      const originPattern = site.origin + '/*';
      const alreadyGranted = await chrome.permissions.contains({ origins: [originPattern] });
      if (!alreadyGranted) {
        const granted = await chrome.permissions.request({ origins: [originPattern] });
        if (!granted) throw new Error(tr('permissionDenied'));
      }
      const siteUrl = site.origin + site.pathname.replace(/\/$/, '');
      await chrome.storage.local.set({ siteUrl, apiToken });
      setMessage(tr('saved'), true);
    } catch (error) {
      setMessage(error.message);
    } finally {
      $('saveBtn').disabled = false;
    }
  });

  $('testBtn').addEventListener('click', async () => {
    $('testBtn').disabled = true;
    status.style.color = '#555';
    status.textContent = tr('testWait');
    try {
      const response = await chrome.runtime.sendMessage({ action: 'TEST_HUMHUB_CONNECTION' });
      if (!response?.success) throw new Error(response?.error || tr('unknownError'));
      const stored = await chrome.storage.local.get(['trialStartedAt']);
      if (!Number(stored.trialStartedAt)) {
        trialStartedAt = Date.now();
        await chrome.storage.local.set({ trialStartedAt, trialLastSeenAt: trialStartedAt });
      }
      renderTrial();
      const spaces = await chrome.runtime.sendMessage({ action: 'GET_HUMHUB_SPACES' });
      if (spaces?.success) {
        setMessage(tr('testOk', {count: spaces.data.length}), true);
      } else {
        setMessage(tr('testOkNoSpaces'), true);
      }
      // PRO entitlement is checked silently against the UAServer Pay Box.
      chrome.runtime.sendMessage({ action: 'CHECK_PRO_PAYMENT' }).catch(() => {});
    } catch (error) {
      setMessage(tr('connectionError') + '\n' + (error.message || error));
    } finally {
      $('testBtn').disabled = false;
    }
  });
});