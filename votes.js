(() => {
  'use strict';

  const endpoint = 'https://zlowgklyhbipxlrphdvj.supabase.co/rest/v1/rpc/spirits_votes';
  const publishableKey = 'sb_publishable_jVUcZ4L1rR2sQ6VjpxHlww_9oSTc8n7';
  const storageKey = 'maybe.spirits.visitor';
  const controls = new Map();
  const template = document.querySelector('#vote-controls');
  const notice = document.querySelector('#vote-notice');
  let timer, reading;

  function message(text) {
    notice.textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => { notice.textContent = ''; }, 3500);
  }

  function visitor() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (/^[0-9a-f]{64}$/.test(saved)) return saved;
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const token = Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(storageKey, token);
      return localStorage.getItem(storageKey);
    } catch {
      // Without persistent storage the server still supports public totals.
      return null;
    }
  }

  async function request(token, id = null, vote = null) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', credentials: 'omit', signal: controller.signal,
        headers: {apikey: publishableKey, 'Content-Type': 'application/json'},
        body: JSON.stringify({p_token: token, p_spirit: id, p_vote: vote})
      });
      if (!response.ok) throw new Error('Vote service unavailable');
      const rows = await response.json();
      if (!Array.isArray(rows) || !rows.length) throw new Error('Missing totals');
      return rows;
    } finally {
      clearTimeout(timeout);
    }
  }

  function draw(item, row) {
    item.choice = row.mine;
    for (const button of item.buttons) {
      const choice = Number(button.value);
      const selected = row.mine === choice;
      const label = choice === 1 ? '喜爱' : '不能接受';
      const count = choice === 1 ? row.likes : row.dislikes;
      item.totals[choice === 1 ? 0 : 1].textContent = count;
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute('aria-label', label + '，' + count + ' 票');
      button.title = label + '，' + count + ' 票' + (selected ? '，再点一次取消' : '');
    }
  }

  // A late response to a background read must not overwrite a newer vote.
  function refresh() {
    if (reading) return reading;
    const snapshot = new Map();
    for (const [id, item] of controls) {
      if (!item.writing) snapshot.set(id, item.version);
    }
    reading = request(visitor()).then(rows => {
      for (const row of rows) {
        const item = controls.get(row.id);
        if (item && snapshot.get(row.id) === item.version) draw(item, row);
      }
    }).catch(() => {
      if (document.body.classList.contains('exploring') &&
          Array.from(controls.values()).every(item => item.choice == null)) {
        message('暂时读不到票数，点投票按钮可重试');
      }
    }).finally(() => { reading = null; });
    return reading;
  }

  async function choose(item, value) {
    if (item.busy) return;
    const token = visitor();
    if (!token) return message('请允许浏览器保存网站数据后再投票');
    item.busy = true;
    item.box.setAttribute('aria-busy', 'true');
    try {
      if (item.choice == null) await refresh();
      if (item.choice == null) return message('暂时读不到票数，请稍后再试');
      const next = item.choice === value ? 0 : value;
      item.writing = true;
      item.version++;
      const [row] = await request(token, item.id, next);
      draw(item, row);
      notice.textContent = '';
    } catch {
      // An interrupted request could already have reached the database.
      item.choice = null;
      for (const count of item.totals) count.textContent = '–';
      for (const button of item.buttons) {
        button.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-label', button.value === '1' ? '喜爱' : '不能接受');
        button.title = '点击重试';
      }
      message('未能确认投票结果，请稍后再试');
    } finally {
      item.busy = item.writing = false;
      item.box.removeAttribute('aria-busy');
    }
  }

  for (const card of document.querySelectorAll('details.card')) {
    const id = Number(card.id.slice(1));
    const tags = card.querySelector('.tags');
    const bottom = document.createElement('span');
    bottom.className = 'card-bottom';
    const fragment = template.content.cloneNode(true);
    const box = fragment.querySelector('.reactions');
    const totals = fragment.querySelectorAll('.votes');
    box.setAttribute('aria-label', card.querySelector('.nm').textContent + '投票');
    tags.replaceWith(bottom);
    bottom.append(tags, box);
    card.querySelector('.meta').after(fragment.querySelector('.vote-totals'));
    const item = {id, box, buttons: box.querySelectorAll('button'), totals, version: 0};
    controls.set(id, item);
    box.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      const button = event.target.closest('button');
      if (button) choose(item, Number(button.value));
    });
  }

  function syncVisible() {
    if (!document.hidden && document.body.classList.contains('exploring')) refresh();
  }
  document.addEventListener('catalogchange', () => {
    notice.textContent = '';
    syncVisible();
  });
  document.addEventListener('visibilitychange', syncVisible);
  window.addEventListener('online', syncVisible);
  window.addEventListener('focus', syncVisible);
  setInterval(syncVisible, 45000);
  syncVisible();
})();
