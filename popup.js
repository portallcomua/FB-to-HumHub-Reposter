document.addEventListener('DOMContentLoaded', async () => {
  const $ = (id) => document.getElementById(id);
  const status = $('status');
  const licenseStatus = $('licenseStatus');
  const TRIAL_MS = 24 * 60 * 60 * 1000;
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
      clock.textContent = 'Not started';
      note.textContent = 'Starts after saving settings and successfully testing the HumHub connection.';
      return;
    }
    const remaining = Math.max(0, trialStartedAt + TRIAL_MS - Date.now());
    if (remaining <= 0) {
      clock.textContent = 'Trial expired';
      clock.style.color = '#c62828';
      note.textContent = 'Purchase PRO to continue publishing.';
      return;
    }
    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    clock.style.color = '#0878ed';
    clock.textContent = String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
    note.textContent = 'Time remaining (hours : minutes : seconds).';
  }

  const data = await chrome.storage.local.get([
    'siteUrl', 'apiToken', 'spacesList', 'trialStartedAt', 'purchaseEmail', 'licenseActive'
  ]);
  if (data.siteUrl) $('siteUrl').value = data.siteUrl;
  if (data.apiToken) $('apiToken').value = data.apiToken;
  if (data.spacesList) $('spacesList').value = data.spacesList;
  if (data.purchaseEmail) $('purchaseEmail').value = data.purchaseEmail;
  trialStartedAt = Number(data.trialStartedAt) || null;
  renderTrial();
  clockTimer = setInterval(renderTrial, 1000);
  window.addEventListener('unload', () => clearInterval(clockTimer));
  if (data.licenseActive) $('licenseState').textContent = 'Checking PRO status...';

  $('purchaseEmail').addEventListener('change', async () => {
    await chrome.storage.local.set({ purchaseEmail: $('purchaseEmail').value.trim().toLowerCase() });
  });

  // If the customer entered their checkout email before purchasing, verify again when the popup is reopened.
  if (data.purchaseEmail) {
    $('activateBtn').disabled = true;
    licenseStatus.style.color = '#555';
    licenseStatus.textContent = 'Checking purchase status with UAServer...';
    chrome.runtime.sendMessage({ action: 'CHECK_PRO_PAYMENT', email: data.purchaseEmail })
      .then((response) => {
        if (!response?.success) throw new Error(response?.error || 'Purchase not confirmed yet.');
        $('licenseState').textContent = 'PRO activated ✓';
        trialStartedAt = null;
        renderTrial();
        setMessage(licenseStatus, 'Payment confirmed. Lifetime PRO is active.', true);
      })
      .catch((error) => {
        $('licenseState').textContent = 'PRO is not activated';
        setMessage(licenseStatus, error.message);
      })
      .finally(() => { $('activateBtn').disabled = false; });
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
      setMessage(status, 'Enter a valid HTTPS HumHub URL, for example https://your-community.com');
      return;
    }
    if (!apiToken) { setMessage(status, 'Enter your API Bearer Token.'); return; }

    $('saveBtn').disabled = true;
    try {
      const originPattern = site.origin + '/*';
      const alreadyGranted = await chrome.permissions.contains({ origins: [originPattern] });
      if (!alreadyGranted) {
        const granted = await chrome.permissions.request({ origins: [originPattern] });
        if (!granted) throw new Error('Permission to connect to this website was not granted.');
      }
      const siteUrl = site.origin + site.pathname.replace(/\/$/, '');
      await chrome.storage.local.set({ siteUrl, apiToken, spacesList });
      setMessage(status, 'Settings saved. Now click “Test HumHub connection”.', true);
    } catch (error) {
      setMessage(status, error.message);
    } finally {
      $('saveBtn').disabled = false;
    }
  });

  $('testBtn').addEventListener('click', async () => {
    $('testBtn').disabled = true;
    status.style.color = '#555';
    status.textContent = 'Testing HumHub API...';
    try {
      const response = await chrome.runtime.sendMessage({ action: 'TEST_HUMHUB_CONNECTION' });
      if (!response?.success) throw new Error(response?.error || 'Unknown error');
      const user = response.data?.user || {};
      const stored = await chrome.storage.local.get(['trialStartedAt']);
      if (!Number(stored.trialStartedAt)) {
        trialStartedAt = Date.now();
        await chrome.storage.local.set({ trialStartedAt, trialLastSeenAt: trialStartedAt });
      }
      renderTrial();
      setMessage(status, 'Connection successful. Your 24-hour trial is now active.' +
        (user.display_name ? '\nConnected as: ' + user.display_name : ''), true);
    } catch (error) {
      setMessage(status, 'Connection error:\n' + (error.message || error));
    } finally {
      $('testBtn').disabled = false;
    }
  });

  $('activateBtn').addEventListener('click', async () => {
    const email = $('purchaseEmail').value.trim();
    if (!email) { setMessage(licenseStatus, 'Enter the email address used for your purchase.'); return; }
    $('activateBtn').disabled = true;
    licenseStatus.style.color = '#555';
    licenseStatus.textContent = 'Checking your payment with UAServer...';
    try {
      const response = await chrome.runtime.sendMessage({ action: 'CHECK_PRO_PAYMENT', email });
      if (!response?.success) throw new Error(response?.error || 'Payment could not be verified.');
      $('licenseState').textContent = 'PRO activated ✓';
      trialStartedAt = null;
      renderTrial();
      setMessage(licenseStatus, response.data.lifetime
        ? 'Payment confirmed. Lifetime PRO is now active for this HumHub setup.'
        : 'Payment confirmed. PRO is now active.', true);
    } catch (error) {
      $('licenseState').textContent = 'PRO is not activated';
      setMessage(licenseStatus, error.message);
    } finally {
      $('activateBtn').disabled = false;
    }
  });
});
