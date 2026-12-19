(() => {
  'use strict';

  const search = document.querySelector('#q');
  const chips = [...document.querySelectorAll('.chip')];
  const empty = document.querySelector('#empty');
  const groups = [...document.querySelectorAll('.group')].map(section => ({
    section,
    toggle: section.querySelector('.group-toggle'),
    action: section.querySelector('.group-action'),
    panel: section.querySelector('.group-cards'),
    other: !!section.querySelector('#age-other'),
    count: section.querySelector('.cnt'),
    expanded: true,
    entries: [...section.querySelectorAll('.card')].map(card => ({
      card,
      // Match the order and whitespace used for keyword searches in the archive.
      text: ['.nm', '.en', '.meta', '.tags', '.body']
        .map(selector => card.querySelector(selector).textContent)
        .join(' ').toLowerCase()
    }))
  }));
  let category = 'all';
  let filtering = false;

  function setExpanded(group, expanded) {
    group.toggle.setAttribute('aria-expanded', String(expanded));
    group.panel.hidden = !expanded;
    group.action.textContent = expanded ? '收起' : '展开';
    // Keep the reader's previous layout while looking through search results.
    if (!filtering) group.expanded = expanded;
  }

  for (const group of groups) {
    group.toggle.addEventListener('click', () => setExpanded(group, group.panel.hidden));
  }

  function filter() {
    const keyword = search.value.trim().toLowerCase();
    filtering = category !== 'all' || keyword !== '';
    let total = 0;
    for (const group of groups) {
      let count = 0;
      for (const { card, text } of group.entries) {
        const matches = (category === 'all' || card.dataset.cat === category ||
          (category === 'non-whisky' && group.other))
          && text.includes(keyword);
        card.hidden = !matches;
        if (matches) count++;
      }
      total += count;
      group.section.hidden = !count;
      group.count.textContent = count + ' 款';
      setExpanded(group, filtering || group.expanded);
    }
    empty.style.display = total ? 'none' : 'block';
    window.scrollTo({top: 0, behavior: 'instant'});
  }

  search.addEventListener('input', filter);
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      category = chip.dataset.cat;
      for (const button of chips) button.setAttribute('aria-pressed', String(chip === button));
      filter();
    });
  }

  const explore = document.querySelector('#explore');
  const brand = document.querySelector('.brandline');
  const isDeepLink = () => /^#s\d{2}$/.test(location.hash) && document.getElementById(location.hash.slice(1));

  const header = document.querySelector('header');
  const directory = document.querySelector('#directory');
  const directoryPanel = directory.querySelector('.directory-inner');
  const opener = document.querySelector('#open-directory');
  const resetFilters = directory.querySelector('#reset-directory');
  const guide = document.querySelector('#guide-title');
  const nativeDialog = typeof directory.showModal === 'function';

  function jumpTo(target) {
    target.focus({preventScroll: true});
    const top = target.getBoundingClientRect().top - header.getBoundingClientRect().bottom - 12;
    window.scrollBy({top, behavior: 'instant'});
  }

  function closeDirectory() {
    if (!directory.hasAttribute('open')) return;
    if (nativeDialog) directory.close();
    else {
      directory.removeAttribute('open');
      opener.focus({preventScroll: true});
    }
    document.body.classList.remove('directory-open');
  }

  for (const group of groups) {
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'destination';
    link.setAttribute('aria-controls', group.panel.id);
    const name = document.createElement('span');
    name.textContent = group.panel.id === 'age-nas' ? '无年份 · NAS' :
      group.section.querySelector('.group-title').textContent;
    const count = document.createElement('small');
    link.append(name, count);
    link.addEventListener('click', () => {
      closeDirectory();
      setExpanded(group, true);
      jumpTo(group.toggle);
    });
    directory.querySelector(group.other ? '#other-index' : '#ages').append(link);
    group.link = link;
    group.linkCount = count;
  }

  function updateDirectory() {
    const anchor = header.getBoundingClientRect().bottom + 48;
    let current, whiskyCount = 0, total = 0;
    for (const group of groups) {
      group.link.hidden = group.section.hidden;
      group.link.removeAttribute('aria-current');
      if (group.section.hidden) continue;
      group.linkCount.textContent = group.count.textContent;
      const size = group.entries.filter(entry => !entry.card.hidden).length;
      if (!group.other) whiskyCount += size;
      total += size;
      if (group.section.getBoundingClientRect().top <= anchor) current = group;
    }
    if (current && guide.getBoundingClientRect().top > anchor) {
      current.link.setAttribute('aria-current', 'location');
    }
    directory.querySelector('#whisky-index').hidden = !whiskyCount;
    directory.querySelector('#other-index').hidden = total === whiskyCount;
    directory.querySelector('#whisky-count').textContent = whiskyCount + ' 款';
    directory.querySelector('#directory-empty').hidden = !!total;
    resetFilters.hidden = !filtering;
  }

  opener.addEventListener('click', () => {
    updateDirectory();
    if (nativeDialog) directory.showModal();
    else {
      // Older embedded browsers can still use the same index as a fixed panel.
      directory.setAttribute('open', '');
      directory.querySelector('#close-directory').focus({preventScroll: true});
    }
    directoryPanel.scrollTop = 0;
    document.body.classList.add('directory-open');
  });
  directory.addEventListener('cancel', event => {
    event.preventDefault();
    closeDirectory();
  });
  if (!nativeDialog) {
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && directory.hasAttribute('open')) {
        event.preventDefault();
        closeDirectory();
      }
    });
  }
  // The dialog fills the viewport. A drag starting inside the panel isn't a backdrop tap.
  let startedInside = false;
  directory.addEventListener('pointerdown', event => {
    startedInside = directoryPanel.contains(event.target);
  });
  directory.addEventListener('click', event => {
    if (event.target === directory && !startedInside) closeDirectory();
    startedInside = false;
  });
  directory.querySelector('#close-directory').addEventListener('click', closeDirectory);
  function clearFilters() {
    search.value = '';
    chips[0].click();
    document.querySelector('#chips').scrollLeft = 0;
  }
  resetFilters.addEventListener('click', () => {
    clearFilters();
    updateDirectory();
    directory.querySelector('#close-directory').focus();
  });

  function showCatalog(visible) {
    closeDirectory();
    document.body.classList.toggle('exploring', visible);
    if (!visible && document.documentElement.classList.contains('with-tools')) {
      document.querySelector('#hide-tools').click();
    }
    window.scrollTo({top: 0, behavior: 'instant'});
    (visible ? opener : explore).focus({preventScroll: true});
    document.dispatchEvent(new Event('catalogchange'));
  }
  explore.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState({catalog: true}, '');
    showCatalog(true);
  });
  for (const link of [brand, document.querySelector('.back-home')]) {
    link.addEventListener('click', event => {
      if (!history.state?.catalog || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.back();
    });
  }
  window.addEventListener('popstate', () => {
    showCatalog(Boolean(history.state?.catalog || isDeepLink() || location.hash === '#catalog'));
  });
  if (location.hash === '#catalog' || isDeepLink()) document.body.classList.add('exploring');

  function openById() {
    const id = location.hash.slice(1);
    if (!/^s\d{2}$/.test(id)) return;
    const card = document.getElementById(id);
    if (!card) return;
    if (!document.body.classList.contains('exploring')) showCatalog(true);
    closeDirectory();
    if (card.hidden) clearFilters();
    const group = groups.find(item => item.panel.contains(card));
    setExpanded(group, true);
    card.open = true;
    // A late native fragment scroll must leave the sticky toolbar clear too.
    card.style.scrollMarginTop = (header.getBoundingClientRect().bottom + 12) + 'px';
    requestAnimationFrame(() => jumpTo(card.querySelector('summary')));
  }
  window.addEventListener('hashchange', openById);
  // Shared cards should open even while the optional menu fonts are in flight.
  if (isDeepLink()) {
    openById();
  }

  // Desktop sharing controls.
  const mobile = /Android|iOS|iPadOS|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(navigator.userAgent)
    || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  if (mobile) return;
  document.title = '烈酒档案';
  const tools = document.querySelector('#tools');
  const bar = document.querySelector('#toolbar');
  const show = document.querySelector('#show-tools');
  const hide = document.querySelector('#hide-tools');
  const share = document.querySelector('#share');
  tools.hidden = false;

  function toggleTools(expanded) {
    document.documentElement.classList.toggle('with-tools', expanded);
    bar.hidden = !expanded;
    show.hidden = expanded;
    show.setAttribute('aria-expanded', String(expanded));
    (expanded ? hide : show).focus({preventScroll: true});
  }
  show.addEventListener('click', () => toggleTools(true));
  hide.addEventListener('click', () => toggleTools(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && !bar.hidden && !directory.hasAttribute('open')) toggleTools(false);
  });
  let reset;
  share.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      share.textContent = '已复制';
      clearTimeout(reset);
      reset = setTimeout(() => { share.textContent = '复制链接'; }, 1800);
    } catch {
      window.prompt('复制本页链接', location.href);
    }
  });
})();
