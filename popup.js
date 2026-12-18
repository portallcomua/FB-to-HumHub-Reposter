document.addEventListener('DOMContentLoaded', async () => {
  const $ = (id) => document.getElementById(id);
  const status = $('status');

  chrome.storage.local.get(['siteUrl', 'apiToken', 'spacesList'], (data) => {
    if (data.siteUrl) $('siteUrl').value = data.siteUrl;
    if (data.apiToken) $('apiToken').value = data.apiToken;
    if (data.spacesList) $('spacesList').value = data.spacesList;
  });

  $('saveBtn').addEventListener('click', () => {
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

    chrome.storage.local.set({ siteUrl, apiToken, spacesList }, () => {
      status.style.color = chrome.runtime.lastError ? '#c62828' : '#188038';
      status.textContent = chrome.runtime.lastError
        ? 'Не вдалося зберегти: ' + chrome.runtime.lastError.message
        : 'Налаштування збережено.';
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