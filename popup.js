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
  let proActive = false;
  function setMessage(message, good = false) {
    status.style.color = good ? '#188038' : '#c62828';
    status.textContent = message;
  }
  function renderTrial() {
    const clock = $('trialClock');
    const note = $('trialNote');
    const accessLabel = $('accessLabel');
    if (proActive) {
      if (accessLabel) accessLabel.textContent = tr('active');
      clock.textContent = '✓';
      clock.style.color = '#188038';
      note.textContent = tr('paidLifetime');
      $('buyBtn').hidden = true;
      return;
    }
    if (accessLabel) accessLabel.textContent = tr('trial');
    $('buyBtn').hidden = false;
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

  function safeBannerHtml(raw) {
    const parsed = new DOMParser().parseFromString(String(raw || ''), 'text/html');
    const allowed = new Set(['A','IMG','DIV','SPAN','P','STRONG','EM','SMALL']);
    const walk = (node) => {
      Array.from(node.children).forEach(child => {
        if (!allowed.has(child.tagName)) {
          child.replaceWith(document.createTextNode(child.textContent || ''));
          return;
        }
        Array.from(child.attributes).forEach(attr => {
          if (!['href','src','alt','title','class'].includes(attr.name.toLowerCase())) child.removeAttribute(attr.name);
        });
        ['href','src'].forEach(name => {
          if (!child.hasAttribute(name)) return;
          try {
            const url = new URL(child.getAttribute(name), 'https://uaserver.pp.ua/');
            if (url.protocol !== 'https:') child.removeAttribute(name);
            else child.setAttribute(name, url.href);
          } catch (_) { child.removeAttribute(name); }
        });
        if (child.tagName === 'A') { child.target = '_blank'; child.rel = 'noopener noreferrer'; }
        walk(child);
      });
    };
    walk(parsed.body);
    return parsed.body.innerHTML;
  }

  async function loadProjectManagerBanner() {
    const slot = $('uapmAdContent');
    if (!slot) return;
    const slugs = ['fb-to-humhub-reposter-pro', 'fb-to-humhub-reposter'];
    const fragments = [];
    for (const slug of slugs) {
      try {
        const response = await fetch('https://uaserver.pp.ua/wp-json/uapm/v1/project-config/' + slug, {
          headers: { 'Accept': 'application/json' }, cache: 'no-store'
        });
        if (response.ok) {
          const config = await response.json();
          if (config?.project_banner_html) {
            const safe = safeBannerHtml(config.project_banner_html);
            if (safe.trim()) fragments.push(safe);
          }
          if (config?.all_projects_url) {
            const link = document.createElement('p');
            const a = document.createElement('a');
            a.href = config.all_projects_url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.textContent = tr('adLink');
            link.appendChild(a);
            fragments.push(link.outerHTML);
          }
        }
      } catch (_) {}
      try {
        const response = await fetch('https://uaserver.pp.ua/wp-json/uapm/v1/ad/' + slug, {
          headers: { 'Accept': 'application/json' }, cache: 'no-store'
        });
        if (response.ok) {
          const payload = await response.json();
          if (payload?.active && payload.html) {
            const safe = safeBannerHtml(payload.html);
            if (safe.trim()) fragments.push(safe);
          }
        }
      } catch (_) {}
      if (fragments.length) break;
    }
    if (fragments.length) slot.innerHTML = fragments.join('<div style="height:8px"></div>');
  }
  loadProjectManagerBanner();

  // Restore HumHub connection settings from Chrome Sync after reinstall.
  async function restoreSyncedSettings() {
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
  }
  try { await restoreSyncedSettings(); } catch (error) {
    console.warn('FB to HumHub: Chrome Sync settings could not be restored:', error);
  }

  const data = await chrome.storage.local.get(['siteUrl', 'apiToken', 'trialStartedAt']);
  if (data.siteUrl) $('siteUrl').value = data.siteUrl;
  if (data.apiToken) $('apiToken').value = data.apiToken;
  trialStartedAt = Number(data.trialStartedAt) || null;
  // Resolve whitelist/Freemius entitlement whenever the popup opens, before showing a trial countdown.
  if (data.siteUrl && data.apiToken) {
    try {
      const entitlement = await chrome.runtime.sendMessage({ action: 'CHECK_PRO_PAYMENT' });
      proActive = !!(entitlement?.success && entitlement.data?.valid === true);
      if (proActive) trialStartedAt = null;
    } catch (_) { proActive = false; }
  }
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
      // Request optional host permission immediately in the Save click gesture.
      // Awaiting another Chrome API first can discard the gesture and close the popup.
      const originPattern = site.origin + '/*';
      let granted = false;
      try {
        granted = await chrome.permissions.request({ origins: [originPattern] });
      } catch (permissionError) {
        throw new Error(tr('permissionDenied') + (permissionError?.message ? ' ' + permissionError.message : ''));
      }
      if (!granted) throw new Error(tr('permissionDenied'));

      const siteUrl = site.origin + site.pathname.replace(/\/$/, '');
      await chrome.storage.local.set({ siteUrl, apiToken });
      try {
        await chrome.storage.sync.set({ siteUrl, apiToken });
        setMessage(tr('saved'), true);
      } catch (syncError) {
        setMessage('Налаштування збережено на цьому пристрої, але Chrome Sync не зміг синхронізувати їх. Перевірте вільне місце в синхронізації.');
      }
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
      const humhubEmail = String(response.data?.user?.email || response.data?.user?.profile?.email || '').trim();
      if (/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(humhubEmail)) {
        const checkout = new URL('https://checkout.freemius.com/product/49637/plan/87701/');
        checkout.searchParams.set('user_email', humhubEmail);
        checkout.searchParams.set('readonly_user', 'true');
        $('buyBtn').href = checkout.toString();
      }
      const stored = await chrome.storage.local.get(['trialStartedAt']);
      if (!Number(stored.trialStartedAt)) {
        trialStartedAt = Date.now();
        await chrome.storage.local.set({ trialStartedAt, trialLastSeenAt: trialStartedAt });
      }
      const entitlement = await chrome.runtime.sendMessage({ action: 'CHECK_PRO_PAYMENT' }).catch(() => null);
      proActive = !!(entitlement?.success && entitlement.data?.valid === true);
      if (proActive) trialStartedAt = null;
      renderTrial();
      const spaces = await chrome.runtime.sendMessage({ action: 'GET_HUMHUB_SPACES' });
      if (spaces?.success) {
        setMessage(tr('testOk', {count: spaces.data.length}), true);
      } else {
        setMessage(tr('testOkNoSpaces'), true);
      }
    } catch (error) {
      setMessage(tr('connectionError') + '\n' + (error.message || error));
    } finally {
      $('testBtn').disabled = false;
    }
  });
});