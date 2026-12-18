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
        const matches = (category === 'all' || card.dataset.cat === category)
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
  }

  search.addEventListener('input', filter);
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      category = chip.dataset.cat;
      for (const button of chips) button.setAttribute('aria-pressed', String(chip === button));
      filter();
    });
  }

  function openById() {
    const id = location.hash.slice(1);
    if (!/^s\d{2}$/.test(id)) return;
    const card = document.getElementById(id);
    if (!card) return;
    if (card.hidden) {
      search.value = '';
      chips[0].click();
    }
    const group = groups.find(item => item.panel.contains(card));
    setExpanded(group, true);
    card.open = true;
    requestAnimationFrame(() => {
      const header = document.querySelector('header').getBoundingClientRect();
      window.scrollBy({top: card.getBoundingClientRect().top - header.bottom - 12, behavior: 'instant'});
    });
  }
  window.addEventListener('hashchange', openById);
  // Correct the browser's initial fragment jump after the sticky header has its final height.
  if (location.hash) {
    window.addEventListener('load', () => document.fonts.ready.then(openById), {once: true});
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
    if (event.key === 'Escape' && !bar.hidden) toggleTools(false);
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
