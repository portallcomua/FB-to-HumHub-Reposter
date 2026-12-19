const API_PREFIX = '/api/v1';
const TRIAL_DURATION_MS = 24 * 60 * 60 * 1000;
const UPB_LICENSE_STATUS_URL = 'https://uaserver.pp.ua/wp-json/upb/v1/license/status';
const UPB_SERVICE_ID = '67';
const PAYMENT_URL = 'https://checkout.freemius.com/product/49637/plan/87701/';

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

async function listHumHubSpaces() {
  const { siteUrl, apiToken } = await getSettings();
  const response = await apiRequest(siteUrl, apiToken, '/space');
  const candidates = Array.isArray(response) ? response
    : Array.isArray(response?.results) ? response.results
    : Array.isArray(response?.items) ? response.items
    : Array.isArray(response?.data) ? response.data
    : Array.isArray(response?.spaces) ? response.spaces
    : Array.isArray(response?.data?.results) ? response.data.results : [];
  const spaces = candidates
    .filter(space => space && /^\\d+$/.test(String(space.id || space.space_id || '')) && String(space.name || space.title || '').trim())
    .map(space => ({ id: String(space.id || space.space_id), name: String(space.name || space.title).trim() }))
    .filter((space, index, all) => all.findIndex(item => item.id === space.id) === index)
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!spaces.length) throw new Error('No accessible HumHub spaces were returned by the REST API.');
  await chrome.storage.local.set({ spacesCache: spaces, spacesCacheAt: Date.now() });
  return spaces;
}
