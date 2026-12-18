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
    directory.scrollTop = 0;
    document.body.classList.add('directory-open');
  });
  directory.addEventListener('cancel', event => {
    event.preventDefault();
    closeDirectory();
  });
  if (!nativeDialog) {
    const backdrop = document.createElement('div');
    backdrop.className = 'directory-backdrop';
    directory.before(backdrop);
    backdrop.addEventListener('click', closeDirectory);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && directory.hasAttribute('open')) {
        event.preventDefault();
        closeDirectory();
      }
    });
  }
  directory.addEventListener('click', event => {
    if (event.target === directory) closeDirectory();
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
  directory.querySelector('#to-top').addEventListener('click', () => {
    closeDirectory();
    brand.focus({preventScroll: true});
    window.scrollTo({top: 0, behavior: 'instant'});
  });
  directory.querySelector('#to-guide').addEventListener('click', () => {
    closeDirectory();
    jumpTo(guide);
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
    requestAnimationFrame(() => jumpTo(card.querySelector('summary')));
  }
  window.addEventListener('hashchange', openById);
  // Correct the browser's initial fragment jump after the sticky header has its final height.
  if (location.hash) {
    window.addEventListener('load', () => document.fonts.ready.then(openById), {once: true});
  }

  // Keep the floating link inside the visible page, including when a keyboard opens.
  function setupLoria() {
    const area = document.querySelector('.loria-area');
    const pill = area.querySelector('.loria-float');
    const link = pill.querySelector('a');
    const toggle = pill.querySelector('button');
    const key = 'maybe.loria.position';
    const snapGap = 16, restGap = 22, pullGap = 30;
    const clamp = (n, max) => Math.max(0, Math.min(n, max));
    let x = 1, y = 1, docked = false;
    let drag, moved = false;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
        // Older positions used the full viewport, including a left-hand dock.
        x = clamp(saved.rightOnly ? saved.x : 2 * saved.x - 1, 1);
        y = clamp(saved.y, 1);
        docked = saved.docked === true;
      }
    } catch { /* Storage may be disabled in embedded browsers. */ }

    // The right half of an odd-width viewport starts on a half pixel.
    const horizontalTravel = () => area.getBoundingClientRect().width - pill.offsetWidth;
    const move = (left, top) => {
      pill.style.transform = 'translate(' + Math.round(left * 2) / 2 + 'px,' + Math.round(top) + 'px)';
    };
    function place() {
      if (drag) return;
      const w = horizontalTravel();
      const h = area.clientHeight - pill.offsetHeight;
      const left = docked ? w : x * (w - restGap);
      move(clamp(left, w), clamp(16 + y * (h - 32), h));
    }
    function showDock(folded) {
      pill.classList.toggle('docked', folded);
      link.hidden = folded;
      toggle.setAttribute('aria-expanded', String(!folded));
      toggle.setAttribute('aria-label', folded ? '展开 Loria酱' : '将 Loria酱 收到右侧');
      toggle.title = folded ? '展开 Loria酱' : '收到右侧';
    }
    function render(remember = true) {
      const before = pill.style.transform;
      showDock(docked);
      place();
      if (!remember) return;
      if (before !== pill.style.transform && pill.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        pill.animate([{transform: before}, {transform: pill.style.transform}], {
          duration: 160, easing: 'ease-out'
        });
      }
      try { localStorage.setItem(key, JSON.stringify({x, y, docked, rightOnly:true})); } catch {}
    }

    pill.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || drag) return;
      moved = false;
      const control = e.target.closest('a, button');
      if (!control) return;
      control.setPointerCapture(e.pointerId);
      const box = pill.getBoundingClientRect();
      const bounds = area.getBoundingClientRect();
      drag = {id: e.pointerId, sx: e.clientX, sy: e.clientY,
        gap: bounds.right - box.right, cy: box.top - bounds.top + box.height / 2,
        folded: docked};
    });
    pill.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!moved) {
        if (Math.hypot(dx, dy) < 6) return;
        // The link disappears on snap. Keep the gesture on its stable parent.
        pill.setPointerCapture(e.pointerId);
        moved = true;
        pill.classList.add('dragging');
      }
      // Measure from the original right edge, independent of the pill's width.
      const gap = drag.gap - dx;
      const folded = gap <= (drag.folded ? pullGap : snapGap);
      if (folded !== drag.folded) {
        drag.folded = folded;
        showDock(folded);
      }
      const w = horizontalTravel();
      const h = area.clientHeight - pill.offsetHeight;
      const left = folded ? w : clamp(w - gap, w);
      const top = clamp(drag.cy + dy - pill.offsetHeight / 2, h);
      drag.x = folded ? 1 : clamp(left / Math.max(1, w - restGap), 1);
      drag.y = clamp((top - 16) / Math.max(1, h - 32), 1);
      move(left, top);
    });
    // Don't let a fast drag start a fling that consumes the next tap.
    pill.addEventListener('touchmove', e => {
      if (moved && e.cancelable) e.preventDefault();
    }, {passive: false});
    function finish(e) {
      if (!drag || drag.id !== e.pointerId) return;
      if (e.type === 'lostpointercapture' && moved && e.target !== pill) return;
      const last = drag;
      drag = null;
      pill.classList.remove('dragging');
      if (!moved || e.type !== 'pointerup') return render(false);
      // Fractions preserve the reader's chosen position across rotations.
      x = last.x;
      y = last.y;
      docked = last.folded;
      render();
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      pill.addEventListener(type, finish);
    }
    // A browser may still dispatch a click after releasing a dragged link.
    pill.addEventListener('click', e => {
      if (moved && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    toggle.addEventListener('click', () => {
      docked = !docked;
      render();
    });
    function fitViewport() {
      const view = window.visualViewport;
      if (view) {
        area.style.setProperty('--view-top', view.offsetTop + 'px');
        area.style.setProperty('--view-bottom', Math.max(0, innerHeight - view.height - view.offsetTop) + 'px');
      }
      place();
    }
    pill.dataset.side = 'right';
    toggle.hidden = false;
    render(false);
    fitViewport();
    window.addEventListener('resize', fitViewport);
    document.addEventListener('catalogchange', fitViewport);
    if (window.visualViewport) {
      visualViewport.addEventListener('resize', fitViewport);
      visualViewport.addEventListener('scroll', fitViewport);
    }
    if (window.ResizeObserver) {
      const observer = new ResizeObserver(place);
      observer.observe(area);
      observer.observe(pill);
    }
  }
  setupLoria();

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
