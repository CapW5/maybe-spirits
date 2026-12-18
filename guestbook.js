(() => {
  'use strict';

  const endpoint = 'https://zlowgklyhbipxlrphdvj.supabase.co/rest/v1/rpc/spirits_guestbook';
  const apikey = 'sb_publishable_jVUcZ4L1rR2sQ6VjpxHlww_9oSTc8n7';
  const storageKey = 'maybe.guestbook.visitor';
  const dialog = document.getElementById('guestbook');
  const el = id => document.getElementById('gb-' + id);
  const feed = el('feed'), scroll = el('scroll'), more = el('more'), status = el('status');
  const input = el('body'), send = el('send'), replyBar = el('replying'), refresh = el('refresh');
  const viewport = window.visualViewport;
  const native = typeof dialog.showModal === 'function';
  let token, busy = false, replying = null, attempt, noticeTimer;
  let ready = false;

  function randomHex(n) {
    const bytes = crypto.getRandomValues(new Uint8Array(n));
    return Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('');
  }
  function visitor() {
    if (token) return token;
    try {
      const stored = localStorage.getItem(storageKey);
      if (/^[0-9a-f]{64}$/.test(stored)) return token = stored;
    } catch {}
    token = randomHex(32);
    try { localStorage.setItem(storageKey, token); }
    catch { el('public').textContent = '内容公开可见。此浏览器无法保存身份，离开后将无法撤回。'; }
    return token;
  }
  function nonce() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return [randomHex(4),randomHex(2),'4'+randomHex(2).slice(1),'8'+randomHex(2).slice(1),randomHex(6)].join('-');
  }
  async function request(params) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(endpoint, {
        method:'POST', credentials:'omit', signal:controller.signal, cache:'no-store',
        headers:{'Content-Type':'application/json', apikey},
        body:JSON.stringify({p_token:visitor(), ...params})
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      return result;
    } finally { clearTimeout(timeout); }
  }

  function notice(text, error = false) {
    clearTimeout(noticeTimer);
    status.classList.toggle('error', error);
    status.textContent = text;
    if (text && !error) noticeTimer = setTimeout(() => { status.textContent = ''; }, 4000);
  }
  function update() {
    const n = Array.from(input.value).length;
    el('count').textContent = n + ' / 200';
    el('count').classList.toggle('error', n > 200);
    send.disabled = busy || n > 200 || !input.value.trim();
    send.textContent = replying ? '发布回复' : '发布留言';
    input.setAttribute('aria-invalid', String(n > 200));
    refresh.disabled = more.disabled = el('cancel').disabled = busy;
    feed.querySelectorAll('button').forEach(b => { b.disabled = busy; });
    el('placeholder').hidden = !ready || feed.childElementCount > 0;
  }
  async function run(action, work) {
    if (busy) return;
    busy = true;
    notice('');
    update();
    const reading = action === 'read';
    input.readOnly = !reading;
    if (reading && !ready) el('loading').hidden = false;
    if (action === 'post') send.textContent = '发布中…';
    try {
      await work();
    } catch (err) {
      const reason = new Map([
        ['slow_down','发得太快了，请稍等片刻再试。'],
        ['no_links','请移除网址后再发布。'],
        ['invalid_note','请填写 1 至 200 字的纯文字。'],
        ['missing_thread','原留言已不可用，请取消回复。'],
        ['unavailable','无法撤回，请刷新留言。']
      ]).get(err.message);
      if (reading && !ready) {
        el('loading').textContent = '暂时读不到留言，请点右上角刷新。';
      } else {
        notice(reason || (reading ? '加载失败，请重试。' :
          action === 'post' ? '未确认发布，请稍后重试。' : '未确认撤回，请刷新。'), true);
      }
    } finally {
      busy = false;
      input.readOnly = false;
      if (ready) el('loading').hidden = true;
      update();
    }
  }

  function element(tag, cls, text) {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (text != null) item.textContent = text;
    return item;
  }
  function button(cls, label, handler) {
    const b = element('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', handler);
    return b;
  }
  function setReply(target) {
    replying = target;
    replyBar.hidden = !target;
    replyBar.querySelector('span').textContent = target ? '回复 ' + target.name + ' · ' + target.body : '';
    input.placeholder = target ? '说说你的看法…' : '写下你的吐槽…';
    input.setAttribute('aria-label', target ? '回复 ' + target.name : '留言内容');
    update();
  }
  const date = new Intl.DateTimeFormat('zh-CN', {month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
  function note(data) {
    const box = element('div','gb-note');
    box.dataset.id = data.id;
    if (data.body === null) {
      box.append(element('p','gb-withdrawn','这条留言已撤回'));
      return box;
    }
    const meta = element('div','gb-meta');
    meta.append(element('b','',data.name));
    if (data.mine) meta.append(element('span','gb-mine','我'));
    const when = element('time','',date.format(new Date(data.created)));
    when.dateTime = data.created;
    meta.append(when);
    box.append(meta, element('p','gb-text',data.body));
    const actions = element('div','gb-options');
    if (!data.parent) {
      const reply = button('gb-reply','回复', () => {
        setReply(data);
        input.focus({preventScroll:true});
      });
      reply.setAttribute('aria-label','回复 ' + data.name);
      actions.append(reply);
    }
    if (data.mine) {
      const remove = button('gb-remove','撤回', () => {
        if (!remove.classList.contains('confirm')) {
          remove.textContent = '确认撤回？';
          remove.classList.add('confirm');
          setTimeout(() => {
            remove.classList.remove('confirm');
            remove.textContent = '撤回';
          }, 3500);
          return;
        }
        run('remove', async () => {
          await request({p_action:'remove',p_remove:data.id});
          if (replying?.id === data.id) setReply(null);
          const thread = box.closest('.gb-thread');
          if (data.parent) box.remove();
          else box.replaceWith(note({...data,body:null}));
          if (thread.querySelector('.gb-withdrawn') && !thread.querySelector('.gb-replies').childElementCount) thread.remove();
          notice('已撤回');
        });
      });
      actions.append(remove);
    }
    if (actions.childElementCount) box.append(actions);
    return box;
  }

  // The server includes one extra row to signal another page.
  function thread(root) {
    const block = element('article','gb-thread');
    block.dataset.root = root.id;
    const replies = element('div','gb-replies');
    const earlier = button('gb-earlier','查看更早的回复', () => run('read', async () => {
      const before = replies.querySelector('.gb-note')?.dataset.id;
      const rows = await request({p_thread:root.id,p_before:before ? Number(before) : null});
      earlier.after(...rows.slice(0,12).reverse().map(note));
      if (rows.length <= 12) earlier.remove();
      if (!replies.childElementCount && block.querySelector('.gb-withdrawn')) block.remove();
    }));
    if (root.replies.length > 3) replies.append(earlier);
    replies.append(...root.replies.slice(0,3).reverse().map(note));
    block.append(note(root),replies);
    return block;
  }
  function load(append = false) {
    run('read', async () => {
      el('loading').textContent = '正在读留言…';
      const before = append && feed.lastElementChild ? Number(feed.lastElementChild.dataset.root) : null;
      const rows = await request({p_before:before});
      const page = rows.slice(0,12).map(thread);
      if (!append) {
        feed.replaceChildren();
        scroll.scrollTop = 0;
      }
      feed.append(...page);
      more.hidden = rows.length <= 12;
      ready = true;
      if (!append && replying && !feed.querySelector('[data-root="' + replying.id + '"]')) {
        notice('仍在回复原留言，可点取消回复。');
      }
    });
  }
  el('form').addEventListener('submit', e => {
    e.preventDefault();
    if (send.disabled) return;
    run('post', async () => {
      const body = input.value.trim(), parent = replying?.id || null;
      if (!attempt || attempt.p_body !== body || attempt.p_thread !== parent) {
        attempt = {p_action:'post',p_thread:parent,p_body:body,p_nonce:nonce()};
      }
      const posted = await request(attempt);
      attempt = null;
      input.value = '';
      input.blur();
      setReply(null);
      const previous = feed.querySelector('[data-id="' + posted.id + '"]');
      if (previous) previous.scrollIntoView({block:'nearest'});
      else if (parent) {
        const replies = feed.querySelector('[data-root="' + parent + '"] .gb-replies');
        if (replies) {
          const added = note(posted);
          replies.append(added);
          added.scrollIntoView({block:'nearest'});
        }
      } else {
        if (!ready) more.hidden = false;
        ready = true;
        feed.prepend(thread({...posted,replies:[]}));
        scroll.scrollTop = 0;
      }
      notice(parent ? '回复已发布' : '留言已发布');
    });
  });
  more.addEventListener('click', () => load(true));
  refresh.addEventListener('click', () => load());
  input.addEventListener('input', () => { update(); notice(''); });
  el('cancel').addEventListener('click', () => { setReply(null); notice(''); input.focus({preventScroll:true}); });

  function fit() {
    if (!dialog.hasAttribute('open')) return;
    const height = viewport?.height || innerHeight;
    dialog.classList.toggle('compact', height < 505);
    dialog.style.height = height + 'px';
    dialog.style.top = (viewport?.offsetTop || 0) + 'px';
  }
  function closed() {
    document.body.classList.remove('gb-open');
    viewport?.removeEventListener('resize',fit);
    viewport?.removeEventListener('scroll',fit);
    window.removeEventListener('resize',fit);
    if (document.body.classList.contains('exploring')) document.getElementById('martini-trigger')?.focus({preventScroll:true});
  }
  function close() {
    if (!dialog.hasAttribute('open')) return;
    if (native) dialog.close();
    else {
      dialog.removeAttribute('open');
      document.getElementById('catalog').removeAttribute('inert');
      closed();
    }
  }
  document.addEventListener('maybe:guestbook', () => {
    if (dialog.hasAttribute('open')) return;
    document.body.classList.add('gb-open');
    if (native) dialog.showModal();
    else {
      dialog.setAttribute('open','');
      dialog.setAttribute('role','dialog');
      dialog.setAttribute('aria-modal','true');
      document.getElementById('catalog').setAttribute('inert','');
      el('close').focus({preventScroll:true});
    }
    fit();
    viewport?.addEventListener('resize',fit);
    viewport?.addEventListener('scroll',fit);
    window.addEventListener('resize',fit);
    if (!replying) load();
  });
  document.addEventListener('catalogchange',close);
  dialog.addEventListener('close',closed);
  el('close').addEventListener('click',close);
  dialog.addEventListener('click',e => { if (e.target === dialog) close(); });
  if (!native) document.addEventListener('keydown',e => { if (e.key === 'Escape') close(); });
})();
