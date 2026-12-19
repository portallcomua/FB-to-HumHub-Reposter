(() => {
  let language = 'en';
  const tr = (key, vars) => HHLocale.t(key, language, vars);
  const BUTTON_LABEL = tr('button');
  let scanQueued = false;
  HHLocale.getLanguage(lang => { language = lang; queueScan(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.preferredLanguage) {
      HHLocale.getLanguage(lang => { language = lang; document.querySelectorAll('.hh-repost-btn').forEach(button => { button.textContent = tr('button'); button.setAttribute('aria-label', tr('aria')); }); });
    }
  });

  function queueScan() {
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(() => {
      scanQueued = false;
      injectButtons();
    });
  }

  function findActionBar(article) {
    const candidates = Array.from(article.querySelectorAll('[role="button"]'));
    const action = candidates.find((el) => {
      const label = [
        el.getAttribute('aria-label') || '',
        el.getAttribute('data-testid') || '',
        el.innerText || ''
      ].join(' ').toLowerCase();
      return /like|подобається|нравится|комент|comment|коммент|share|поширити|поделиться/.test(label);
    });
    if (!action) return null;

    let node = action.parentElement;
    for (let i = 0; node && i < 5; i++, node = node.parentElement) {
      const text = (node.innerText || '').toLowerCase();
      if (text.length < 1200 && /like|подобається|нравится/.test(text) &&
          /comment|комент|коммент/.test(text)) {
        return node;
      }
    }
    return action.parentElement?.parentElement || action.parentElement;
  }

  function injectButtons() {
    if (!document.body) return;
    document.querySelectorAll('[role="article"]').forEach((article) => {
      if (article.querySelector(':scope .hh-repost-wrapper')) return;

      const actionBar = findActionBar(article);
      if (!actionBar) return;

      const wrapper = document.createElement('span');
      wrapper.className = 'hh-repost-wrapper';

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hh-repost-btn';
      button.textContent = tr('button');
      button.setAttribute('aria-label', tr('aria'));

      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        showSpaceMenu(wrapper, article, button);
      });

      wrapper.appendChild(button);
      actionBar.appendChild(wrapper);
    });
  }

  function showSpaceMenu(wrapper, article, button) {
    const existing = document.querySelector('.hh-space-dropdown');
    if (existing) {
      existing.remove();
      if (existing.dataset.owner === wrapper.dataset.owner) return;
    }

    chrome.storage.local.get(['siteUrl', 'apiToken'], async (data) => {
      if (chrome.runtime.lastError) {
        showButtonError(button, tr('storageError'));
        return;
      }
      if (!data.siteUrl || !data.apiToken) {
        showButtonError(button, tr('configure'));
        return;
      }

      button.disabled = true;
      const previousLabel = button.textContent;
      button.textContent = tr('loadingSpaces');
      try {
        const response = await chrome.runtime.sendMessage({ action: 'GET_HUMHUB_SPACES' });
        if (!response?.success || !Array.isArray(response.data) || !response.data.length) {
          throw new Error(response?.error || tr('noSpaces'));
        }

        const dropdown = document.createElement('div');
        dropdown.className = 'hh-space-dropdown';
        dropdown.setAttribute('role', 'menu');

        response.data.forEach((space) => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'hh-space-item';
          item.textContent = '➜ ' + space.name;
          item.title = tr('spaceId', {id: space.id});
          item.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            dropdown.remove();
            publishPost(article, space.id, space.name, button);
          });
          dropdown.appendChild(item);
        });

        const rect = wrapper.getBoundingClientRect();
        dropdown.style.position = 'fixed';
        dropdown.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 240)) + 'px';
        dropdown.style.top = Math.max(8, Math.min(rect.top - 8, window.innerHeight - 220)) + 'px';
        dropdown.dataset.owner = String(Date.now());
        document.body.appendChild(dropdown);

        const closeMenu = (event) => {
          if (!dropdown.contains(event.target) && !wrapper.contains(event.target)) {
            dropdown.remove();
            document.removeEventListener('click', closeMenu, true);
            document.removeEventListener('keydown', onKey, true);
          }
        };
        const onKey = (event) => {
          if (event.key === 'Escape') {
            dropdown.remove();
            document.removeEventListener('click', closeMenu, true);
            document.removeEventListener('keydown', onKey, true);
          }
        };
        setTimeout(() => {
          document.addEventListener('click', closeMenu, true);
          document.addEventListener('keydown', onKey, true);
        }, 0);
      } catch (error) {
        showButtonError(button, String(error.message || error).slice(0, 50));
      } finally {
        button.disabled = false;
        button.textContent = previousLabel || tr('button');
      }
    });
  }
