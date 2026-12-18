(() => {
  'use strict';

  const catalog = document.getElementById('catalog');
  const header = catalog.querySelector('header');
  const stage = document.createElement('div');
  stage.className = 'martini-stage';
  stage.innerHTML = `
    <button id="martini-trigger" type="button" aria-expanded="false" aria-controls="martini-actions"
      aria-label="酒杯菜单，轻触展开，拖动可换边" title="酒杯菜单 · 拖动可换边">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <defs>
          <linearGradient id="martini-amber" x2=".7" y2="1">
            <stop stop-color="#fff0bb"/><stop offset=".45" stop-color="#ffbf5e"/><stop offset="1" stop-color="#b76524"/>
          </linearGradient>
          <path id="martini-flake" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"
            d="M0-8V8 M-2.5-6 0-4 2.5-6 M-2.5 6 0 4 2.5 6 M-7-4 7 4 M-6.5-.8-3.5-2-4-5.1M6.5.8 3.5 2 4 5.1 M-7 4 7-4M-6.5.8-3.5 2-4 5.1 M6.5-.8 3.5-2 4-5.1"/>
          <path id="martini-star" fill="#ffda91" d="M0-6Q.6-.7 5 0 .6.7 0 6-.6.7-5 0-.6-.7 0-6"/>
        </defs>
        <path fill="#fff4d824" d="M5 11h30L20 26Z"/>
        <path fill="url(#martini-amber)" d="M9 15q5-1 11 .2t11-.2L20 26Z"/>
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path stroke="#ffe7ae" stroke-width="1.7" d="M5 11h30L20 26ZM20 26v8m-7 1q7-2 14 0Z"/>
          <path stroke="#fffbea" d="m12 16 6 6M7 11h10m12.5-5L18 20"/>
        </g>
        <path fill="#71a782" stroke="#a7c590" stroke-width=".6" d="M28 10q-7 0-8-6.5 5 0 8 6.5Zm1 0q.8-6 7-6-1.2 5-7 6Z"/>
        <circle fill="#d64b3f" stroke="#ffafa0" stroke-width=".9" cx="28" cy="11" r="3.6"/>
        <circle fill="#fff0d9" cx="27" cy="9.6" r=".95"/>
        <use href="#martini-star" x="8" y="5"/>
      </svg>
    </button>
    <div class="martini-snow" aria-hidden="true">
      <svg viewBox="0 0 144 144">
        <use href="#martini-flake" x="35" y="30"/><use href="#martini-star" x="60" y="11"/>
        <use href="#martini-star" x="88" y="24"/><use href="#martini-flake" x="112" y="38"/>
        <use href="#martini-star" x="123" y="95"/><use href="#martini-star" x="98" y="111"/>
        <use href="#martini-flake" x="69" y="124"/><use href="#martini-star" x="37" y="110"/>
        <use href="#martini-star" x="15" y="90"/><use href="#martini-star" x="18" y="51"/>
      </svg>
    </div>
    <div id="martini-actions" role="group" aria-label="酒杯菜单" hidden>
      <button type="button" id="martini-go" aria-haspopup="dialog" aria-controls="guestbook">
        <svg viewBox="-9 -9 18 18" aria-hidden="true"><use href="#martini-flake"/></svg>去吐槽
      </button>
      <a id="martini-hyaloria" href="https://capw5.github.io/hyaloria-home/" target="_blank" rel="noopener noreferrer"
         aria-label="去找 Steve（在新标签页打开）">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M5 15 15 5M6 5h9v9"/>
        </svg>去找 Steve
      </a>
    </div>`;
  header.after(stage);
  const trigger = stage.querySelector('#martini-trigger');
  const actions = stage.querySelector('#martini-actions');
  const snow = stage.querySelector('.martini-snow');
  const key = 'maybe.martini.position';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let saved, drag, idleTimer, moved = false;
  try {
    const p = JSON.parse(localStorage.getItem(key));
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
      // Snap positions saved by the free-floating version to the nearer edge.
      saved = {x:p.x < .5 ? 0 : 1, y:clamp(p.y, 0, 1)};
    }
  } catch { /* The web view may have disabled storage. */ }

  // Keep the glass below the sticky search bar and above the on-screen keyboard.
  function bounds() {
    const area = stage.getBoundingClientRect();
    const view = window.visualViewport;
    const left = Math.max(area.left, view ? view.offsetLeft : 0);
    const right = Math.min(area.right, view ? view.offsetLeft + view.width : innerWidth);
    const bottom = Math.min(area.bottom, view ? view.offsetTop + view.height : innerHeight);
    const viewTop = Math.max(area.top, view ? view.offsetTop : 0);
    const top = clamp(header.getBoundingClientRect().bottom + 5, viewTop, bottom - trigger.offsetHeight);
    return {area, left, top, right, bottom, viewTop};
  }

  function position(element, x, y, area) {
    element.style.left = Math.round(x - area.left) + 'px';
    element.style.top = Math.round(y - area.top) + 'px';
  }

  function place(point) {
    if (!stage.clientHeight) return;
    const {area, left, top, right, bottom, viewTop} = bounds();
    // Height stays fixed while the circle folds into a narrow edge tab.
    const size = trigger.offsetHeight;
    const width = right - left - size, height = bottom - top - size;
    const tucked = trigger.classList.contains('tucked');
    const onLeft = saved?.x === 0;
    const buttonWidth = tucked ? 26 : size;
    const inset = tucked ? 0 : 8;
    const edgeX = onLeft ? left + inset : right - buttonWidth - inset;
    const x = point ? clamp(point.x, left, right - size) : edgeX;
    const y = clamp(point ? point.y : saved ? top + saved.y * height : bottom - size - 52, top, bottom - size);
    trigger.dataset.edge = onLeft ? 'left' : 'right';
    trigger.style.width = buttonWidth + 'px';
    position(trigger, x, y, area);
    if (point) return {x:x - left < width / 2 ? 0 : 1, y:(y - top) / Math.max(height, 1)};
    if (actions.hidden) return;

    position(snow, x + size / 2 - 72, y + size / 2 - 72, area);
    // Open towards the roomier side. On narrow screens stack above or below the glass.
    const w = actions.offsetWidth, h = actions.offsetHeight, gap = 10;
    const before = x - left, after = right - x - size;
    if (Math.max(before, after) >= w + gap) {
      const a = before > after ? x - w - gap : x + size + gap;
      const b = clamp(y + (size - h) / 2, Math.max(viewTop, Math.min(top, bottom - h)), bottom - h);
      actions.style.transformOrigin = before > after ? 'right' : 'left';
      position(actions, a, b, area);
    } else {
      const above = y - top > bottom - y - size || y + size + gap + h > bottom;
      const a = clamp(x + (size - w) / 2, left, right - w);
      const b = clamp(above ? y - h - gap : y + size + gap, viewTop, bottom - h);
      actions.style.transformOrigin = above ? 'bottom' : 'top';
      position(actions, a, b, area);
    }
  }

  // Older embedded browsers may reject :focus-visible in matches().
  const hasKeyboardFocus = () => CSS.supports('selector(:focus-visible)') && trigger.matches(':focus-visible');
  function tuckLater() {
    clearTimeout(idleTimer);
    if (drag || !actions.hidden || !document.body.classList.contains('exploring')) return;
    idleTimer = setTimeout(() => {
      if (drag || !actions.hidden || hasKeyboardFocus()) return;
      trigger.classList.add('glide', 'tucked');
      place();
    }, 2000);
  }
  function expand(open) {
    clearTimeout(idleTimer);
    trigger.classList.remove('tucked');
    trigger.setAttribute('aria-expanded', String(open));
    actions.hidden = !open;
    place();
    if (!open) tuckLater();
  }
  trigger.addEventListener('focus', () => {
    if (!drag && hasKeyboardFocus() && actions.hidden) expand(false);
  });
  trigger.addEventListener('blur', tuckLater);
  trigger.addEventListener('click', e => {
    if (!moved || !e.detail) expand(actions.hidden);
  });
  function closeActions() {
    expand(false);
    trigger.focus({preventScroll:true});
  }
  stage.querySelector('#martini-hyaloria').addEventListener('click', closeActions);
  stage.querySelector('#martini-go').addEventListener('click', () => {
    closeActions();
    document.dispatchEvent(new CustomEvent('maybe:guestbook'));
  });
  const dismiss = e => {
    if (!actions.hidden && !stage.contains(e.target)) expand(false);
  };
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('focusin', dismiss);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !actions.hidden) {
      e.preventDefault();
      closeActions();
    }
  }, true);

  function remember(point) {
    saved = point;
    try { localStorage.setItem(key, JSON.stringify(saved)); } catch {}
  }
  trigger.addEventListener('keydown', e => {
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key) ||
        e.altKey || e.metaKey || e.ctrlKey || drag) return;
    e.preventDefault();
    expand(false);
    const {top,bottom} = bounds();
    const height = Math.max(1, bottom - top - trigger.offsetHeight);
    const dy = e.key === 'ArrowUp' ? -20 : e.key === 'ArrowDown' ? 20 : 0;
    const y = (trigger.getBoundingClientRect().top + dy - top) / height;
    const x = e.key === 'ArrowLeft' ? 0 : e.key === 'ArrowRight' ? 1 : saved?.x ?? 1;
    remember({x, y:clamp(y, 0, 1)});
    trigger.classList.add('glide');
    place();
  });
  trigger.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || drag) return;
    clearTimeout(idleTimer);
    moved = false;
    trigger.setPointerCapture(e.pointerId);
    const box = trigger.getBoundingClientRect();
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, left:box.left + (box.width - box.height) / 2, top:box.top};
  });
  trigger.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved) {
      if (Math.hypot(dx, dy) < 6) return;
      moved = true;
      trigger.classList.add('moving');
      expand(false);
    }
    drag.point = place({x:drag.left + dx, y:drag.top + dy});
  });
  // A fast drag can otherwise start a browser fling that consumes the next tap.
  trigger.addEventListener('touchmove', e => {
    if (moved && e.cancelable) e.preventDefault();
  }, {passive:false});

  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.point && e.type === 'pointerup') remember(drag.point);
    drag = null;
    if (moved) trigger.classList.add('glide');
    trigger.classList.remove('moving');
    place();
    tuckLater();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) trigger.addEventListener(event, release);

  function fit() { if (!drag) place(); }
  document.addEventListener('catalogchange', () => expand(false));
  window.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(header);
  fit();
  tuckLater();
})();
