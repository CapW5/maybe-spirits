(() => {
  'use strict';

  const catalog = document.getElementById('catalog');
  const header = catalog.querySelector('header');
  const loria = catalog.querySelector('.loria-float');
  const stage = document.createElement('div');
  stage.className = 'martini-stage';
  stage.innerHTML = `
    <button id="martini-trigger" type="button" aria-expanded="false" aria-controls="martini-go"
      aria-label="留言墙，轻触展开，拖动可换位置" title="留言墙 · 可拖动">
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
    <button type="button" id="martini-go" aria-haspopup="dialog" aria-controls="guestbook" hidden>
      <svg viewBox="-9 -9 18 18" aria-hidden="true"><use href="#martini-flake"/></svg>去吐槽
    </button>`;
  header.after(stage);
  const trigger = stage.querySelector('#martini-trigger');
  const invite = stage.querySelector('#martini-go');
  const snow = stage.querySelector('.martini-snow');
  const key = 'maybe.martini.position';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let saved, drag, moved = false;
  try {
    const p = JSON.parse(localStorage.getItem(key));
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) saved = p;
  } catch { /* The web view may have disabled storage. */ }

  // Keep the sticky search bar, both floating controls and the visible keyboard clear.
  function bounds() {
    const area = stage.getBoundingClientRect();
    const view = window.visualViewport;
    const left = Math.max(area.left, view ? view.offsetLeft : 0);
    const right = Math.min(area.right, view ? view.offsetLeft + view.width : innerWidth);
    const bottom = Math.min(area.bottom, view ? view.offsetTop + view.height : innerHeight);
    const top = clamp(header.getBoundingClientRect().bottom + 5,
      Math.max(area.top, view ? view.offsetTop : 0), bottom - trigger.offsetHeight);
    const other = loria.getBoundingClientRect();
    const clear = (x, y, w, h) => x + w <= other.left - 16 || x >= other.right + 8 ||
      y + h <= other.top - 12 || y >= other.bottom + 12;
    return {area, left, top, right, bottom, other, clear};
  }

  function position(element, x, y, area) {
    element.style.left = Math.round(x - area.left) + 'px';
    element.style.top = Math.round(y - area.top) + 'px';
  }

  function place(point) {
    if (!stage.clientHeight) return;
    const {area, left, top, right, bottom, other, clear} = bounds();
    const size = trigger.offsetWidth;
    const width = right - left - size, height = bottom - top - size;
    const x = clamp(point ? point.x : saved ? left + saved.x * width : right - size - 10, left, right - size);
    let y = clamp(point ? point.y : saved ? top + saved.y * height : bottom - size - 52, top, bottom - size);
    if (!clear(x, y, size, size)) {
      const above = other.top - size - 12, below = other.bottom + 12;
      y = above >= top && (below + size > bottom || y - above <= below - y) ? above : below;
      y = clamp(y, top, bottom - size);
    }
    position(trigger, x, y, area);
    if (point) return {x:(x - left) / Math.max(width, 1), y:(y - top) / Math.max(height, 1)};
    if (invite.hidden) return;

    position(snow, x + size / 2 - 72, y + size / 2 - 72, area);
    const w = invite.offsetWidth, h = invite.offsetHeight;
    const leftward = x + size / 2 > (left + right) / 2;
    const sides = [x - w - 10, x + size + 10];
    if (!leftward) sides.reverse();
    const middle = clamp(x + (size - w) / 2, left, right - w);
    const options = [
      ...sides.map(a => [a, y + (size - h) / 2]),
      [middle, y - h - 10], [middle, y + size + 10]
    ].filter(([a, b]) => a >= left && a + w <= right && b >= top && b + h <= bottom);
    const [a, b] = options.find(([a, b]) => clear(a, b, w, h)) || options[0] || [middle, top];
    invite.style.transformOrigin = a + w < x ? 'right' : a > x ? 'left' : 'center';
    position(invite, a, b, area);
  }

  function expand(open) {
    trigger.setAttribute('aria-expanded', String(open));
    invite.hidden = !open;
    if (open) place();
  }
  trigger.addEventListener('click', e => {
    if (!moved || !e.detail) expand(invite.hidden);
  });
  invite.addEventListener('click', () => {
    expand(false);
    trigger.focus({preventScroll:true});
    document.dispatchEvent(new CustomEvent('maybe:guestbook'));
  });
  const dismiss = e => {
    if (!invite.hidden && !stage.contains(e.target)) expand(false);
  };
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('focusin', dismiss);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !invite.hidden) {
      e.preventDefault();
      expand(false);
      trigger.focus({preventScroll:true});
    }
  }, true);

  function remember(point) {
    saved = point;
    try { localStorage.setItem(key, JSON.stringify(saved)); } catch {}
  }
  trigger.addEventListener('keydown', e => {
    const delta = {ArrowUp:[0,-20], ArrowDown:[0,20], ArrowLeft:[-20,0], ArrowRight:[20,0]}[e.key];
    if (!delta || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    expand(false);
    const box = trigger.getBoundingClientRect();
    remember(place({x:box.left + delta[0], y:box.top + delta[1]}));
  });
  trigger.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || drag) return;
    moved = false;
    trigger.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, box:trigger.getBoundingClientRect()};
  });
  trigger.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved) {
      if (Math.hypot(dx, dy) < 6) return;
      moved = true;
      expand(false);
      trigger.classList.add('moving');
    }
    drag.point = place({x:drag.box.left + dx, y:drag.box.top + dy});
  });
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.point && e.type === 'pointerup') remember(drag.point);
    drag = null;
    trigger.classList.remove('moving');
    place();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) trigger.addEventListener(event, release);

  function fit() { if (!drag) place(); }
  document.addEventListener('catalogchange', () => { expand(false); fit(); });
  window.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(header);
  new MutationObserver(fit).observe(loria, {attributes:true, attributeFilter:['class','style']});
  fit();
})();
