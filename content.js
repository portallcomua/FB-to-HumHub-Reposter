(() => {
  let language = 'en';
  const tr = (key, vars) => HHLocale.t(key, language, vars);
  let targetHost = '';
  function refreshTargetHost(callback) {
    chrome.storage.local.get(['siteUrl'], data => {
      try { targetHost = data.siteUrl ? new URL(data.siteUrl).host : ''; } catch (_) { targetHost = ''; }
      if (callback) callback();
    });
  }
  function buttonLabel() { return tr('addToSite', { site: targetHost || 'HumHub' }); }
  function refreshButtonLabels() {
    refreshTargetHost(() => document.querySelectorAll('.hh-repost-btn').forEach(button => {
      button.textContent = isFacebookReel(article) ? tr('saveReel') : buttonLabel();
      button.setAttribute('aria-label', isFacebookReel(article) ? tr('saveReel') : tr('aria', { site: targetHost || 'HumHub' }));
    }));
  }
  refreshTargetHost(() => {
    document.querySelectorAll('.hh-repost-btn').forEach(button => {
      const reel = isFacebookReel(button.closest('[role="article"]') || document);
      button.textContent = reel ? tr('saveReel') : buttonLabel();
      button.setAttribute('aria-label', reel ? tr('saveReel') : tr('aria', { site: targetHost || 'HumHub' }));
    });
    queueScan();
  });
  let scanQueued = false;
  HHLocale.getLanguage(lang => { language = lang; queueScan(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.preferredLanguage) {
      HHLocale.getLanguage(lang => { language = lang; refreshButtonLabels(); });
    } else if (area === 'local' && changes.siteUrl) {
      refreshButtonLabels();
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
      if (article.closest('[data-testid="UFI2Comment/root"], [data-pagelet*="Comment"]')) return;
      if (article.querySelector(':scope .hh-repost-wrapper')) return;

      const actionBar = findActionBar(article);
      if (!actionBar) return;

      const wrapper = document.createElement('span');
      wrapper.className = 'hh-repost-wrapper';

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hh-repost-btn';
      button.textContent = buttonLabel();
      button.setAttribute('aria-label', tr('aria', { site: targetHost || 'HumHub' }));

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
      if (chrome.runtime.lastError) { showButtonError(button, tr('storageError')); return; }
      if (!data.siteUrl || !data.apiToken) { showButtonError(button, tr('configure')); return; }
      button.disabled = true;
      const previousLabel = button.textContent;
      button.textContent = tr('loadingSpaces');
      try {
        const response = await chrome.runtime.sendMessage({ action: 'GET_HUMHUB_SPACES' });
        if (!response?.success || !Array.isArray(response.data) || !response.data.length) {
          throw new Error(tr('noSpaces'));
        }
        if (isFacebookReel(article)) {
          const reelsSpace = response.data.find(space =>
            /^(reels?|рілз|рілзи|рилс|рилзы)$/i.test(String(space.name || '').trim())
          );
          if (reelsSpace) {
            await publishPost(article, reelsSpace.id, reelsSpace.name, button, true);
            return;
          }
        }

        const dropdown = document.createElement('div');
        dropdown.className = 'hh-space-dropdown';
        dropdown.setAttribute('role', 'menu');
        response.data.forEach((space) => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'hh-space-item';
          item.textContent = '➜ ' + space.name + ' (#' + space.id + ')';
          item.title = tr('spaceId', {id: space.id});
          item.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            dropdown.remove();
            publishPost(article, space.id, space.name, button, isFacebookReel(article));
          });
          dropdown.appendChild(item);
        });
        dropdown.style.position = 'fixed';
        dropdown.style.right = '12px';
        dropdown.style.top = '12px';
        dropdown.style.bottom = '12px';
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
        button.textContent = previousLabel || buttonLabel();
      }
    });
  }
  function showButtonError(button, message) {
    const previous = button.textContent;
    button.textContent = message;
    button.classList.add('hh-repost-error');
    setTimeout(() => {
      button.textContent = previous || tr('button');
      button.classList.remove('hh-repost-error');
    }, 3000);
  }

  function getPostText(article) {
    const primary = Array.from(article.querySelectorAll('[data-ad-preview="message"]'))
      .map(el => (el.innerText || el.textContent || '').trim())
      .filter(Boolean);
    if (primary.length) return [...new Set(primary)].join('\n\n');

    const blocks = Array.from(article.querySelectorAll('div[dir="auto"]'))
      .filter(el => !el.closest('[role="button"], [role="toolbar"], .hh-repost-wrapper'))
      .map(el => (el.innerText || '').trim())
      .filter(text => text.length > 20)
      .filter(text => !/^(like|comment|share|подобається|коментувати|поширити|нравится|комментировать)$/i.test(text));

    const unique = [];
    blocks.forEach(text => {
      if (!unique.some(existing => existing === text || existing.includes(text))) unique.push(text);
    });
    return unique.sort((a, b) => b.length - a.length)[0] || '';
  }

  function getImageUrls(article) {
    const urls = Array.from(article.querySelectorAll('img'))
      .filter(img => img.src && img.naturalWidth > 200 && img.naturalHeight > 150)
      .filter(img => /fbcdn|scontent|facebook/i.test(img.src))
      .map(img => img.src);
    return [...new Set(urls)].slice(0, 10);
  }

  function getFacebookReelUrl(article) {
    const link = Array.from(article.querySelectorAll('a[href]')).find(anchor => {
      try {
        const url = new URL(anchor.href, location.href);
        return (url.hostname === 'facebook.com' || url.hostname.endsWith('.facebook.com')) && /\/reel\//i.test(url.pathname);
      } catch (_) { return false; }
    });
    if (link) {
      const url = new URL(link.href, location.href);
      return url.origin + url.pathname;
    }
    try {
      const current = new URL(location.href);
      if ((current.hostname === 'facebook.com' || current.hostname.endsWith('.facebook.com')) && /\/reel\//i.test(current.pathname)) {
        return current.origin + current.pathname;
      }
    } catch (_) {}
    return '';
  }

  function isFacebookReel(article) {
    return !!getFacebookReelUrl(article);
  }

  async function publishPost(article, spaceId, spaceName, button, isReel = false) {
    button.disabled = true;
    button.textContent = tr('gettingPost');

    try {
      const sourceUrl = isReel ? getFacebookReelUrl(article) : '';
      const text = getPostText(article) || (sourceUrl ? 'Facebook Reel' : '');
      if (!text) throw new Error('Не вдалося знайти текст допису. Відкрийте допис повністю та повторіть.');

      const imageUrls = getImageUrls(article);
      button.textContent = tr('publishing', {name: spaceName});
      const response = await chrome.runtime.sendMessage({
        action: 'PUBLISH_TO_HUMHUB',
        containerId: spaceId,
        message: text,
        sourceUrl,
        contentType: isReel ? 'reel' : 'post',
        imageUrls
      });

      if (!response?.success) throw new Error(response?.error || 'Невідома помилка публікації');

      button.textContent = response.data?.message || (tr('published', {name: spaceName}));
      button.classList.add('hh-repost-success');
      console.info('FB to HumHub: publication complete', response.data);
    } catch (error) {
      console.error('FB to HumHub publication error:', error);
      button.textContent = tr('publishError') + ' ' + String(error.message || error).slice(0, 32);
      button.classList.add('hh-repost-error');
      alert(tr('publishError') + '\n\n' + (error.message || error));
    } finally {
      button.disabled = false;
      setTimeout(() => {
        button.textContent = buttonLabel();
        button.classList.remove('hh-repost-success', 'hh-repost-error');
      }, 6000);
    }
  }

  const observer = new MutationObserver(queueScan);
  if (document.body) observer.observe(document.body, { childList: true, subtree: true });
  queueScan();
})();
