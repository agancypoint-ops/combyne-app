// app.js - Combyne-style SPA
const $app = document.getElementById('app');
let ME = null;
const api = async (path, opts = {}) => {
  const r = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw d;
  return d;
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ago = (ts) => {
  if (!ts) return '';
  const s = (Date.now() - new Date(ts.replace(' ', 'T') + 'Z')) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' minutes ago';
  if (s < 86400) return Math.floor(s / 3600) + ' hours ago';
  return Math.floor(s / 86400) + ' days ago';
};
const svg = (p, fill) => `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = { // inline SVG icons (no font glyphs)
  bell: svg('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>'),
  search: svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
  heart: svg('<path d="M19 14c1.5-1.5 2-3 2-4.5A4.5 4.5 0 0 0 16.5 5c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A4.5 4.5 0 0 0 3 9.5c0 1.5.5 3 2 4.5l7 7Z"/>'),
  heartF: svg('<path d="M19 14c1.5-1.5 2-3 2-4.5A4.5 4.5 0 0 0 16.5 5c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A4.5 4.5 0 0 0 3 9.5c0 1.5.5 3 2 4.5l7 7Z"/>', true),
  comment: svg('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>'),
  flame: svg('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>'),
  share: svg('<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>'),
  home: svg('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>', true),
  chats: svg('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>'),
  create: svg('<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>', true),
  more: svg('<path d="M3 6h18"/><path d="M3 12h18"/><path d="M3 18h18"/>'),
  back: svg('<path d="m15 18-6-6 6-6"/>'),
  undo: svg('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>'),
  redo: svg('<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/>'),
  download: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'),
  star: svg('<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>'),
  bookmark: svg('<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>'),
  cloud: svg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>'),
  tshirt: svg('<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>'),
  crown: svg('<path d="M11.56 3.26a.5.5 0 0 1 .88 0l2.95 5.68a1 1 0 0 0 1.52.3l4.43-3.82a.5.5 0 0 1 .79.52l-2.94 10.26a1 1 0 0 1-.96.7H5.77a1 1 0 0 1-.96-.7L1.87 5.94a.5.5 0 0 1 .79-.52l4.43 3.82a1 1 0 0 0 1.52-.3Z"/>'),
  hist: svg('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>'),
  x: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
  plus: svg('<path d="M5 12h14"/><path d="M12 5v14"/>'),
  upload: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>'),
  bag: svg('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
  gem: svg('<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>'),
  globe: svg('<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'),
  help: svg('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>'),
  logout: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>'),
  login: svg('<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>'),
  user: svg('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
  trophy: svg('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>'),
  trash: svg('<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
  image: svg('<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>'),
  palette: svg('<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>'),
  tag: svg('<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/>'),
};
const vbadge = (u) => u && u.verified ? ` <span class="vbadge"><svg viewBox="0 0 24 24" width="13" height="13" fill="#ff6b35"><path d="M12 2l2.4 2.4 3.3-.5 1.2 3.1 3.1 1.2-.5 3.3L24 12l-2.4 2.4.5 3.3-3.1 1.2-1.2 3.1-3.3-.5L12 24l-2.4-2.4-3.3.5-1.2-3.1-3.1-1.2.5-3.3L0 12l2.4-2.4-.5-3.3 3.1-1.2 1.2-3.1 3.3.5z"/><path d="m9 12 2 2 4-4" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg></span>` : '';

function nav(html) {
  return `<nav class="bnav">
    <button data-go="#/" class="${loc()==''?'on':''}"><span class="ic">${I.home}</span>Home</button>
    <button data-go="#/chats" class="${loc()=='chats'?'on':''}"><span class="ic">${I.chats}</span>Chats</button>
    <button data-go="#/create" class="${loc()=='create'?'on':''}"><span class="ic">${I.create}</span>Create</button>
    <button data-go="#/me" class="${loc()=='me'?'on':''}">${ME?`<img class="meav" src="${ME.avatar}">`:`<span class="ic">👤</span>`}Me</button>
    <button data-go="#/more" class="${loc()=='more'?'on':''}"><span class="ic">${I.more}</span>More</button>
  </nav>`;
}
function loc(){ const h=location.hash.replace(/^#\/?/,''); return h.split('/')[0]; }
function go(h){ location.hash = h; }
document.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); });

function topBar() {
  return `<div class="topbar">
    <div class="streak" data-go="#/me">
      <div class="av">${ME?`<img src="${ME.avatar}">`:''}<span class="plus">+</span></div>
      <span class="pts">${I.flame} ${ME?ME.points:0}</span>
    </div>
    <div class="icons"><span data-go="#/notifications" style="cursor:pointer">${I.bell}</span><span data-go="#/search" style="cursor:pointer">${I.search}</span></div>
  </div>`;
}
function titleRow(title, right='') {
  return `<div class="title-row"><button class="back" onclick="history.back()">${I.back}</button>${esc(title)}${right}</div>`;
}

// ---------- AUTH ----------
function viewAuth(mode) {
  const isLogin = mode !== 'signup';
  $app.innerHTML = `<div class="screen"><div class="auth">
    <h1>${isLogin ? 'Log in to الأشيك' : 'Create your account'}</h1>
    <p class="sub">${isLogin ? 'Welcome back! Log in to continue.' : 'Join the fashion community.'}</p>
    <form id="af">
      ${isLogin ? '' : `<label>Username</label><input name="username" required placeholder="ahmedhamada">`}
      <label>${isLogin ? 'Username' : 'Your E-Mail'}</label><input name="${isLogin?'username':'email'}" ${isLogin?'':'type="email"'} required>
      <label>Password</label><input name="password" type="password" required>
      <div id="aerr"></div>
      <button class="btn" id="asub">${isLogin ? 'Login' : 'Sign up'}</button>
    </form>
    ${isLogin ? `<div style="margin-top:12px"><span class="link" data-go="#/reset">Forgotten your password?</span></div>` : ''}
    <div class="or">OR</div>
    <button class="soc"> Continue with Apple</button>
    <button class="soc"><b>G</b> Continue with Google</button>
    <button class="soc" style="color:#1877f2"><b>f</b> Continue with Facebook</button>
    <div class="foot">${isLogin ? `Don't have an account? <b data-go="#/signup">Sign up</b>` : `Already have an account? <b data-go="#/login">Login</b>`}</div>
  </div></div>`;
  document.getElementById('af').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const err = document.getElementById('aerr');
    err.innerHTML = '';
    document.getElementById('asub').disabled = true;
    try {
      const d = isLogin
        ? await api('/api/login', { method: 'POST', body: { username: f.get('username'), password: f.get('password') } })
        : await api('/api/signup', { method: 'POST', body: { username: f.get('username'), email: f.get('email'), password: f.get('password') } });
      ME = d.user; go('#/');
    } catch (ex) {
      err.innerHTML = `<div class="err">${esc(ex.error || 'Something went wrong')}</div>`;
      document.getElementById('asub').disabled = false;
    }
  };
}
function viewReset() {
  $app.innerHTML = `<div class="screen"><div class="auth">
    <h1>Forgot your password?</h1>
    <p class="sub">Don't worry, we all forget our password sometimes!<br>Enter your E-Mail below.</p>
    <form id="rf"><label>Your E-Mail</label><input type="email" required>
    <button class="btn">Reset password</button></form>
    <div id="rok"></div>
    <div class="foot">Need help? <b>Contact our support team</b></div>
  </div></div>`;
  document.getElementById('rf').onsubmit = (e) => { e.preventDefault();
    document.getElementById('rok').innerHTML = `<div class="okmsg">If an account exists for this email, a reset link is on its way.</div>`; };
}

// ---------- HOME FEED ----------
let feedTab = 'for_you';
async function viewHome() {
  const d = await api('/api/outfits?tab=' + feedTab);
  const [storyData, adData] = await Promise.all([
    api('/api/stories').catch(() => ({ groups: [] })),
    api('/api/ads/serve?count=3').catch(() => ({ ads: [] })),
  ]);
  const cards = [];
  const servedAdIds = [];
  d.outfits.forEach((o, i) => {
    cards.push(feedCard(o));
    if ((i + 1) % 4 === 0) {
      const a = adData.ads.find(x => !servedAdIds.includes(x.id));
      if (a) { cards.push(adCard(a)); servedAdIds.push(a.id); }
    }
  });
  $app.innerHTML = `<div class="screen" id="scr">${topBar()}
    ${storiesRail(storyData.groups)}
    <div class="tabs">
      <button class="${feedTab=='for_you'?'on':''}" data-tab="for_you">For You</button>
      <button class="${feedTab=='following'?'on':''}" data-tab="following">Following</button>
      <button class="${feedTab=='recent'?'on':''}" data-tab="recent">Recent</button>
      <button class="look-tab" data-go="#/look">لوك</button>
    </div>
    <div id="feed">${cards.length ? cards.join('') : `<div class="center-note">No looks here yet. Follow creators or create the first outfit!</div>`}</div>
  </div>${nav()}`;
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { feedTab = b.dataset.tab; viewHome(); });
  bindFeedActions();
  bindStoryRail(storyData.groups);
  bindAdCards();
  if (servedAdIds.length) api('/api/ads/impressions', { method: 'POST', body: { ids: servedAdIds } }).catch(() => {});
}
function adCard(a) {
  const link = a.kind === 'outfit' ? '#/outfit/' + a.ref_id : '#/item/' + a.ref_id;
  return `<div class="feed-card ad-card">
    <div class="creator" data-go="#/user/${a.owner.username}">
      <img src="${a.owner.avatar}"><div><div class="nm">${esc(a.owner.display_name)}</div><div class="tm"><span class="sp-badge">Sponsored · إعلان ممول</span></div></div>
    </div>
    <img class="oimg" src="${a.card.image}" data-adclick="${a.id}" data-link="${link}">
    ${a.name ? `<div class="cap" style="padding-top:8px"><b>${esc(a.name)}</b></div>` : ''}
  </div>`;
}
function bindAdCards() {
  document.querySelectorAll('[data-adclick]').forEach(el => el.onclick = () => {
    api('/api/ads/click', { method: 'POST', body: { id: el.dataset.adclick } }).catch(() => {});
    go(el.dataset.link);
  });
}
function feedCard(o) {
  return `<div class="feed-card">
    <div class="creator" data-go="#/user/${o.creator.username}">
      <img src="${o.creator.avatar}"><div><div class="nm">${esc(o.creator.display_name)}${vbadge(o.creator)}</div><div class="tm">${ago(o.created_at)}</div></div>
    </div>
    <img class="oimg" src="${o.image}" data-go="#/outfit/${o.id}">
    <div class="actions">
      <button data-like="${o.id}">${o.liked?I.heartF:I.heart} <span>${fmtN(o.likes)}</span></button>
      <button data-go="#/outfit/${o.id}">${I.comment} <span>${fmtN(o.comments)}</span></button>
      <button data-fire="${o.id}">${I.flame} <span>${fmtN(o.fires)}</span></button>
      <span class="sp"></span><button>${I.share}</button>
    </div>
    ${o.caption ? `<div class="cap"><b>${esc(o.creator.display_name)}</b>${capText(o.caption)}</div>` : ''}
    ${o.comments ? `<div class="vcomments" data-go="#/outfit/${o.id}">View all ${o.comments} comments</div>` : ''}
  </div>`;
}
function capText(c){ const t = esc(c); return t.length > 90 ? t.slice(0,90) + ' <span class="more">... more</span>' : t; }
function fmtN(n){ return n >= 1000 ? (n/1000).toFixed(1).replace('.0','') + 'k' : String(n); }
function bindFeedActions() {
  document.querySelectorAll('[data-like]').forEach(b => b.onclick = async () => {
    if (!ME) return go('#/login');
    await api(`/api/outfits/${b.dataset.like}/like`, { method: 'POST' }); route();
  });
  document.querySelectorAll('[data-fire]').forEach(b => b.onclick = async () => {
    if (!ME) return go('#/login');
    await api(`/api/outfits/${b.dataset.fire}/fire`, { method: 'POST' }); route();
  });
}

// ---------- OUTFIT DETAIL ----------
async function viewOutfit(id) {
  const d = await api('/api/outfits/' + id);
  const o = d.outfit;
  $app.innerHTML = `<div class="screen">${titleRow('Outfit')}
    <img class="oimg" style="width:100%" src="${o.image}">
    <div class="od-actions">
      <button data-like="${o.id}">${o.liked?I.heartF:I.heart} ${fmtN(o.likes)}</button>
      <button>${I.comment} ${fmtN(o.comments)}</button>
      <button data-fire="${o.id}">${I.flame} ${fmtN(o.fires)}</button>
      <span style="margin-left:auto"></span><button id="save-coll">${I.bookmark}</button>
      ${ME && ME.id === o.creator.id ? `<button id="promote" title="Promote">📣</button>` : ''}
      <button>${I.share}</button>
    </div>
    <div class="od-creator" data-go="#/user/${o.creator.username}">
      <img src="${o.creator.avatar}"><div><div class="lbl">CREATED BY</div><div class="nm">${esc(o.creator.display_name)}${vbadge(o.creator)}</div><div class="tm">created ${ago(o.created_at)}</div></div>
      <button class="flw" data-follow="${o.creator.username}">+ Follow</button>
    </div>
    ${o.caption ? `<div class="cap" style="padding:4px 16px 12px">${esc(o.caption)}</div>` : ''}
    <div class="sec-title">Items in this creation:</div>
    <div class="item-grid">${d.items.map(it => `<div class="item-cell" data-go="#/item/${it.id}"><img src="${it.image}"><div class="br">${esc(it.brand)} · by ${esc(it.creator_name||'')}</div></div>`).join('')}</div>
    <div class="sec-title">Comments</div>
    <div id="clist">${d.comments.map(c => `<div class="comment"><img src="${c.avatar}"><div><span class="nm">${esc(c.display_name)}</span><span class="tm">${ago(c.created_at)}</span><div class="tx">${esc(c.text)}</div></div></div>`).join('') || '<div class="center-note">No comments yet. Be the first!</div>'}</div>
  </div>
  ${ME ? `<div class="cbox"><input id="cin" placeholder="Add a comment..."><button id="csend">Post</button></div>` : `<div class="hint"><span class="link" data-go="#/login">Log in</span> to like and comment</div>`}
  ${nav()}`;
  bindFeedActions();
  const fb = document.querySelector('[data-follow]');
  if (fb) fb.onclick = async (e) => { e.stopPropagation(); if (!ME) return go('#/login');
    const r = await api(`/api/users/${fb.dataset.follow}/follow`, { method: 'POST' }); fb.textContent = r.following ? 'Following' : '+ Follow'; };
  if (ME) document.getElementById('csend').onclick = async () => {
    const v = document.getElementById('cin').value.trim(); if (!v) return;
    await api(`/api/outfits/${id}/comments`, { method: 'POST', body: { text: v } }); viewOutfit(id);
  };
  document.getElementById('save-coll').onclick = () => ME ? saveToCollection(o.id) : go('#/login');
  const pr = document.getElementById('promote');
  if (pr) pr.onclick = () => promoteSheet('outfit', o.id);
}

// ---------- ITEM DETAIL ----------
async function viewItem(id) {
  const d = await api('/api/items/' + id);
  const it = d.item;
  $app.innerHTML = `<div class="screen">${titleRow('Item')}
    <div style="padding:12px 20px"><div style="background:#fafafa;border-radius:18px;padding:18px"><img style="width:100%" src="${it.image}"></div></div>
    <div style="padding:0 20px">
      <div style="font-size:18px;font-weight:800">${esc(it.brand)}</div>
      <div style="color:var(--gray)">${esc(it.name)} · ${esc(it.category)} · ${esc(it.color)}</div>
      ${it.price ? `<div style="margin-top:6px;font-weight:700">${esc(it.price)}</div>` : ''}
      ${it.shop_url ? `<button class="btn" style="margin-top:14px" onclick="alert('This opens the partner shop in the real flow')">Shop this item</button>` : ''}
      ${ME && ME.id === it.creator_id ? `<button class="btn ghost" id="promote" style="margin-top:10px">📣 Promote this item</button>` : ''}
    </div>
    <div class="od-creator" data-go="#/user/${it.creator_username}"><img src="/api/avatar/${it.creator_username}"><div><div class="nm">${esc(it.creator_name||'')}</div><div class="tm">Item Creator</div></div></div>
    ${d.more.length ? `<div class="sec-title">More items from ${esc(it.creator_name||'')}</div><div class="item-grid">${d.more.map(m2=>`<div class="item-cell" data-go="#/item/${m2.id}"><img src="${m2.image}"></div>`).join('')}</div>` : ''}
    ${d.creations.length ? `<div class="sec-title">Creations with this item:</div><div class="o-grid">${d.creations.map(c=>`<img src="${c.image}" data-go="#/outfit/${c.id}">`).join('')}</div>` : ''}
  </div>${nav()}`;
  const pri = document.getElementById('promote');
  if (pri) pri.onclick = () => promoteSheet('item', it.id);
}

// ---------- COMBYNER EDITOR ----------
let ed = null;
function newEd(){ return { pieces: [], sel: -1, undo: [], redo: [], sheet: null, wallpaper: '#ffffff', ptab: 'categories', chip: 'Popular', color: null }; }
async function viewCreate() {
  if (!ME) return go('#/login');
  if (!ed) ed = newEd();
  renderEditor();
}
function renderEditor() {
  $app.innerHTML = `
    <div class="ed-top">
      <div class="grp"><button class="rbtn" data-go="#/">${I.x}</button><button class="rbtn" id="eundo">${I.undo}</button><button class="rbtn" id="eredo">${I.redo}</button></div>
      <div class="grp"><button class="rbtn" id="edl">${I.download}</button><button class="next" id="enext">Next →</button></div>
    </div>
    <div id="canvas" style="background:${ed.wallpaper}">${piecesHTML()}</div>
    <div class="hint">${ed.pieces.length ? 'Drag to move · tap to select · arrows scale/rotate' : 'Add items from Search, My Items, Upload or Stickers'}</div>
    ${ed.sel >= 0 ? `<div class="ed-selrow">
      <button class="chip" id="rotl">${I.undo} -15°</button><button class="chip" id="rotr">${I.redo} +15°</button>
      <button class="chip" id="big">A+</button><button class="chip" id="sml">A-</button>
      <button class="chip" id="delp">${I.trash} Remove</button></div>` : ''}
    <div class="ed-tools">
      <button data-tool="search"><span class="tic">${I.search}</span>Search</button>
      <button data-tool="myitems"><span class="tic">${I.bookmark}</span>My Items</button>
      <button data-tool="upload"><span class="tic">${I.upload}</span>Upload</button>
      <button data-tool="stylist"><span class="tic">✨</span>AI</button>
      <button data-tool="stickers"><span class="tic">${I.tag}</span>Stickers</button>
      <button data-tool="wallpapers"><span class="tic">${I.image}</span>Wallpapers</button>
      <button data-tool="filters"><span class="tic">${I.palette}</span>Filters</button>
    </div>
    <div id="sheetwrap"></div>`;
  bindCanvas();
  document.getElementById('eundo').onclick = () => { if (ed.pieces.length) { ed.redo.push(ed.pieces.pop()); renderEditor(); } };
  document.getElementById('eredo').onclick = () => { if (ed.redo.length) { ed.pieces.push(ed.redo.pop()); renderEditor(); } };
  document.getElementById('edl').onclick = () => alert('Download saves the canvas image in the full build.');
  document.getElementById('enext').onclick = viewPublish;
  document.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => openSheet(b.dataset.tool));
  if (ed.sel >= 0) {
    const P = ed.pieces[ed.sel];
    document.getElementById('rotl').onclick = () => { P.rot -= 15; renderEditor(); };
    document.getElementById('rotr').onclick = () => { P.rot += 15; renderEditor(); };
    document.getElementById('big').onclick = () => { P.scale = Math.min(3, P.scale + .1); renderEditor(); };
    document.getElementById('sml').onclick = () => { P.scale = Math.max(.3, P.scale - .1); renderEditor(); };
    document.getElementById('delp').onclick = () => { ed.pieces.splice(ed.sel, 1); ed.sel = -1; renderEditor(); };
  }
}
function bindCanvas() {
  const cv = document.getElementById('canvas');
  cv.querySelectorAll('.piece').forEach(el => {
    const i = +el.dataset.p;
    el.addEventListener('pointerdown', (e) => {
      ed.sel = i;
      const P = ed.pieces[i];
      const sx = e.clientX - P.x, sy = e.clientY - P.y;
      el.setPointerCapture(e.pointerId);
      const mv = (ev) => { P.x = ev.clientX - sx; P.y = ev.clientY - sy; el.style.left = P.x + 'px'; el.style.top = P.y + 'px'; };
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); renderEditor(); };
      el.addEventListener('pointermove', mv);
      el.addEventListener('pointerup', up);
    });
  });
}
async function openSheet(tool) {
  ed.sheet = tool;
  const w = document.getElementById('sheetwrap');
  if (tool === 'upload') {
    w.innerHTML = `<div class="sheet"><div class="grab"></div>${titleRow('Upload item')}
      <form id="upf" style="padding:8px 18px">
      <div id="upphoto" style="text-align:center;margin-bottom:8px">
        <div id="upprev" style="display:none;margin-bottom:8px"><img id="upprevimg" style="max-height:140px;border-radius:12px;background:#fafafa"></div>
        <input type="file" id="upfile" accept="image/*" style="display:none">
        <button type="button" class="chip" id="pickphoto">📷 Add photo</button>
        <button type="button" class="chip" id="aifill" style="display:none">✨ Fill with AI</button>
        <button type="button" class="chip" id="aiclean" style="display:none">✨ Clean background</button>
      </div>
      <div style="text-align:center;margin-bottom:8px"><button type="button" class="chip" id="aigen">✨ Generate item image with AI</button></div>
      <label>Item name</label><input name="name" required style="width:100%;padding:11px;border:1.5px solid #ddd;border-radius:12px">
      <label>Brand</label><input name="brand" style="width:100%;padding:11px;border:1.5px solid #ddd;border-radius:12px">
      <label>Category</label><select name="category" style="width:100%;padding:11px;border:1.5px solid #ddd;border-radius:12px">${['tops','jeans','pants','jackets','skirts','dresses','shoes','bags','accessories'].map(c=>`<option>${c}</option>`).join('')}</select>
      <label>Color</label><select name="color" style="width:100%;padding:11px;border:1.5px solid #ddd;border-radius:12px">${Object.keys({white:1,black:1,blue:1,green:1,yellow:1,orange:1,red:1,pink:1,purple:1,brown:1,beige:1,gray:1}).map(c=>`<option>${c}</option>`).join('')}</select>
      <div id="uperr"></div>
      <button class="btn">Add to canvas</button></form></div>`;
    let photo = null;
    const form = document.getElementById('upf');
    const prev = document.getElementById('upprev'), previmg = document.getElementById('upprevimg');
    const showPhoto = (u) => { photo = u; prev.style.display = 'block'; previmg.src = u; document.getElementById('aifill').style.display = ''; document.getElementById('aiclean').style.display = ''; };
    document.getElementById('pickphoto').onclick = () => document.getElementById('upfile').click();
    document.getElementById('upfile').onchange = (e) => {
      const file = e.target.files[0]; if (!file) return;
      downscaleImage(file, 700, showPhoto);
    };
    document.getElementById('aifill').onclick = async (e2) => {
      const b = e2.target; b.disabled = true; b.textContent = '✨ Thinking...';
      try {
        const d = await api('/api/ai/tag', { method: 'POST', body: { image: photo } });
        if (d.tag.name) form.name.value = d.tag.name;
        if (d.tag.brand) form.brand.value = d.tag.brand;
        if (d.tag.category) form.category.value = d.tag.category;
        if (d.tag.color) form.color.value = d.tag.color;
        toast('AI filled the details ✓');
      } catch (ex) { document.getElementById('uperr').innerHTML = `<div class="err">${esc(ex.error)}</div>`; }
      b.disabled = false; b.textContent = '✨ Fill with AI';
    };
    document.getElementById('aiclean').onclick = async (e2) => {
      const b = e2.target; b.disabled = true; b.textContent = '✨ Cleaning...';
      try { const d = await api('/api/ai/cleanbg', { method: 'POST', body: { image: photo } }); showPhoto(d.image); toast('Background cleaned ✓'); }
      catch (ex) { document.getElementById('uperr').innerHTML = `<div class="err">${esc(ex.error)}</div>`; }
      b.disabled = false; b.textContent = '✨ Clean background';
    };
    document.getElementById('aigen').onclick = async (e2) => {
      const b = e2.target;
      const promptText = window.prompt('Describe the item to generate (e.g. "black leather biker jacket"):', form.name.value || '');
      if (!promptText) return;
      b.disabled = true; b.textContent = '✨ Generating...';
      try { const d = await api('/api/ai/genimage', { method: 'POST', body: { prompt: promptText } }); showPhoto(d.image); toast('Image generated ✓'); }
      catch (ex) { document.getElementById('uperr').innerHTML = `<div class="err">${esc(ex.error)}</div>`; }
      b.disabled = false; b.textContent = '✨ Generate item image with AI';
    };
    form.onsubmit = async (e) => {
      e.preventDefault(); const f = new FormData(e.target);
      const d = await api('/api/items', { method: 'POST', body: { name: f.get('name'), brand: f.get('brand'), category: f.get('category'), color: f.get('color'), image: photo || undefined } });
      addPiece(d.item); ed.sheet = null;
    };
    return;
  }
  if (tool === 'stylist') {
    w.innerHTML = `<div class="sheet" style="height:auto"><div class="grab"></div>${titleRow('✨ AI Stylist')}
      <form id="styf" style="padding:8px 18px">
      <label>What's the occasion?</label><input name="occ" placeholder="e.g. uni day, wedding, winter outing" style="width:100%;padding:11px;border:1.5px solid #ddd;border-radius:12px">
      <div id="styerr"></div>
      <button class="btn">Style me from my wardrobe</button></form>
      <div class="hint">The AI picks matching pieces from your uploaded items and places them on the canvas.</div></div>`;
    document.getElementById('styf').onsubmit = async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('.btn'); btn.disabled = true; btn.textContent = '✨ Styling...';
      try {
        const occ = new FormData(e.target).get('occ');
        const d = await api('/api/ai/suggest', { method: 'POST', body: { occasion: occ } });
        const all = (await api('/api/items')).items;
        let added = 0;
        for (const iid of (d.item_ids || [])) {
          const it = all.find(x => x.id === iid);
          if (it) { addPiece(it); added++; }
        }
        if (!added) throw { error: 'The AI found nothing matching in your wardrobe' };
        ed.sheet = null; renderEditor();
        if (d.note) toast(d.note);
        return;
      } catch (ex) { document.getElementById('styerr').innerHTML = `<div class="err">${esc(ex.error)}</div>`; }
      btn.disabled = false; btn.textContent = 'Style me from my wardrobe';
    };
    return;
  }
  if (tool === 'stickers' || tool === 'wallpapers' || tool === 'filters') {
    const stickSVG = (inner) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${inner}</svg>`);
    const sticks = [
      stickSVG('<path d="M50 5 L61 38 L98 38 L68 59 L79 92 L50 71 L21 92 L32 59 L2 38 L39 38 Z" fill="#ffd166" stroke="#e0a800" stroke-width="2"/>'),
      stickSVG('<path d="M50 88 C20 62 8 45 8 30 A22 22 0 0 1 50 22 A22 22 0 0 1 92 30 C92 45 80 62 50 88 Z" fill="#ff5d8f" stroke="#d6336c" stroke-width="2"/>'),
      stickSVG('<circle cx="50" cy="50" r="12" fill="#ffd166"/><g fill="#f4a4c0"><ellipse cx="50" cy="22" rx="10" ry="16"/><ellipse cx="50" cy="78" rx="10" ry="16"/><ellipse cx="22" cy="50" rx="16" ry="10"/><ellipse cx="78" cy="50" rx="16" ry="10"/></g>'),
      stickSVG('<path d="M50 10 L58 42 L90 50 L58 58 L50 90 L42 58 L10 50 L42 42 Z" fill="#c3aed6" stroke="#8e7cc3" stroke-width="2"/>'),
      stickSVG('<path d="M35 90 A25 25 0 0 1 35 40 C30 25 45 15 50 5 C55 15 70 25 65 40 A25 25 0 0 1 65 90 Z" fill="#ff8c42" stroke="#e85a28" stroke-width="2"/>'),
      stickSVG('<path d="M20 60 Q50 20 80 60 Q50 45 20 60 Z" fill="#8ecae6"/><path d="M50 60 L50 85 M42 78 L50 88 L58 78" stroke="#219ebc" stroke-width="4" fill="none"/>'),
      stickSVG('<path d="M15 70 L20 35 L35 55 L50 25 L65 55 L80 35 L85 70 Z" fill="#ffd166" stroke="#e0a800" stroke-width="2"/>'),
      stickSVG('<circle cx="50" cy="55" r="30" fill="#fff5f0" stroke="#e8873a" stroke-width="3"/><path d="M35 55 Q50 35 65 55 Q50 75 35 55" fill="none" stroke="#e8873a" stroke-width="3"/>'),
    ];
    const walls = ['#ffffff','#faf7f2','#fde8ef','#e8f0fd','#eafbe7','#fff7e0','#f3e8fd','#1a1a1a'];
    const filts = ['None','Warm','Cool','B&W','Vintage','Bright'];
    w.innerHTML = `<div class="sheet"><div class="grab"></div>${titleRow(tool[0].toUpperCase()+tool.slice(1))}
      <div class="pick-grid" style="grid-template-columns:repeat(4,1fr)">
      ${tool==='stickers' ? sticks.map((s,si)=>`<button data-sti="${si}"><img src="${s}" style="width:52px"></button>`).join('') : ''}
      ${tool==='wallpapers' ? walls.map(c=>`<button style="height:64px;border-radius:12px;background:${c};border:1px solid #ddd" data-w="${c}"></button>`).join('') : ''}
      ${tool==='filters' ? filts.map(f=>`<button class="chip" data-f="${f}">${f}</button>`).join('') : ''}
      </div></div>`;
    w.querySelectorAll('[data-sti]').forEach(b => b.onclick = () => { ed.pieces.push({ sticker: true, image: sticks[+b.dataset.sti], x: 120, y: 120, scale: 1, rot: 0 }); ed.sheet = null; renderEditor(); });
    w.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { ed.wallpaper = b.dataset.w; ed.sheet = null; renderEditor(); });
    w.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { ed.sheet = null; renderEditor(); });
    return;
  }
  // search / myitems -> item picker (Categories / Favorites / Collections / Uploaded)
  const dd = await api('/api/items' + (ed.color ? '?color=' + ed.color : ''));
  const cols = ME ? (await api('/api/collections')).collections : [];
  w.innerHTML = `<div class="sheet"><div class="grab"></div>
    <div class="stabs">
      <button class="${ed.ptab=='categories'?'on':''}" data-pt="categories"><span class="si">${I.tshirt}</span>Categories</button>
      <button class="${ed.ptab=='favorites'?'on':''}" data-pt="favorites"><span class="si">${I.star}</span>Favorites</button>
      <button class="${ed.ptab=='collections'?'on':''}" data-pt="collections"><span class="si">${I.bookmark}</span>Collections</button>
      <button class="${ed.ptab=='uploaded'?'on':''}" data-pt="uploaded"><span class="si">${I.cloud}</span>Uploaded</button>
    </div>
    <div class="row-between"><b style="font-size:16px">Browse Items</b><span>${I.search}</span></div>
    <div class="chips">${['Popular','Hot Picks','Shop Items'].map(c=>`<button class="chip ${ed.chip==c?'on':''}" data-chip="${c}">${c=='Popular'?I.flame+' ':''}${c=='Hot Picks'?'☆ ':''}${c}</button>`).join('')}</div>
    <div class="colors">${['white','black','blue','green','yellow','orange','red','pink','purple','brown','beige','gray'].map(c=>`<button class="c ${ed.color==c?'on':''}" data-c="${c}" style="background:${c=='white'?'#fff':c}"></button>`).join('')}</div>
    <div class="pick-grid">${dd.items.map(it => `<div class="item-cell"><button class="add" data-add="${it.id}">+</button><img src="${it.image}"><div class="br">${esc(it.brand)}</div></div>`).join('')}</div>
  </div>`;
  w.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => { ed.ptab = b.dataset.pt; openSheet(tool); });
  w.querySelectorAll('[data-chip]').forEach(b => b.onclick = () => { ed.chip = b.dataset.chip; openSheet(tool); });
  w.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { ed.color = ed.color == b.dataset.c ? null : b.dataset.c; openSheet(tool); });
  w.querySelectorAll('[data-add]').forEach(b => b.onclick = async () => {
    const it = dd.items.find(x => x.id == b.dataset.add); addPiece(it);
  });
}
function piecesHTML() {
  return ed.pieces.map((p,i)=>`<div class="piece ${i==ed.sel?'sel':''}" data-p="${i}" style="left:${p.x}px;top:${p.y}px;width:${150*p.scale}px;transform:rotate(${p.rot}deg)"><img src="${p.image}"></div>`).join('');
}
function addPiece(it) {
  ed.pieces.push({ item_id: it.id, image: it.image.startsWith('data:') ? it.image : it.image + (it.image.includes('?') ? '&' : '?') + 'clean=1', x: 40 + (ed.pieces.length % 3) * 110, y: 50 + Math.floor(ed.pieces.length / 3) * 150, scale: 1, rot: 0 });
  ed.sel = ed.pieces.length - 1;
  if (ed.sheet) {
    // keep the picker open so several items can be added in a row (original behavior)
    document.getElementById('canvas').innerHTML = piecesHTML();
    bindCanvas();
    const h = document.querySelector('.hint'); if (h) h.textContent = 'Drag to move · tap to select · arrows scale/rotate';
  } else renderEditor();
}

// ---------- PUBLISH ----------
function viewPublish() {
  $app.innerHTML = `<div class="screen">${titleRow('New outfit')}
    <div style="padding:8px 20px"><div style="background:${ed.wallpaper};border-radius:16px;border:1px solid var(--line);min-height:260px;position:relative;overflow:hidden">
      ${ed.pieces.map(p=>`<div style="position:absolute;left:${p.x*.55}px;top:${p.y*.55}px;width:${80*p.scale}px;transform:rotate(${p.rot}deg)"><img src="${p.image}" style="width:100%"></div>`).join('')}
    </div></div>
    <div style="padding:14px 20px">
      <label style="font-size:13px;color:#555">Caption</label>
      <textarea id="cap" rows="3" placeholder="Say something about your look... #hashtags @mentions" style="width:100%;border:1.5px solid #ddd;border-radius:12px;padding:12px"></textarea>
    </div>
    <div id="perr"></div>
    <div style="padding:0 20px 20px"><button class="btn" id="pub">Share outfit</button></div>
  </div>`;
  document.getElementById('pub').onclick = async () => {
    const caption = document.getElementById('cap').value;
    try {
      const d = await api('/api/outfits', { method: 'POST', body: { caption, wallpaper: ed.wallpaper,
        pieces: ed.pieces.map(p => ({ item_id: p.item_id, image: p.sticker ? p.image : undefined, x: p.x, y: p.y, scale: p.scale, rot: p.rot })) } });
      ME.points += 5; ed = null;
      go('#/outfit/' + d.outfit.id);
    } catch (ex) { document.getElementById('perr').innerHTML = `<div class="err" style="margin:0 20px">${esc(ex.error)}</div>`; }
  };
}

// ---------- SAVE TO COLLECTION ----------
async function saveToCollection(refId) {
  const cols = (await api('/api/collections')).collections;
  const sugg = ['Skirts','Blue','Jeans','School','Spring'];
  const ov = document.createElement('div');
  ov.innerHTML = `<div class="sheet" style="height:auto;max-height:70%">${titleRow('Save to collection', `<button class="right-icon" id="newcol">${I.plus}</button>`)}
    <div style="padding:6px 0 4px;text-align:center;color:var(--gray);font-size:13px">My item collections</div>
    <div style="overflow-y:auto">${cols.map(c => `<button class="coll-pill" data-col="${c.id}" style="border-color:${c.color};background:${c.color};color:#fff;width:calc(100% - 32px)">
      <span class="cnt" style="color:${c.color}">${c.count||0}</span>${esc(c.name)}<span class="chk">✓</span></button>`).join('')}</div>
    <div style="padding:14px 16px 4px;color:var(--ink);font-size:14px">Create collection from suggestions</div>
    <div class="sugg">${sugg.map(s=>`<button class="chip" data-sugg="${s}">${s}</button>`).join('')}</div>
    <div style="padding:10px"><button class="btn ghost" id="closesheet">Close</button></div></div>`;
  ov.style.cssText = 'position:absolute;inset:0;background:rgba(0,0,0,.35);z-index:50;display:flex;align-items:flex-end';
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  $app.appendChild(ov);
  ov.querySelector('#closesheet').onclick = () => ov.remove();
  ov.querySelector('#newcol').onclick = async () => {
    const name = prompt('Collection name'); if (!name) return;
    await api('/api/collections', { method: 'POST', body: { name, color: '#ff6b35' } });
    ov.remove(); saveToCollection(refId);
  };
  ov.querySelectorAll('[data-col]').forEach(b => b.onclick = async () => {
    await api(`/api/collections/${b.dataset.col}/add`, { method: 'POST', body: { ref_id: refId } });
    ov.remove(); toast('Saved to collection ✓');
  });
  ov.querySelectorAll('[data-sugg]').forEach(b => b.onclick = async () => {
    await api('/api/collections', { method: 'POST', body: { name: b.dataset.sugg, color: '#ff6b35' } });
    ov.remove(); saveToCollection(refId);
  });
}
function toast(t) {
  const d = document.createElement('div');
  d.textContent = t;
  d.style.cssText = 'position:absolute;bottom:90px;left:50%;transform:translateX(-50%);background:#1a1a1a;color:#fff;padding:10px 20px;border-radius:20px;font-size:14px;z-index:99';
  $app.appendChild(d); setTimeout(() => d.remove(), 1800);
}

// ---------- CHALLENGES ----------
let chTab = 'popular';
async function viewChallenges() {
  const d = await api('/api/challenges');
  $app.innerHTML = `<div class="screen">${titleRow('Challenges', `<button class="right-icon">${I.hist}</button>`)}
    <div class="searchbar">${I.search}<input placeholder="Search all challenges"></div>
    <div style="padding:4px 16px"><button class="btn" data-go="#/challenges/new">CREATE CHALLENGE</button></div>
    <div class="tabs"><button class="${chTab=='popular'?'on':''}" data-ct="popular">Popular</button><button class="${chTab=='recent'?'on':''}" data-ct="recent">Recent</button></div>
    ${d.challenges.map(c => `<div class="ch-card" data-go="#/challenges/${c.id}" style="cursor:pointer">
      <img class="chimg" src="/api/challengeimg/${c.id}"><span class="status">● ${esc(c.status)}</span>
      <div class="choverlay">
        <div class="chtop"><img src="${c.avatar}"><div><div class="nm">${esc(c.display_name)}${vbadge(c)} <span class="flw-tag">FOLLOWING</span></div><div class="tm" style="font-size:11px;color:var(--gray)">${ago(c.created_at)}</div></div></div>
        <div class="ttl">${esc(c.title)}</div><div class="dsc">${esc(c.description)}</div>
        <div class="chrow"><span class="pts">${fmtN(c.participants)} participants</span><button class="part" data-go="#/challenges/${c.id}">Participate</button></div>
      </div>
    </div>`).join('')}
  </div>${nav()}`;
  document.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { chTab = b.dataset.ct; viewChallenges(); });
}
async function viewChallenge(id) {
  const d = await api('/api/challenges/' + id);
  const c = d.challenge;
  $app.innerHTML = `<div class="screen">${titleRow(c.title)}
    <img class="chimg" style="height:130px;margin:0 16px;border-radius:16px;width:calc(100% - 32px);display:block" src="/api/challengeimg/${c.id}">
    <div style="padding:12px 20px">
      <span class="live-badge">● ${esc(c.status)}</span>
      <span style="float:right;color:var(--gray);font-size:12px">ENDS ${esc((c.ends_at||'').slice(0,10))}</span>
      <div style="font-size:20px;font-weight:800;margin-top:8px">${esc(c.title)}</div>
      <div style="color:#555;margin-top:4px">${esc(c.description)}</div>
      ${c.rules ? `<div class="info-bar" style="margin:12px 0"><span style="display:flex;gap:8px;align-items:center">${I.tag} ${esc(c.rules)}</span></div>` : ''}
      ${c.kind === 'one_piece' && d.piece ? `<div class="info-bar" style="margin:12px 0"><span style="display:flex;gap:10px;align-items:center"><img src="${d.piece.image}" style="width:44px;height:44px;border-radius:10px;background:#fafafa"> <span><b>قطعة واحدة، ٣ ستايلات</b><br>Your look must include: ${esc(d.piece.brand)} ${esc(d.piece.name)}</span></span></div>` : ''}
      <button class="btn" id="parti">Participate</button>
    </div>
    <div class="sec-title">Entries (most votes first)</div>
    ${d.entries.map((e,i) => `<div class="lb-row"><span class="rk">${i+1}</span><img src="${e.image}" style="border-radius:10px" data-go="#/outfit/${e.outfit_id}"><div><div class="nm">${esc(e.display_name)}</div><div class="pt">${e.votes} votes</div></div><button class="chip ${e.voted?'on':''}" data-vote="${e.outfit_id}">${e.voted?'❤️ Voted':'🤍 Vote'}</button></div>`).join('') || '<div class="center-note">No entries yet</div>'}
  </div>${nav()}`;
  document.getElementById('parti').onclick = async () => {
    if (!ME) return go('#/login');
    const mine = (await api('/api/users/' + ME.username)).outfits;
    if (!mine.length) { toast('Create an outfit first'); ed = newEd(); return go('#/create'); }
    const ov = document.createElement('div');
    ov.innerHTML = `<div class="sheet" style="height:auto;max-height:70%">${titleRow('Enter with which look?')}
      <div class="o-grid" style="padding:10px 16px">${mine.map(o => `<img src="${o.image}" data-ent="${o.id}">`).join('')}</div>
      <div style="padding:10px"><button class="btn ghost" id="closesheet">Cancel</button></div></div>`;
    ov.style.cssText = 'position:absolute;inset:0;background:rgba(0,0,0,.35);z-index:50;display:flex;align-items:flex-end';
    ov.onclick = (ev) => { if (ev.target === ov) ov.remove(); };
    $app.appendChild(ov);
    ov.querySelector('#closesheet').onclick = () => ov.remove();
    ov.querySelectorAll('[data-ent]').forEach(img => img.onclick = async () => {
      try { await api(`/api/challenges/${id}/enter`, { method: 'POST', body: { outfit_id: img.dataset.ent } }); ov.remove(); toast('Entered ✓'); viewChallenge(id); }
      catch (ex) { ov.remove(); toast(ex.error); }
    });
  };
  document.querySelectorAll('[data-vote]').forEach(b => b.onclick = async () => {
    if (!ME) return go('#/login');
    await api(`/api/challenges/${id}/vote`, { method: 'POST', body: { outfit_id: b.dataset.vote } });
    viewChallenge(id);
  });
}
function viewNewChallenge() {
  $app.innerHTML = `<div class="screen">${titleRow('Create challenge')}
    <form id="cf" style="padding:14px 22px">
      <label>Topic / title</label><input name="title" required style="width:100%;padding:12px;border:1.5px solid #ddd;border-radius:12px">
      <label>Description</label><textarea name="description" rows="3" style="width:100%;padding:12px;border:1.5px solid #ddd;border-radius:12px"></textarea>
      <label>Rules</label><textarea name="rules" rows="2" placeholder="One look per creator. Most liked wins." style="width:100%;padding:12px;border:1.5px solid #ddd;border-radius:12px"></textarea>
      <label>Duration (days)</label><input name="days" type="number" value="7" style="width:100%;padding:12px;border:1.5px solid #ddd;border-radius:12px">
      <label>Type</label><select name="kind" id="ckind" style="width:100%;padding:12px;border:1.5px solid #ddd;border-radius:12px"><option value="open">Open theme</option><option value="one_piece">قطعة واحدة، ٣ ستايلات (1 piece, 3 styles)</option></select>
      <div id="cpiece" style="display:none"><label>The piece everyone must style</label><div id="cpick" class="item-grid" style="max-height:200px;overflow-y:auto"></div></div>
      <button class="btn">Create challenge</button>
    </form></div>`;
  let pieceId = null;
  document.getElementById('ckind').onchange = async (e) => {
    const on = e.target.value === 'one_piece';
    document.getElementById('cpiece').style.display = on ? 'block' : 'none';
    if (on && ME) {
      const mine = (await api('/api/users/' + ME.username)).items;
      document.getElementById('cpick').innerHTML = mine.map(it => `<div class="item-cell" data-pc="${it.id}" style="cursor:pointer"><img src="${it.image}"><div class="br">${esc(it.brand)}</div></div>`).join('') || '<div class="center-note">Upload items first</div>';
      document.querySelectorAll('[data-pc]').forEach(c2 => c2.onclick = () => {
        pieceId = c2.dataset.pc;
        document.querySelectorAll('[data-pc]').forEach(x => x.style.outline = '');
        c2.style.outline = '2px solid var(--orange)';
      });
    }
  };
  document.getElementById('cf').onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    const d = await api('/api/challenges', { method: 'POST', body: { title: f.get('title'), description: f.get('description'), rules: f.get('rules'), days: +f.get('days'), kind: f.get('kind'), item_id: pieceId } });
    go('#/challenges/' + d.challenge.id);
  };
}

// ---------- EDIT PROFILE ----------
async function viewEditProfile() {
  if (!ME) return go('#/login');
  $app.innerHTML = `<div class="screen">${titleRow('Edit profile')}
    <form id="epf" style="padding:14px 20px">
      <label style="font-size:13px;color:#555">Display name</label>
      <input name="display_name" value="${esc(ME.display_name)}" maxlength="40" style="width:100%;padding:11px;border:1.5px solid #ddd;border-radius:12px;margin-bottom:12px">
      <label style="font-size:13px;color:#555">Username</label>
      <input value="@${esc(ME.username)}" disabled style="width:100%;padding:11px;border:1.5px solid #eee;border-radius:12px;margin-bottom:12px;color:#999">
      <label style="font-size:13px;color:#555">Bio</label>
      <textarea name="bio" rows="3" maxlength="160" placeholder="Tell the community about your style..." style="width:100%;border:1.5px solid #ddd;border-radius:12px;padding:12px;margin-bottom:12px">${esc(ME.bio || '')}</textarea>
      <label style="font-size:13px;color:#555">Banner color</label>
      <div class="colors" style="margin-bottom:16px">${['#f4a259','#e76f51','#2a9d8f','#457b9d','#8e7cc3','#ff5d8f','#1a1a1a'].map(c => `<button type="button" class="c ${ME.banner == c ? 'on' : ''}" data-bc="${c}" style="background:${c};width:34px;height:34px;border-radius:50%"></button>`).join('')}</div>
      <div id="eperr"></div>
      <button class="btn">Save profile</button>
    </form>
  </div>${nav()}`;
  let banner = ME.banner;
  document.querySelectorAll('[data-bc]').forEach(b => b.onclick = () => {
    banner = b.dataset.bc;
    document.querySelectorAll('[data-bc]').forEach(x => x.classList.toggle('on', x === b));
  });
  document.getElementById('epf').onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    try {
      const d = await api('/api/me', { method: 'PATCH', body: { display_name: f.get('display_name'), bio: f.get('bio'), banner } });
      ME = d.user; go('#/me');
    } catch (ex) { document.getElementById('eperr').innerHTML = `<div class="err">${esc(ex.error)}</div>`; }
  };
}

// ---------- PROFILE ----------
async function viewProfile(username) {
  const d = await api('/api/users/' + username);
  const u = d.user;
  const self = ME && ME.id === u.id;
  $app.innerHTML = `<div class="screen">${titleRow('')}
    <div class="pf-banner" style="background:${u.banner||'#f4a259'}"></div>
    <div class="pf-av"><img src="${u.avatar}"></div>
    <div class="pf-name">${esc(u.display_name)}${vbadge(u)}</div>
    <div class="pf-handle">@${esc(u.username)}</div>
    <div class="pf-stats">
      <div><b>${d.following}</b><span>Following</span></div>
      <div><b>${d.followers}</b><span>Followers</span></div>
      <div style="margin-left:auto">${self ? `<button class="flw od-creator" data-go="#/edit-profile" style="border:1.5px solid #ddd;border-radius:20px;padding:8px 16px">Edit profile</button>` : `<button class="flw od-creator" id="pfollow" style="border:1.5px solid #ddd;border-radius:20px;padding:8px 16px">${d.is_following?'Following':'+ Follow'}</button>`}</div>
    </div>
    <div class="pf-bio"><div class="lbl">Bio</div>${esc(u.bio) || '<span style="color:#bbb">No bio yet</span>'}</div>
    <div class="tabs" style="border-bottom:1px solid var(--line)">
      <button class="on" data-ptab="outfits">Outfits</button><button data-ptab="items">Items</button><button data-ptab="challenges">Challenges</button>
    </div>
    <div id="pcontent"></div>
  </div>${nav()}`;
  const render = (t) => {
    const el = document.getElementById('pcontent');
    document.querySelectorAll('[data-ptab]').forEach(b => b.classList.toggle('on', b.dataset.ptab === t));
    if (t === 'outfits') el.innerHTML = `<div class="o-grid">${d.outfits.map(o=>`<img src="${o.image}" data-go="#/outfit/${o.id}">`).join('') || '<div class="center-note">No outfits yet</div>'}</div>`;
    if (t === 'items') el.innerHTML = `<div class="item-grid">${d.items.map(o=>`<div class="item-cell" data-go="#/item/${o.id}"><img src="${o.image}"><div class="br">${esc(o.brand)}</div></div>`).join('') || '<div class="center-note">No items yet</div>'}</div>`;
    if (t === 'challenges') el.innerHTML = d.challenges.map(c=>`<div class="lb-row"><div><div class="nm">${esc(c.title)}</div><div class="pt">${esc(c.status)}</div></div><button class="chev" data-go="#/challenges/${c.id}">›</button></div>`).join('') || '<div class="center-note">No challenges yet</div>';
  };
  render('outfits');
  document.querySelectorAll('[data-ptab]').forEach(b => b.onclick = () => render(b.dataset.ptab));
  const pf = document.getElementById('pfollow');
  if (pf) pf.onclick = async () => { if (!ME) return go('#/login');
    const r = await api(`/api/users/${username}/follow`, { method: 'POST' }); pf.textContent = r.following ? 'Following' : '+ Follow'; };
}

// ---------- ME / WARDROBE ----------
async function viewMe() {
  if (!ME) return go('#/login');
  await viewProfile(ME.username);
  const cols = (await api('/api/collections')).collections;
  const el = document.getElementById('pcontent');
  el.insertAdjacentHTML('beforebegin', `<div class="sec-title">My collections</div>
    <div id="mycols">${cols.map(c=>`<div class="coll-pill" style="border-color:${c.color};color:${c.color}"><span class="cnt" style="background:${c.color};color:#fff">${c.count||0}</span>${esc(c.name)}</div>`).join('')}</div>`);
}

// ---------- CHATS ----------
async function viewChats() {
  if (!ME) return go('#/login');
  const d = await api('/api/chats');
  $app.innerHTML = `<div class="screen">${titleRow('Chats')}
    <div class="searchbar">${I.search}<input placeholder="Search chats"></div>
    ${d.chats.map(c => `<div class="chat-row" data-go="#/chats/${c.id}"><img src="${c.other.avatar}"><div><div class="nm">${esc(c.other.display_name)}</div><div class="pv">${esc(c.last ? c.last.text : 'Say hi 👋')}</div></div><span class="tm">${c.last ? ago(c.last.created_at) : ''}</span></div>`).join('') || '<div class="center-note">No chats yet. Open a profile and say hi!</div>'}
  </div>${nav()}`;
}
async function viewChat(id) {
  if (!ME) return go('#/login');
  const d = await api('/api/chats/' + id);
  $app.innerHTML = `<div class="screen" style="display:flex;flex-direction:column">${titleRow('Chat')}
    <div class="msg-list" id="ml">${d.messages.map(m => `<div class="bubble ${m.sender_id===ME.id?'me':'them'}">${esc(m.text)}</div>`).join('') || '<div class="center-note">No messages yet</div>'}</div>
  </div>
  <div class="cbox"><input id="min" placeholder="Message..."><button id="msend">Send</button></div>${nav()}`;
  const ml = document.getElementById('ml'); ml.scrollTop = ml.scrollHeight;
  document.getElementById('msend').onclick = async () => {
    const v = document.getElementById('min').value.trim(); if (!v) return;
    await api(`/api/chats/${id}/messages`, { method: 'POST', body: { text: v } }); viewChat(id);
  };
}

// ---------- SPOTLIGHT ----------
async function viewSpotlight() {
  const d = await api('/api/spotlight');
  $app.innerHTML = `<div class="screen">${titleRow('Weekly Spotlight')}
    <div style="text-align:center;padding:6px 0 0;font-size:34px;color:#f4a259">${I.crown}</div>
    <div style="text-align:center;font-size:22px;font-weight:800">Weekly Spotlight</div>
    <div style="text-align:center;color:var(--gray);font-size:13px">Top creators of the week</div>
    <div class="tabs"><button class="on">Outfits</button><button>Items</button><button data-go="#/challenges">Challenges</button></div>
    <div class="info-bar"><span>Points = likes + fires + challenge wins this week</span><span>${I.help}</span></div>
    <div class="info-bar"><span class="live-badge">● SPOTLIGHT LIVE</span><span style="color:var(--gray)">ENDS SUNDAY</span></div>
    ${d.leaders.map((u,i) => `<div class="lb-row"><span class="rk">${i+1}</span><img src="${u.avatar}"><div><div class="nm">${esc(u.display_name)}${vbadge(u)}</div><div class="pt">${u.points} spotlight points</div></div><button class="chev" data-go="#/user/${u.username}">›</button></div>`).join('')}
  </div>${nav()}`;
}

// ---------- SEARCH ----------
function viewSearch() {
  $app.innerHTML = `<div class="screen">${titleRow('Search')}
    <div class="searchbar">${I.search}<input id="sq" placeholder="Search people, outfits, items, #tags" autofocus></div>
    <div id="sres"></div>
  </div>${nav()}`;
  let t;
  document.getElementById('sq').oninput = (e) => {
    clearTimeout(t);
    t = setTimeout(async () => {
      const d = await api('/api/search?q=' + encodeURIComponent(e.target.value));
      document.getElementById('sres').innerHTML =
        (d.users.map(u=>`<div class="chat-row" data-go="#/user/${u.username}"><img src="${u.avatar}"><div class="nm">${esc(u.display_name)}${vbadge(u)}<div class="pv">@${esc(u.username)}</div></div></div>`).join('')) +
        (d.outfits.length ? `<div class="sec-title">Outfits</div><div class="o-grid">${d.outfits.map(o=>`<img src="${o.image}" data-go="#/outfit/${o.id}">`).join('')}</div>` : '') +
        (d.items.length ? `<div class="sec-title">Items</div><div class="item-grid">${d.items.map(o=>`<div class="item-cell" data-go="#/item/${o.id}"><img src="${o.image}"><div class="br">${esc(o.brand)}</div></div>`).join('')}</div>` : '');
    }, 250);
  };
}

// ---------- NOTIFICATIONS ----------
async function viewNotifications() {
  if (!ME) return go('#/login');
  const demo = [
    { avatar: '/api/avatar/seora', tx: '<b>seora</b> liked your outfit ❤️', tm: '5 minutes ago' },
    { avatar: '/api/avatar/nina_kim', tx: '<b>Nina Kim</b> started following you', tm: '1 hours ago' },
    { avatar: '/api/avatar/lea_moreau', tx: '<b>Lea Moreau</b> commented: "Love this!!"', tm: '3 hours ago' },
  ];
  $app.innerHTML = `<div class="screen">${titleRow('Notifications')}
    ${demo.map(n => `<div class="notif"><img src="${n.avatar}"><div><div class="tx">${n.tx}</div><div class="tm">${n.tm}</div></div></div>`).join('')}
  </div>${nav()}`;
}

// ---------- MORE ----------
function viewMore() {
  const row = (ic, t, go2) => `<div class="menu-row" ${go2?`data-go="${go2}"`:''}><span class="mi">${ic}</span>${t}<span class="chev">›</span></div>`;
  $app.innerHTML = `<div class="screen">${titleRow('More')}
    ${row(I.user,'My profile','#/me')}
    ${row(I.bookmark,'My collections','#/me')}
    ${row(I.crown,'Spotlight','#/spotlight')}
    ${row(I.trophy,'Challenges','#/challenges')}
    ${row(I.bag,'Shop','#/shop')}
    ${row(I.flame,'لوك','#/look')}
    ${row('📣','My ads','#/ads')}
    ${ME && ME.is_admin ? row('🛠','Ads admin','#/admin') : ''}
    ${row(I.gem,'Premium','#/premium')}
    ${row(I.globe,'Language: English','#/language')}
    ${row(I.help,'Help Center','#/help')}
    ${ME ? row(I.logout,'Log out','#/logout') : row(I.login,'Log in','#/login')}
  </div>${nav()}`;
}
async function viewShop() {
  const d = await api('/api/items');
  $app.innerHTML = `<div class="screen">${titleRow('Shop')}<div class="hint">Explore items <span style="background:var(--red);color:#fff;font-size:10px;border-radius:6px;padding:1px 5px">BETA</span></div>
    <div class="item-grid">${d.items.map(it => `<div class="item-cell" data-go="#/item/${it.id}"><img src="${it.image}"><div class="br">${esc(it.brand)} - ${esc(it.name)}</div></div>`).join('')}</div>
  </div>${nav()}`;
}
function viewPremium() {
  $app.innerHTML = `<div class="screen">${titleRow('الأشيك Premium')}
    <div style="text-align:center;font-size:44px;padding:20px 0 4px;color:var(--orange)">${I.gem}</div>
    <div style="text-align:center;font-size:20px;font-weight:800">Unlock premium creation tools</div>
    <div style="padding:18px 26px;font-size:14px;line-height:2">
      ${['AI background removal (5x faster)','Unlimited collections','No ads','Exclusive stickers & wallpapers','Priority in Spotlight'].map(x=>`<span style="color:var(--orange)">${I.star}</span> ${x}`).join('<br>')}
    </div>
    <div style="padding:0 26px"><button class="btn" onclick="alert('Payments go through the app store in the real flow')">Subscribe</button></div>
    <div class="hint">Manage or cancel anytime in Settings &gt; Subscription</div>
  </div>${nav()}`;
}
async function doLogout(){ await api('/api/logout', { method: 'POST' }); ME = null; go('#/login'); }

// ---------- ROUTER ----------
async function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [page, arg] = h.split('/');
  if (!ME && !['login','signup','reset',''].includes(page)) { /* allow browsing logged out */ }
  try {
    if (page === '') return viewHome();
    if (page === 'login') return viewAuth('login');
    if (page === 'signup') return viewAuth('signup');
    if (page === 'reset') return viewReset();
    if (page === 'logout') return doLogout();
    if (page === 'outfit') return viewOutfit(arg);
    if (page === 'item') return viewItem(arg);
    if (page === 'user') return viewProfile(arg);
    if (page === 'me') return viewMe();
    if (page === 'edit-profile') return viewEditProfile();
    if (page === 'create') return viewCreate();
    if (page === 'challenges' && arg === 'new') return viewNewChallenge();
    if (page === 'challenges' && arg) return viewChallenge(arg);
    if (page === 'challenges') return viewChallenges();
    if (page === 'chats' && arg) return viewChat(arg);
    if (page === 'chats') return viewChats();
    if (page === 'spotlight') return viewSpotlight();
    if (page === 'search') return viewSearch();
    if (page === 'notifications') return viewNotifications();
    if (page === 'shop') return viewShop();
    if (page === 'premium') return viewPremium();
    if (page === 'more') return viewMore();
    if (page === 'story') return viewStory(arg);
    if (page === 'look') return viewLook();
    if (page === 'ads') return viewMyAds();
    if (page === 'admin') return viewAdminAds();
    viewHome();
  } catch (ex) {
    $app.innerHTML = `<div class="screen"><div class="center-note">${esc(ex.error || 'Something went wrong')}<br><br><span class="link" data-go="#/">Back home</span></div></div>${nav()}`;
  }
}
window.addEventListener('hashchange', route);
(async () => { try { const d = await api('/api/me'); ME = d.user; } catch {} route(); })();

// ================= الأشيك additions =================
function downscaleImage(file, maxSide, cb) {
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      cb(cv.toDataURL('image/jpeg', 0.82));
    };
    img.src = r.result;
  };
  r.readAsDataURL(file);
}

// ---------- Stories ----------
function storiesRail(groups) {
  const mine = ME && groups.find(g => g.user.id === ME.id);
  const others = groups.filter(g => !ME || g.user.id !== ME.id);
  const circle = (g) => {
    const unviewed = g.stories.some(s => !s.viewed);
    return `<div class="story-c" data-storyuser="${g.user.id}">
      <div class="ring ${unviewed ? 'unviewed' : ''}"><img src="${g.user.avatar}"></div>
      <div class="snm">${esc(g.user.display_name.split(' ')[0])}</div>
    </div>`;
  };
  const mineAdd = ME ? (mine
    ? `<div class="story-c" data-storyuser="${ME.id}"><div class="ring add ${mine.stories.some(s => !s.viewed) ? 'unviewed' : ''}"><img src="${ME.avatar}"><span class="add-story" id="addstorybadge">+</span></div><div class="snm">Your story</div></div>`
    : `<div class="story-c" id="addstory"><div class="ring add"><img src="${ME.avatar}"><span class="add-story">+</span></div><div class="snm">Your story</div></div>`) : '';
  return `<div class="stories">${mineAdd}${others.map(circle).join('')}</div>`;
}
function bindStoryRail(groups) {
  const add = document.getElementById('addstory');
  if (add) add.onclick = () => storyComposer();
  const badge = document.getElementById('addstorybadge');
  if (badge) badge.onclick = (e) => { e.stopPropagation(); storyComposer(); };
  document.querySelectorAll('[data-storyuser]').forEach(el => el.onclick = () => {
    const g = groups.find(x => x.user.id === el.dataset.storyuser);
    if (g) viewStoryGroup(g);
  });
}
async function storyComposer() {
  if (!ME) return go('#/login');
  const mine = (await api('/api/users/' + ME.username)).outfits;
  const ov = document.createElement('div');
  ov.innerHTML = `<div class="sheet" style="height:auto;max-height:75%">${titleRow('Add to your story')}
    <div style="padding:6px 16px;color:var(--gray);font-size:13px">Stories disappear after 24 hours.</div>
    <div class="o-grid" style="padding:10px 16px">${mine.map(o => `<img src="${o.image}" data-sto="${o.id}">`).join('') || '<div class="center-note">Create an outfit first</div>'}</div>
    <div style="padding:10px"><button class="btn ghost" id="closesheet">Cancel</button></div></div>`;
  ov.style.cssText = 'position:absolute;inset:0;background:rgba(0,0,0,.35);z-index:50;display:flex;align-items:flex-end';
  ov.onclick = (ev) => { if (ev.target === ov) ov.remove(); };
  $app.appendChild(ov);
  ov.querySelector('#closesheet').onclick = () => ov.remove();
  ov.querySelectorAll('[data-sto]').forEach(img => img.onclick = async () => {
    await api('/api/stories', { method: 'POST', body: { outfit_id: img.dataset.sto } });
    ov.remove(); toast('Added to your story ✓'); route();
  });
}
let storyTimer = null;
function viewStoryGroup(g) {
  let i = 0;
  const show = () => {
    const s = g.stories[i];
    if (!s) return closeViewer();
    api(`/api/stories/${s.id}/view`, { method: 'POST' }).catch(() => {});
    $app.innerHTML = `<div class="story-viewer" style="background:${s.bg || '#1a1a1a'}">
      <div class="sprogress">${g.stories.map((_, k) => `<div class="seg ${k < i ? 'done' : ''} ${k === i ? 'live' : ''}"></div>`).join('')}</div>
      <div class="shead"><img src="${g.user.avatar}"><div><div class="nm">${esc(g.user.display_name)}</div><div class="tm">${ago(s.created_at)}</div></div>
        ${ME && ME.id === g.user.id ? `<span class="sviews">👁 ${s.views}</span><button id="sdel">${I.trash}</button>` : ''}
        <button id="sclose">${I.x}</button></div>
      ${s.outfit_id ? `<img class="simg" src="/api/outfitimg/${s.outfit_id}" data-go="#/outfit/${s.outfit_id}">` : `<div class="stext">${esc(s.text)}</div>`}
      <div class="stap left" id="sprev"></div><div class="stap right" id="snext"></div>
      ${s.text && s.outfit_id ? `<div class="scap">${esc(s.text)}</div>` : ''}
    </div>`;
    document.getElementById('sclose').onclick = closeViewer;
    document.getElementById('snext').onclick = () => { clearTimeout(storyTimer); i++; show(); };
    document.getElementById('sprev').onclick = () => { clearTimeout(storyTimer); if (i > 0) { i--; show(); } };
    const del = document.getElementById('sdel');
    if (del) del.onclick = async () => { await api('/api/stories/' + s.id, { method: 'DELETE' }); closeViewer(); toast('Story deleted'); route(); };
    storyTimer = setTimeout(() => { i++; show(); }, 5000);
  };
  const closeViewer = () => { clearTimeout(storyTimer); route(); };
  show();
}
function viewStory() { route(); }

// ---------- لوك (Look) ----------
const LOOK_W = 400, LOOK_H = 520, LOOK_PAD = 14, LOOK_PIECE = 150;
function lookTagPositions(pieces) {
  if (!pieces.length) return [];
  const xs = pieces.map(p => p.x), ys = pieces.map(p => p.y);
  const minX = Math.min(...xs, 0), minY = Math.min(...ys, 0);
  const spanX = Math.max(...xs.map((x, i) => x + LOOK_PIECE * pieces[i].scale), 1) - minX;
  const spanY = Math.max(...ys.map((y, i) => y + LOOK_PIECE * pieces[i].scale), 1) - minY;
  const k = Math.min((LOOK_W - LOOK_PAD * 2) / spanX, (LOOK_H - LOOK_PAD * 2) / spanY, 3.0);
  const offX = (LOOK_W - spanX * k) / 2, offY = (LOOK_H - spanY * k) / 2;
  return pieces.map(p => ({
    ...p,
    left: (offX + (p.x - minX) * k) / LOOK_W * 100,
    top: (offY + (p.y - minY) * k) / LOOK_H * 100,
  }));
}
function lookClip(o, ad) {
  const tags = ad ? [] : lookTagPositions(o.pieces || []);
  return `<div class="look-clip ${ad ? 'is-ad' : ''}" ${ad ? `data-lookad="${ad.id}"` : ''}>
    <div class="look-stage">
      <div class="look-anim">
        <img class="look-img" src="${ad ? ad.card.image : o.image}">
        ${!ad ? tags.map(t => `<button class="look-tag" style="left:${t.left}%;top:${t.top}%" data-ltag="${t.item_id}" title="${esc(t.brand)} ${esc(t.name)}">•</button>`).join('') : ''}
      </div>
    </div>
    <div class="look-rail">
      ${!ad ? `<button data-llike="${o.id}">${o.liked ? I.heartF : I.heart}<span>${fmtN(o.likes)}</span></button>
      <button data-lfire="${o.id}">${I.flame}<span>${fmtN(o.fires)}</span></button>
      <button data-go="#/outfit/${o.id}">${I.comment}<span>${fmtN(o.comments)}</span></button>
      <button data-lsave="${o.id}">${I.bookmark}<span>حفظ</span></button>` : ''}
    </div>
    <div class="look-meta">
      <div class="creator" data-go="#/user/${ad ? ad.owner.username : o.creator.username}">
        <img src="${ad ? ad.owner.avatar : o.creator.avatar}"><div><div class="nm">${esc(ad ? ad.owner.display_name : o.creator.display_name)}${ad ? '' : vbadge(o.creator)}</div>
        <div class="tm">${ad ? '<span class="sp-badge">Sponsored · إعلان ممول</span>' : ago(o.created_at)}</div></div>
      </div>
      ${(ad ? ad.name : o.caption) ? `<div class="lcap">${esc(ad ? (ad.name || '') : o.caption)}</div>` : ''}
      ${ad ? `<button class="chip on" data-adclick="${ad.id}" data-link="${ad.kind === 'outfit' ? '#/outfit/' + ad.ref_id : '#/item/' + ad.ref_id}">شوف اللوك</button>` : ''}
    </div>
  </div>`;
}
async function viewLook() {
  const [d, adData] = await Promise.all([
    api('/api/look'),
    api('/api/ads/serve?count=3').catch(() => ({ ads: [] })),
  ]);
  const clips = [];
  d.clips.forEach((o, i) => {
    clips.push(lookClip(o));
    if ((i + 1) % 3 === 0) {
      const a = adData.ads[(Math.floor(i / 3)) % adData.ads.length];
      if (a && !clips.some(c => c.includes(`data-lookad="${a.id}"`))) clips.push(lookClip(null, a));
    }
  });
  $app.innerHTML = `<div class="screen look-screen">
    <div class="look-head">${titleRow('لوك', `<button class="right-icon" data-go="#/">${I.home}</button>`)}</div>
    <div class="look-feed" id="lfeed">${clips.join('') || '<div class="center-note">No looks yet</div>'}</div>
  </div>${nav()}`;
  document.querySelectorAll('[data-llike]').forEach(b => b.onclick = async () => {
    if (!ME) return go('#/login');
    await api(`/api/outfits/${b.dataset.llike}/like`, { method: 'POST' }); viewLook();
  });
  document.querySelectorAll('[data-lfire]').forEach(b => b.onclick = async () => {
    if (!ME) return go('#/login');
    await api(`/api/outfits/${b.dataset.lfire}/fire`, { method: 'POST' }); viewLook();
  });
  document.querySelectorAll('[data-lsave]').forEach(b => b.onclick = () => ME ? saveToCollection(b.dataset.lsave) : go('#/login'));
  document.querySelectorAll('[data-ltag]').forEach(b => b.onclick = (e) => { e.stopPropagation(); go('#/item/' + b.dataset.ltag); });
  bindAdCards();
  // sponsored impressions when a sponsored clip is mostly visible
  const seen = new Set();
  const obs = new IntersectionObserver((ents) => {
    ents.forEach(en => {
      if (en.isIntersecting && en.intersectionRatio >= 0.5) {
        const id = en.target.dataset.lookad;
        if (id && !seen.has(id)) { seen.add(id); api('/api/ads/impressions', { method: 'POST', body: { ids: [id] } }).catch(() => {}); }
      }
    });
  }, { threshold: [0.5] });
  document.querySelectorAll('[data-lookad]').forEach(el => obs.observe(el));
}

// ---------- Sponsored ads: promote + my ads + admin ----------
async function promoteSheet(kind, refId) {
  let balance = 0;
  try { balance = (await api('/api/ads/wallet')).balance; } catch {}
  const ov = document.createElement('div');
  ov.innerHTML = `<div class="sheet" style="height:auto">${titleRow('📣 Promote (إعلان ممول)')}
    <form id="prf" style="padding:8px 18px">
      <div class="info-bar"><span>Your ad balance: <b>${balance.toFixed(2)} EGP</b></span></div>
      <label>Budget (EGP, min 50)</label><input name="budget" type="number" value="100" min="50" style="width:100%;padding:11px;border:1.5px solid #ddd;border-radius:12px">
      <label>Duration (days, max 30)</label><input name="days" type="number" value="7" min="1" max="30" style="width:100%;padding:11px;border:1.5px solid #ddd;border-radius:12px">
      <div id="prerr"></div>
      <button class="btn">Start campaign</button>
    </form>
    <div class="hint">Pricing: 0.10 EGP per view, 1 EGP per tap. Campaigns go live after admin approval.</div>
    <div style="padding:10px"><button class="btn ghost" id="closesheet">Cancel</button></div></div>`;
  ov.style.cssText = 'position:absolute;inset:0;background:rgba(0,0,0,.35);z-index:50;display:flex;align-items:flex-end';
  ov.onclick = (ev) => { if (ev.target === ov) ov.remove(); };
  $app.appendChild(ov);
  ov.querySelector('#closesheet').onclick = () => ov.remove();
  ov.querySelector('#prf').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await api('/api/ads', { method: 'POST', body: { kind, ref_id: refId, budget: +f.get('budget'), days: +f.get('days') } });
      ov.remove(); toast('Campaign submitted for approval ✓'); go('#/ads');
    } catch (ex) { ov.querySelector('#prerr').innerHTML = `<div class="err">${esc(ex.error)}</div>`; }
  };
}
async function viewMyAds() {
  if (!ME) return go('#/login');
  const d = await api('/api/ads/mine');
  const st = (s) => ({ pending: '⏳ Pending approval', active: '🟢 Live', paused: '⏸ Paused', rejected: '🔴 Rejected (refunded)', finished: '✅ Finished' }[s] || s);
  $app.innerHTML = `<div class="screen">${titleRow('My ads · إعلاناتي')}
    <div class="ad-balance"><div><div class="lbl">AD BALANCE</div><div class="bal">${d.balance.toFixed(2)} EGP</div></div>
      <div class="hint" style="padding:0;text-align:right">To top up, contact the admin</div></div>
    ${d.campaigns.map(c => `<div class="ad-row">
      <img src="${c.card ? c.card.image : ''}">
      <div><div class="nm">${esc(c.name || '(no title)')}</div>
        <div class="pt">${st(c.status)}</div>
        <div class="pt">👁 ${c.impressions} · 🖱 ${c.clicks} · ${c.spent.toFixed(2)}/${c.budget} EGP</div></div>
      <span class="tm">${(c.created_at || '').slice(0, 10)}</span>
    </div>`).join('') || '<div class="center-note">No campaigns yet. Promote one of your outfits or items 📣</div>'}
  </div>${nav()}`;
}
async function viewAdminAds() {
  if (!ME) return go('#/login');
  if (!ME.is_admin) return go('#/');
  const d = await api('/api/admin/ads');
  const btn = (c, action, label) => `<button class="chip" data-act="${action}" data-cid="${c.id}">${label}</button>`;
  $app.innerHTML = `<div class="screen">${titleRow('Ads admin · إدارة الإعلانات')}
    <div class="sec-title">Top up a wallet</div>
    <form id="topf" style="display:flex;gap:8px;padding:0 16px 14px">
      <input name="username" placeholder="username" style="flex:1;padding:10px;border:1.5px solid #ddd;border-radius:12px">
      <input name="amount" type="number" placeholder="EGP" style="width:90px;padding:10px;border:1.5px solid #ddd;border-radius:12px">
      <button class="chip on">Add</button>
    </form>
    <div class="sec-title">Campaigns</div>
    ${d.campaigns.map(c => `<div class="ad-row">
      <img src="${c.card ? c.card.image : ''}">
      <div><div class="nm">${esc(c.name || '(no title)')} <span class="tm">@${esc(c.owner.username)}</span></div>
        <div class="pt">${c.status} · 👁 ${c.impressions} · 🖱 ${c.clicks} · ${c.spent.toFixed(2)}/${c.budget} EGP</div>
        <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
          ${c.status === 'pending' ? btn(c, 'approve', '✅ Approve') + btn(c, 'reject', '🔴 Reject') : ''}
          ${c.status === 'active' ? btn(c, 'pause', '⏸ Pause') : ''}
          ${c.status === 'paused' ? btn(c, 'resume', '▶ Resume') : ''}
        </div></div>
    </div>`).join('') || '<div class="center-note">No campaigns</div>'}
  </div>${nav()}`;
  document.getElementById('topf').onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    try { const r = await api('/api/admin/wallet', { method: 'POST', body: { username: f.get('username'), amount: +f.get('amount') } }); toast('New balance: ' + r.balance.toFixed(2) + ' EGP'); }
    catch (ex) { toast(ex.error); }
  };
  document.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
    await api(`/api/admin/ads/${b.dataset.cid}/${b.dataset.act}`, { method: 'POST' });
    viewAdminAds();
  });
}
