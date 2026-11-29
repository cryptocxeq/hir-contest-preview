const toggle = document.querySelector('#menu-toggle');
const nav = document.querySelector('#main-nav');
const narrow = matchMedia('(max-width: 759px)');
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

const pluralRules = new Intl.PluralRules('en');
const countMessages = {one: '{count} guide', other: '{count} guides'};
function formatMessage(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));
}
const checks = [...document.querySelectorAll('[data-check]')];
function updateChecks() {
  const state = checks.map(check => check.checked);
  const status = document.querySelector('.check-status');
  if (status) {
    status.hidden = false;
    status.textContent = formatMessage('{complete} of {total} checks complete', {complete: state.filter(Boolean).length, total: state.length});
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
function filterResources() {
  const query = search.value.trim().toLocaleLowerCase('en');
  let count = 0;
  document.querySelectorAll('[data-resource]').forEach(resource => {
    const show = resource.dataset.search.includes(query) && (topic.value === 'all' || topic.value === resource.dataset.topic);
    resource.hidden = !show;
    if (show) count++;
  });
  document.querySelector('#resource-count').textContent = formatMessage(countMessages[pluralRules.select(count)] || countMessages.other, {count});
  document.querySelector('#no-results').hidden = count !== 0;
  document.querySelector('#empty-explanation').textContent = query
    ? formatMessage('No guides match “{query}” in the selected stage. Try another term or clear the filters.', {query: search.value.trim()})
    : 'No guides match this stage. Choose another stage or clear the filters.';
}
if (search && topic) {
  search.disabled = false;
  topic.disabled = false;
  search.addEventListener('input', filterResources);
  topic.addEventListener('change', filterResources);
  document.querySelector('#reset-resources')?.addEventListener('click', () => {
    search.value = '';
    topic.value = 'all';
    filterResources();
    search.focus();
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

matchMedia('(max-width: 1100px)').addEventListener('change', closeMenu);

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
