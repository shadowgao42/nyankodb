/* The event views share a region, while each view owns its filters. */
(() => {
  'use strict';
  const key = 'nyanko-db:event-region:v1';
  const legacyKeys = {
    gacha: ['nyanko-db:gacha-test-settings:v1'],
    stage: ['nyanko-db:event-settings:v2', 'nyanko-db:event-settings:v1'],
    sale: ['nyanko-db:sale-settings:v1'],
    mission: ['nyanko-db:mission-settings:v1'],
  };
  const valid = value => value === 'kr' || value === 'jp';
  function set(region) {
    if (!valid(region)) return;
    try { localStorage.setItem(key, region); } catch (_) { /* Storage is optional. */ }
  }
  function read(fallback) {
    try {
      const saved = localStorage.getItem(key);
      if (valid(saved)) return saved;
      let region = valid(fallback) ? fallback : 'kr';
      if (window.frameElement?.classList.contains('event-view-frame')) {
        const view = window.parent.location.hash.slice(1);
        const keys = Object.hasOwn(legacyKeys, view) ? legacyKeys[view] : legacyKeys.gacha;
        const settings = keys.map(name => localStorage.getItem(name)).find(value => value !== null);
        try { region = JSON.parse(settings)?.region === 'jp' ? 'jp' : 'kr'; }
        catch (_) { region = 'kr'; }
      }
      set(region);
      return region;
    } catch (_) {
      return valid(fallback) ? fallback : 'kr';
    }
  }
  window.NyankoEventRegion = { key, read, set };
})();

/* Keep embedded rendering separate from schedule settings. */
(() => {
  'use strict';
  if (window.parent === window) return;
  const inlineView = location.href === 'about:srcdoc' && window.frameElement?.classList.contains('event-view-frame');
  if (!inlineView && new URLSearchParams(location.search).get('embedded') !== '1') return;
  const hostOrigin = new URL(document.baseURI).origin;
  document.documentElement.classList.add('event-embedded');
  const base = document.createElement('base');
  base.target = '_top';
  document.head.append(base);
  function reportUpdated() {
    const time = document.getElementById('eventUpdatedAt');
    window.parent.postMessage({type: 'nyanko-event-updated',
      dateTime: time && !time.hidden ? time.dateTime : '',
      text: time && !time.hidden ? time.textContent : ''}, hostOrigin);
  }
  let lastHeight = 0;
  let queued = false;
  function reportHeight() {
    queued = false;
    const page = document.querySelector('main.page');
    if (!page) return;
    const height = Math.ceil(page.getBoundingClientRect().height);
    if (height > 0 && height !== lastHeight) {
      lastHeight = height;
      window.parent.postMessage({type: 'nyanko-event-height', height}, hostOrigin);
    }
  }
  function scheduleHeight() {
    if (!queued) { queued = true; requestAnimationFrame(reportHeight); }
  }
  document.addEventListener('DOMContentLoaded', () => {
    new ResizeObserver(scheduleHeight).observe(document.querySelector('main.page'));
    scheduleHeight();
    const time = document.getElementById('eventUpdatedAt');
    if (time) new MutationObserver(reportUpdated).observe(time, {attributes:true, childList:true, subtree:true});
    reportUpdated();
  });
  window.addEventListener('resize', scheduleHeight);
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== hostOrigin) return;
    if (event.data?.type === 'nyanko-event-visible') { lastHeight = 0; scheduleHeight(); reportUpdated(); }
    if (event.data?.type === 'nyanko-event-scroll') window.dispatchEvent(new Event('scroll'));
  });
})();
