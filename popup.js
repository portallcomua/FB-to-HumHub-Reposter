document.addEventListener('DOMContentLoaded', async () => {
  const $ = (id) => document.getElementById(id);
  const status = $('status');
  const TRIAL_MS = 24 * 60 * 60 * 1000;
  const PAYMENT_URL = 'https://checkout.freemius.com/product/49637/plan/87701/';
  let trialStartedAt = null;
  let clockTimer = null;

  function renderTrial() {
    const clock = $('trialClock');
    const note = $('trialNote');
    if (!trialStartedAt) {
      clock.textContent = 'Ще не активовано';
      note.textContent = 'Відлік почнеться після першого збереження налаштувань.';
      return;
    }
    const remaining = Math.max(0, trialStartedAt + TRIAL_MS - Date.now());
    if (remaining <= 0) {
      clock.textContent = 'Пробний період завершився';
      clock.style.color = '#c62828';
      note.textContent = 'Для продовження публікації потрібна активна ліцензія.';
      return;
    }
    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    clock.style.color = '#0878ed';
    clock.textContent = String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
    note.textContent = 'Залишок пробного періоду (години : хвилини : секунди).';
  }

  const data = await chrome.storage.local.get(['siteUrl', 'apiToken', 'spacesList', 'trialStartedAt']);
  if (data.siteUrl) $('siteUrl').value = data.siteUrl;
  if (data.apiToken) $('apiToken').value = data.apiToken;
  if (data.spacesList) $('spacesList').value = data.spacesList;
  trialStartedAt = Number(data.trialStartedAt) || null;
  renderTrial();
  clockTimer = setInterval(renderTrial, 1000);
  window.addEventListener('unload', () => clearInterval(clockTimer));

  $('saveBtn').addEventListener('click', async () => {
    const rawUrl = $('siteUrl').value.trim();
    const apiToken = $('apiToken').value.trim();
    const spacesList = $('spacesList').value.trim();
    let siteUrl;
    try {
      const parsed = new URL(rawUrl);
      if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error();
      siteUrl = parsed.origin + parsed.pathname.replace(/\/$/, '');
    } catch (_) {
      status.style.color = '#c62828';
      status.textContent = 'Вкажіть коректну адресу HumHub, наприклад https://ukrbook.pp.ua';
      return;
    }
    if (!apiToken) {
      status.style.color = '#c62828';
      status.textContent = 'Вкажіть API Bearer Token.';
      return;
    }
    const stored = await chrome.storage.local.get(['trialStartedAt']);
    const firstActivation = Number(stored.trialStartedAt) || Date.now();
    chrome.storage.local.set({ siteUrl, apiToken, spacesList, trialStartedAt: firstActivation }, () => {
      status.style.color = chrome.runtime.lastError ? '#c62828' : '#188038';
      status.textContent = chrome.runtime.lastError
        ? 'Не вдалося зберегти: ' + chrome.runtime.lastError.message
        : 'Налаштування збережено. Пробний період — 24 години.';
      trialStartedAt = firstActivation;
      renderTrial();
    });
  });

  $('testBtn').addEventListener('click', async () => {
    $('testBtn').disabled = true;
    status.style.color = '#555';
    status.textContent = 'Перевіряю API HumHub...';
    try {
      const response = await chrome.runtime.sendMessage({ action: 'TEST_HUMHUB_CONNECTION' });
      if (!response?.success) throw new Error(response?.error || 'Невідома помилка');
      const user = response.data?.user || {};
      status.style.color = '#188038';
      status.textContent = 'Підключення успішне. API HumHub відповідає.' +
        (user.display_name ? '\nКористувач: ' + user.display_name : '');
    } catch (error) {
      status.style.color = '#c62828';
      status.textContent = 'Помилка підключення:\n' + (error.message || error);
    } finally {
      $('testBtn').disabled = false;
    }
  });
});