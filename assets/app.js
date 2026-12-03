const toggle = document.querySelector('#menu-toggle');
const chineseSite = document.documentElement.lang.toLowerCase() === 'zh-cn';
const siteCopy = (english, chinese) => chineseSite ? chinese : english;
const nav = document.querySelector('#main-nav');
const narrow = matchMedia('(max-width: 1120px)');
function closeMenu() {
  nav?.classList.remove('open');
  toggle?.setAttribute('aria-expanded', 'false');
}
toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
});
nav?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});
narrow.addEventListener('change', closeMenu);

const index = document.querySelector('.section-index');
const siteHeader = document.querySelector('.site-header');
function updateHeader() {
  document.documentElement.style.setProperty('--header-height', (siteHeader?.getBoundingClientRect().height || 0) + 'px');
}
if (siteHeader && 'ResizeObserver' in window) new ResizeObserver(updateHeader).observe(siteHeader);
updateHeader();
document.fonts?.ready.then(updateHeader);
const sectionNav = index?.querySelector('nav');
const sectionLinks = [...document.querySelectorAll('.section-index a')];
function updateIndex() {
  if (!index || !sectionNav) return;
  const hint = index.querySelector('.scroll-hint');
  if (hint) hint.hidden = !(narrow.matches && sectionNav.scrollWidth > sectionNav.clientWidth);
  document.documentElement.style.setProperty('--index-height', narrow.matches ? index.getBoundingClientRect().height + 'px' : '0px');
}
function activate(id) {
  sectionLinks.forEach(link => {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
if (sectionLinks.length) activate(sectionLinks[0].hash.slice(1));
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    if (visible.length) activate(visible[0].target.id);
  }, {rootMargin: '-8% 0px -65% 0px'});
  document.querySelectorAll('.guide-content > section').forEach(section => observer.observe(section));
}
if (index && 'ResizeObserver' in window) new ResizeObserver(updateIndex).observe(index);
window.addEventListener('resize', updateIndex);
document.fonts?.ready.then(updateIndex);
updateIndex();

const pluralRules = new Intl.PluralRules(siteCopy('en', 'zh-CN'));
const countMessages = {one: '{count} guide', other: siteCopy('{count} guides', '{count} 篇指南')};
function formatMessage(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));
}
const checks = [...document.querySelectorAll('[data-check]')];
function updateChecks() {
  const state = checks.map(check => check.checked);
  const status = document.querySelector('.check-status');
  if (status) {
    status.hidden = false;
    status.textContent = formatMessage(siteCopy('{complete} of {total} checks complete', '已完成 {complete}/{total} 项'), {complete: state.filter(Boolean).length, total: state.length});
  }
  try { sessionStorage.setItem('hir-checks-v1', JSON.stringify(state)); } catch { /* Checkboxes work without storage. */ }
}
try {
  const saved = JSON.parse(sessionStorage.getItem('hir-checks-v1') || '[]');
  checks.forEach((check, i) => { check.checked = !!saved[i]; });
} catch { /* Ignore unavailable or malformed local storage. */ }
checks.forEach(check => check.addEventListener('change', updateChecks));
if (checks.length) updateChecks();
document.querySelector('#reset-checks')?.addEventListener('click', () => {
  checks.forEach(check => { check.checked = false; });
  updateChecks();
});

const search = document.querySelector('#resource-search');
const topic = document.querySelector('#resource-topic');
const resourceTier = document.querySelector('#resource-tier');
const resourceCards = [...document.querySelectorAll('[data-resource]')];
const resourceShelves = [...document.querySelectorAll('[data-resource-shelf]')];
const resourceDisclosures = [...document.querySelectorAll('[data-resource-more]')];
const disclosureState = new Map();
function filterResources() {
  const query = search.value.trim().toLocaleLowerCase('en');
  const words = query.split(/\s+/).filter(Boolean);
  const selectedTier = resourceTier?.value || 'all';
  const active = !!words.length || topic.value !== 'all' || selectedTier !== 'all';
  let count = 0;
  resourceCards.forEach(resource => {
    const show = words.every(word => resource.dataset.search.includes(word))
      && (topic.value === 'all' || topic.value === resource.dataset.topic)
      && (selectedTier === 'all' || selectedTier === resource.dataset.tier);
    resource.hidden = !show;
    if (show) count++;
  });
  for (const shelf of resourceShelves) {
    const matches = shelf.querySelectorAll('[data-resource]:not([hidden])').length;
    shelf.hidden = !matches;
    shelf.querySelector('[data-shelf-count]').textContent = matches;
  }
  for (const disclosure of resourceDisclosures) {
    const matches = disclosure.querySelectorAll('[data-resource]:not([hidden])').length;
    const summaryCount = disclosure.querySelector('[data-additional-count]');
    if (summaryCount) summaryCount.textContent = '(' + matches + ')';
    disclosure.hidden = !matches;
    if (active) {
      if (!disclosureState.has(disclosure)) disclosureState.set(disclosure, disclosure.open);
      disclosure.open = !disclosure.hidden;
    } else if (disclosureState.has(disclosure)) {
      disclosure.open = disclosureState.get(disclosure);
      disclosureState.delete(disclosure);
    }
  }
  const countLabel = resourceTier ? siteCopy(count === 1 ? '1 resource' : count + ' resources', count + ' 项资料') : formatMessage(countMessages[pluralRules.select(count)] || countMessages.other, {count});
  document.querySelector('#resource-count').textContent = countLabel;
  document.querySelector('#no-results').hidden = count !== 0;
  if (count === 0) document.querySelector('#empty-explanation').textContent = query
    ? formatMessage(siteCopy('No resources match “{query}”. Try another term or clear the filters.', '没有找到与「{query}」相关的资料。请换个关键词或清除筛选。'), {query: search.value.trim()})
    : siteCopy('Choose another stage or resource type, or clear the filters.', '请换一个备赛阶段或资料类型，也可以清除筛选。');
}
if (search && topic) {
  search.disabled = false;
  topic.disabled = false;
  if (resourceTier) resourceTier.disabled = false;
  search.addEventListener('input', filterResources);
  topic.addEventListener('change', filterResources);
  resourceTier?.addEventListener('change', filterResources);
  document.querySelector('#reset-resources')?.addEventListener('click', () => {
    search.value = '';
    topic.value = 'all';
    if (resourceTier) resourceTier.value = 'all';
    filterResources();
    search.focus();
  });
}

const defenseTimer = document.querySelector('#defense-timer');
if (defenseTimer) {
  const clock = defenseTimer.querySelector('#defense-clock');
  const start = defenseTimer.querySelector('#defense-start');
  const reset = defenseTimer.querySelector('#defense-reset');
  const timerStatus = defenseTimer.querySelector('#defense-status');
  const duration = 45000;
  let remaining = duration;
  let interval = null;
  let deadline;
  defenseTimer.hidden = false;

  function stopTimer() {
    clearInterval(interval);
    interval = null;
  }
  function showTime() {
    clock.textContent = Math.ceil(remaining / 1000) + siteCopy('s', ' 秒');
  }
  function updateTimer() {
    remaining = Math.max(0, deadline - performance.now());
    showTime();
    if (remaining === 0) {
      stopTimer();
      start.textContent = siteCopy('Start again', '再试一次');
      timerStatus.textContent = siteCopy('Time is up. Read the feedback or try the question again.', '时间到。可以查看解析，也可以再答一遍。');
    }
  }
  start.addEventListener('click', () => {
    if (interval !== null) {
      updateTimer();
      if (interval === null) return;
      stopTimer();
      start.textContent = siteCopy('Resume timer', '继续计时');
      timerStatus.textContent = siteCopy('Timer paused.', '计时已暂停。');
      return;
    }
    if (remaining === 0) remaining = duration;
    deadline = performance.now() + remaining;
    showTime();
    interval = setInterval(updateTimer, 100);
    start.textContent = siteCopy('Pause timer', '暂停计时');
    timerStatus.textContent = siteCopy('Timer running.', '计时已开始。');
  });
  reset.addEventListener('click', () => {
    stopTimer();
    remaining = duration;
    showTime();
    start.textContent = siteCopy('Start timer', '开始计时');
    timerStatus.textContent = siteCopy('Timer reset to 45 seconds.', '计时已重置为 45 秒。');
  });
}
// Social contact disclosures act as small, dismissible panels.
const socialChannels = [...document.querySelectorAll('.social-channel')];
socialChannels.forEach(channel => channel.addEventListener('toggle', () => {
  if (channel.open) socialChannels.forEach(other => { if (other !== channel) other.open = false; });
}));
document.addEventListener('click', event => {
  if (!event.target.closest('.social-channel')) socialChannels.forEach(channel => { channel.open = false; });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  socialChannels.forEach(channel => {
    if (!channel.open) return;
    const focusInside = channel.contains(document.activeElement);
    channel.open = false;
    if (focusInside) channel.querySelector('summary').focus();
  });
});

// Each theme remains a complete readable section without JavaScript.
// Editing reveals all profiles so every passage stays available to the workbench.
if (document.body.dataset.copyPage === 'themes') {
  const themeTabs = document.querySelector('.theme-tabs');
  const tabs = [...(themeTabs?.querySelectorAll('[data-theme]') || [])];
  const profiles = tabs.map(tab => document.getElementById(tab.dataset.theme));
  const themeIds = profiles.map(profile => profile.id);
  const profileForHash = hash => themeIds.find(id => hash === id || hash.startsWith(id + '-'));
  let activeTheme = profileForHash(location.hash.slice(1)) || themeIds[0];
  let wasEditing = null;
  const isEditing = () => document.body.classList.contains('copy-mode');
  function displayTheme(id, scroll = false) {
    if (!themeIds.includes(id)) return;
    activeTheme = id;
    profiles.forEach(profile => {
      profile.dataset.themePanel = '';
      profile.setAttribute('role', 'tabpanel');
      profile.setAttribute('aria-labelledby', 'tab-' + profile.id);
      profile.hidden = !isEditing() && profile.id !== id;
    });
    tabs.forEach(tab => {
      const selected = tab.dataset.theme === id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    if (scroll) document.getElementById(id).scrollIntoView({block: 'start', behavior: 'instant'});
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      if (isEditing()) return;
      displayTheme(tab.dataset.theme);
      history.replaceState(null, '', '#' + tab.dataset.theme);
    });
    tab.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('.theme-jump, .section-index a');
    if (!link || isEditing()) return;
    const id = new URL(link.href).hash.slice(1);
    if (!themeIds.includes(id)) return;
    event.preventDefault();
    displayTheme(id, true);
    history.replaceState(null, '', '#' + id);
  });
  const alignThemeAnchor = () => {
    const hash = location.hash.slice(1), id = profileForHash(hash);
    if (!id || isEditing()) return;
    displayTheme(id);
    requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({block: 'start', behavior: 'instant'}));
  };
  window.addEventListener('hashchange', alignThemeAnchor);
  const syncThemeEditing = () => {
    const editing = isEditing();
    if (editing === wasEditing) return;
    wasEditing = editing;
    themeTabs.hidden = editing;
    displayTheme(activeTheme);
  };
  if (themeTabs && tabs.length) {
    new MutationObserver(syncThemeEditing).observe(document.body, {attributes: true, attributeFilter: ['class']});
    syncThemeEditing();
    const pageLoaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(resolve => window.addEventListener('load', resolve, {once: true}));
    Promise.all([pageLoaded, document.fonts?.ready || Promise.resolve()]).then(alignThemeAnchor);
  }
}
