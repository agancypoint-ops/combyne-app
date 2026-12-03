// server.js - dependency-free Node server: REST API + static files + SVG image generation
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { db, id, hash } = require('./db');

const PORT = process.env.PORT || 4173;
const PUB = path.join(__dirname, '..', 'public');

const q = {
  userByName: db.prepare('SELECT * FROM users WHERE username=? OR email=?'),
  userById: db.prepare('SELECT * FROM users WHERE id=?'),
  sess: db.prepare('SELECT * FROM sessions WHERE token=?'),
};

function send(res, code, body, type = 'application/json') {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(data);
}
const j = (res, obj, code = 200) => send(res, code, obj);
const err = (res, msg, code = 400) => j(res, { error: msg }, code);

function body(req) {
  return new Promise((resolve) => {
    let d = '';
    req.on('data', (c) => (d += c));
    req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch { resolve({}); } });
  });
}
function auth(req) {
  const m = /(?:^|;\s*)session=([^;]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  const s = q.sess.get(m[1]);
  return s ? q.userById.get(s.user_id) : null;
}
const ADMIN_USERS = (process.env.ADMIN_USERS || 'ahmedhamada').split(',').map(s => s.trim()).filter(Boolean);
const isAdmin = (u) => !!u && (!!u.is_admin || ADMIN_USERS.includes(u.username));
const pub = (u) => u && ({ id: u.id, username: u.username, display_name: u.display_name, bio: u.bio,
  avatar: u.avatar, banner: u.banner, verified: !!u.verified, points: u.points, streak: u.streak, premium: !!u.premium, is_admin: isAdmin(u) });

function outfitRow(o, me) {
  const c = q.userById.get(o.creator_id);
  const likes = db.prepare('SELECT COUNT(*) c FROM likes WHERE outfit_id=?').get(o.id).c;
  const fires = db.prepare('SELECT COUNT(*) c FROM fires WHERE outfit_id=?').get(o.id).c;
  const comments = db.prepare('SELECT COUNT(*) c FROM comments WHERE outfit_id=?').get(o.id).c;
  return { ...o, creator: pub(c), likes, fires, comments,
    liked: me ? !!db.prepare('SELECT 1 x FROM likes WHERE user_id=? AND outfit_id=?').get(me.id, o.id) : false,
    fired: me ? !!db.prepare('SELECT 1 x FROM fires WHERE user_id=? AND outfit_id=?').get(me.id, o.id) : false };
}

// --- SVG image generation (no Combyne artwork) ---
const COLORS = { white:'#f5f5f0', black:'#2b2b2b', blue:'#7aa5d2', green:'#7d9b76', yellow:'#e8d44d',
  orange:'#e8873a', red:'#d94f4f', pink:'#f2b8c6', purple:'#a88bc7', brown:'#8b5e3c', beige:'#e3d5c0',
  gray:'#b0b0b0', silver:'#c9c9cf', cream:'#f1e8d8' };
function itemSVG(item) {
  const c = COLORS[item.color] || '#ccc';
  const st = 'stroke="#3a3a3a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
  const nm = (item.name || '').toLowerCase();
  let inner;
  if (item.category === 'accessories') {
    if (/ring/.test(nm)) inner = `<circle cx="50" cy="62" r="17" fill="none" stroke="${c}" stroke-width="7"/><circle cx="50" cy="62" r="17" fill="none" ${st}/><path d="M44 38 L50 28 L56 38 L50 46 Z" fill="#cfe8ff" ${st}/>`;
    else if (/glass|sunglass|shade/.test(nm)) inner = `<g ${st} fill="${c}"><path d="M18 52 Q18 44 28 44 L42 44 Q48 44 48 52 Q48 64 36 64 Q24 64 24 56 L24 52 Z"/><path d="M82 52 Q82 44 72 44 L58 44 Q52 44 52 52 Q52 64 64 64 Q76 64 76 56 L76 52 Z"/><path d="M48 50 Q50 46 52 50" fill="none"/><path d="M18 48 L8 42 M82 48 L92 42" fill="none"/></g>`;
    else if (/hat|cap|beanie/.test(nm)) inner = `<path d="M28 62 Q28 34 50 34 Q72 34 72 62 Z" fill="${c}" ${st}/><path d="M20 64 Q50 56 80 64 L80 70 Q50 62 20 70 Z" fill="${c}" ${st}/>`;
    else if (/belt/.test(nm)) inner = `<path d="M15 50 L85 50 L85 62 L15 62 Z" fill="${c}" ${st}/><rect x="44" y="47" width="12" height="18" rx="2" fill="none" ${st}/>`;
    else inner = `<path d="M28 35 Q50 75 72 35" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M28 35 Q50 75 72 35" fill="none" ${st}/><circle cx="50" cy="60" r="7" fill="${c}" ${st}/>`;
  } else {
    const shapes = {
      tops: `<path d="M38 26 L24 38 Q21 41 24 44 L32 52 Q34 54 36 51 L38 48 L38 88 Q38 91 41 91 L59 91 Q62 91 62 88 L62 48 L64 51 Q66 54 68 52 L76 44 Q79 41 76 38 L62 26 Q58 32 50 32 Q42 32 38 26 Z" fill="${c}" ${st}/>`,
      jeans: `<path d="M34 18 L66 18 L66 26 L68 88 Q68 91 65 91 L55 91 Q52 91 52 88 L50 46 L48 88 Q48 91 45 91 L35 91 Q32 91 32 88 L34 26 Z" fill="${c}" ${st}/><path d="M34 26 L66 26" fill="none" ${st}/>`,
      pants: `<path d="M34 18 L66 18 L70 88 Q70 91 67 91 L56 91 Q53 91 53 88 L50 48 L47 88 Q47 91 44 91 L33 91 Q30 91 30 88 Z" fill="${c}" ${st}/>`,
      jackets: `<path d="M36 24 L26 32 Q22 35 23 39 L28 88 Q28 91 31 91 L44 91 L44 44 L50 54 L56 44 L56 91 L69 91 Q72 91 72 88 L77 39 Q78 35 74 32 L64 24 Q58 32 50 32 Q42 32 36 24 Z" fill="${c}" ${st}/><path d="M44 44 L50 54 L56 44" fill="none" ${st}/>`,
      skirts: `<path d="M36 26 L64 26 L74 80 Q74 83 71 83 L29 83 Q26 83 26 80 Z" fill="${c}" ${st}/><path d="M36 26 L64 26 L64 32 L36 32 Z" fill="${c}" ${st}/>`,
      dresses: `<path d="M40 18 L44 34 Q50 40 56 34 L60 18 Q66 20 64 26 L60 44 L68 84 Q69 88 65 88 L35 88 Q31 88 32 84 L40 44 L36 26 Q34 20 40 18 Z" fill="${c}" ${st}/>`,
      shoes: `<path d="M20 68 Q20 52 36 50 L54 48 Q68 48 74 56 L80 64 Q82 68 78 68 L22 68 Z" fill="${c}" ${st}/><path d="M20 68 L80 68 L80 75 Q80 78 76 78 L24 78 Q20 78 20 75 Z" fill="#ffffff" ${st}/><path d="M36 56 L44 54 M40 61 L48 59" fill="none" ${st}/>`,
      bags: `<path d="M36 46 Q36 30 50 30 Q64 30 64 46" fill="none" ${st}/><rect x="28" y="46" width="44" height="38" rx="8" fill="${c}" ${st}/><path d="M28 58 L72 58" fill="none" ${st}/>`,
    };
    inner = shapes[item.category] || shapes.tops;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110"><rect width="100" height="110" fill="#fafafa"/>${inner}<text x="50" y="107" font-size="7" text-anchor="middle" fill="#888">${item.brand}</text></svg>`;
}
function outfitSVG(outfitId, wallpaper) {
  const placed = db.prepare('SELECT oi.*, i.brand, i.category, i.color, i.image FROM outfit_items oi JOIN items i ON i.id=oi.item_id WHERE oi.outfit_id=? ORDER BY oi.z').all(outfitId);
  // Normalize the composition's bounding box to fill the frame, like the original app's collages.
  const W = 400, H = 520, PAD = 14, PIECE = 150;
  const xs = placed.map(p => p.x), ys = placed.map(p => p.y);
  const minX = Math.min(...xs, 0), minY = Math.min(...ys, 0);
  const spanX = Math.max(...xs.map((x, i) => x + PIECE * placed[i].scale), 1) - minX;
  const spanY = Math.max(...ys.map((y, i) => y + PIECE * placed[i].scale), 1) - minY;
  const k = Math.min((W - PAD * 2) / spanX, (H - PAD * 2) / spanY, 3.0);
  const offX = (W - spanX * k) / 2, offY = (H - spanY * k) / 2;
  const pieces = placed.map(p => {
    let inner;
    if ((p.image || '').startsWith('data:image/')) {
      inner = `<image href="${p.image}" width="${PIECE}" height="${PIECE}"/>`;
    } else {
      inner = itemSVG({ category: p.category, color: p.color, brand: '' })
        .replace(/<rect[^/]*\/>/, '')
        .replace('<svg ', `<svg width="${PIECE}" height="${PIECE * 1.1}" `);
    }
    const px = offX + (p.x - minX) * k, py = offY + (p.y - minY) * k;
    return `<g transform="translate(${px},${py}) scale(${p.scale * k}) rotate(${p.rot})">${inner}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${wallpaper || '#faf7f2'}"/>${pieces}</svg>`;
}
function avatarSVG(username) {
  const hue = [...username].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="hsl(${hue},60%,80%)"/><circle cx="50" cy="38" r="16" fill="hsl(${hue},50%,60%)"/><path d="M20 95 Q50 55 80 95 Z" fill="hsl(${hue},50%,60%)"/></svg>`;
}

const routes = [];
const route = (method, pattern, fn) => routes.push({ method, re: new RegExp('^' + pattern + '$'), fn });

route('POST', '/api/signup', async (req, res) => {
  const { username, email, password, display_name } = await body(req);
  if (!username || !email || !password) return err(res, 'username, email and password are required');
  if (q.userByName.get(username, email)) return err(res, 'Username or email already taken', 409);
  const uid = id();
  db.prepare('INSERT INTO users(id,username,display_name,email,password_hash,avatar) VALUES(?,?,?,?,?,?)')
    .run(uid, username, display_name || username, email, hash(password), `/api/avatar/${username}`);
  [['Everyday','#ff4d6d'],['Work','#4361ee'],['Festival','#8338ec']].forEach(([n,c]) =>
    db.prepare('INSERT INTO collections(id,user_id,name,color) VALUES(?,?,?,?)').run(id(), uid, n, c));
  const token = id() + id();
  db.prepare("INSERT INTO sessions VALUES(?,?,datetime('now'))").run(token, uid);
  res.setHeader('Set-Cookie', `session=${token}; Path=/; HttpOnly; SameSite=Lax`);
  j(res, { user: pub(q.userById.get(uid)) });
});
route('POST', '/api/login', async (req, res) => {
  const { username, password } = await body(req);
  const u = q.userByName.get(username || '', username || '');
  if (!u || u.password_hash !== hash(password || '')) return err(res, 'Wrong username or password', 401);
  const token = id() + id();
  db.prepare("INSERT INTO sessions VALUES(?,?,datetime('now'))").run(token, u.id);
  res.setHeader('Set-Cookie', `session=${token}; Path=/; HttpOnly; SameSite=Lax`);
  j(res, { user: pub(u) });
});
route('POST', '/api/logout', (req, res) => {
  const me = auth(req); if (me) db.prepare('DELETE FROM sessions WHERE user_id=?').run(me.id);
  res.setHeader('Set-Cookie', 'session=; Path=/; Max-Age=0');
  j(res, { ok: true });
});
route('GET', '/api/me', (req, res) => { const me = auth(req); j(res, { user: me ? pub(me) : null }); });
route('PATCH', '/api/me', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { display_name, bio, banner } = await body(req);
  if (display_name !== undefined) db.prepare('UPDATE users SET display_name=? WHERE id=?').run(String(display_name).slice(0, 40), me.id);
  if (bio !== undefined) db.prepare('UPDATE users SET bio=? WHERE id=?').run(String(bio).slice(0, 160), me.id);
  if (banner !== undefined) db.prepare('UPDATE users SET banner=? WHERE id=?').run(String(banner).slice(0, 20), me.id);
  j(res, { user: pub(db.prepare('SELECT * FROM users WHERE id=?').get(me.id)) });
});

route('GET', '/api/outfits', (req, res, params, url) => {
  const me = auth(req); const tab = url.searchParams.get('tab') || 'for_you';
  let rows;
  if (tab === 'following' && me) rows = db.prepare('SELECT o.* FROM outfits o JOIN follows f ON f.followee_id=o.creator_id WHERE f.follower_id=? ORDER BY o.created_at DESC').all(me.id);
  else rows = db.prepare('SELECT * FROM outfits ORDER BY created_at DESC').all();
  j(res, { outfits: rows.map(o => outfitRow(o, me)) });
});
route('GET', '/api/outfits/([A-Za-z0-9_-]+)', (req, res, m) => {
  const me = auth(req);
  const o = db.prepare('SELECT * FROM outfits WHERE id=?').get(m[1]);
  if (!o) return err(res, 'Not found', 404);
  const items = db.prepare('SELECT i.*, u.username creator_username, u.display_name creator_name FROM outfit_items oi JOIN items i ON i.id=oi.item_id LEFT JOIN users u ON u.id=i.creator_id WHERE oi.outfit_id=?').all(o.id);
  const comments = db.prepare('SELECT c.*, u.username, u.display_name, u.avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.outfit_id=? ORDER BY c.created_at DESC').all(o.id);
  j(res, { outfit: outfitRow(o, me), items, comments });
});
route('POST', '/api/outfits', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { caption, pieces, wallpaper } = await body(req);
  const oid = id();
  db.prepare('INSERT INTO outfits(id,creator_id,caption,image,wallpaper) VALUES(?,?,?,?,?)')
    .run(oid, me.id, caption || '', `/api/outfitimg/${oid}`, wallpaper || '#ffffff');
  const ins = db.prepare('INSERT INTO outfit_items VALUES(?,?,?,?,?,?,?)');
  (pieces || []).forEach((p, z) => {
    let pid = p.item_id;
    if (!pid && (p.image || '').startsWith('data:image/svg')) {
      pid = id();
      db.prepare('INSERT INTO items(id,creator_id,brand,name,category,color,image,price,source) VALUES(?,?,?,?,?,?,?,?,?)')
        .run(pid, me.id, 'Sticker', 'Sticker', 'accessories', '', p.image, '', 'sticker');
    }
    if (pid) ins.run(oid, pid, p.x || 0, p.y || 0, p.scale || 1, p.rot || 0, z);
  });
  j(res, { outfit: outfitRow(db.prepare('SELECT * FROM outfits WHERE id=?').get(oid), me) }, 201);
});
route('POST', '/api/outfits/([A-Za-z0-9_-]+)/like', (req, res, m) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const has = db.prepare('SELECT 1 x FROM likes WHERE user_id=? AND outfit_id=?').get(me.id, m[1]);
  if (has) db.prepare('DELETE FROM likes WHERE user_id=? AND outfit_id=?').run(me.id, m[1]);
  else db.prepare("INSERT INTO likes VALUES(?,?,datetime('now'))").run(me.id, m[1]);
  j(res, { liked: !has });
});
route('POST', '/api/outfits/([A-Za-z0-9_-]+)/fire', (req, res, m) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const has = db.prepare('SELECT 1 x FROM fires WHERE user_id=? AND outfit_id=?').get(me.id, m[1]);
  if (has) db.prepare('DELETE FROM fires WHERE user_id=? AND outfit_id=?').run(me.id, m[1]);
  else db.prepare("INSERT INTO fires VALUES(?,?,datetime('now'))").run(me.id, m[1]);
  j(res, { fired: !has });
});
route('POST', '/api/outfits/([A-Za-z0-9_-]+)/comments', async (req, res, m) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { text } = await body(req);
  if (!text) return err(res, 'Empty comment');
  const cid = id();
  db.prepare("INSERT INTO comments VALUES(?,?,?,?,datetime('now'))").run(cid, me.id, m[1], text);
  j(res, { comment: db.prepare('SELECT c.*, u.username, u.display_name, u.avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?').get(cid) }, 201);
});
route('GET', '/api/items', (req, res, m, url) => {
  const cat = url.searchParams.get('category'), qtext = url.searchParams.get('q'), color = url.searchParams.get('color');
  let sql = 'SELECT i.*, u.username creator_username, u.display_name creator_name FROM items i LEFT JOIN users u ON u.id=i.creator_id WHERE i.source != \'sticker\'';
  const args = [];
  if (cat) { sql += ' AND i.category=?'; args.push(cat); }
  if (color) { sql += ' AND i.color=?'; args.push(color); }
  if (qtext) { sql += ' AND (i.brand LIKE ? OR i.name LIKE ?)'; args.push(`%${qtext}%`, `%${qtext}%`); }
  j(res, { items: db.prepare(sql + ' ORDER BY i.created_at DESC').all(...args) });
});
route('GET', '/api/items/([A-Za-z0-9_-]+)', (req, res, m) => {
  const it = db.prepare('SELECT i.*, u.username creator_username, u.display_name creator_name FROM items i LEFT JOIN users u ON u.id=i.creator_id WHERE i.id=?').get(m[1]);
  if (!it) return err(res, 'Not found', 404);
  const more = db.prepare('SELECT id, image FROM items WHERE creator_id=? AND id!=? LIMIT 3').all(it.creator_id, it.id);
  const creations = db.prepare('SELECT DISTINCT o.id, o.image, o.caption FROM outfits o JOIN outfit_items oi ON oi.outfit_id=o.id WHERE oi.item_id=? LIMIT 6').all(it.id);
  j(res, { item: it, more, creations });
});
route('POST', '/api/items', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { brand, name, category, color, price, image } = await body(req);
  if (!name) return err(res, 'name required');
  const iid = id();
  const img = (image || '').startsWith('data:image/') && image.length < 3_500_000 ? image : `/api/itemimg/${iid}`;
  db.prepare('INSERT INTO items(id,creator_id,brand,name,category,color,image,price,source) VALUES(?,?,?,?,?,?,?,?,?)')
    .run(iid, me.id, brand || 'My upload', name, category || 'tops', color || 'white', img, price || '', 'uploaded');
  j(res, { item: db.prepare('SELECT * FROM items WHERE id=?').get(iid) }, 201);
});
route('GET', '/api/users/([A-Za-z0-9_.~-]+)', (req, res, m) => {
  const me = auth(req);
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(m[1]);
  if (!u) return err(res, 'Not found', 404);
  const outfits = db.prepare('SELECT * FROM outfits WHERE creator_id=? ORDER BY created_at DESC').all(u.id);
  const items = db.prepare('SELECT * FROM items WHERE creator_id=? ORDER BY created_at DESC').all(u.id);
  const challenges = db.prepare('SELECT * FROM challenges WHERE creator_id=?').all(u.id);
  j(res, { user: pub(u), outfits: outfits.map(o => outfitRow(o, me)), items, challenges,
    followers: db.prepare('SELECT COUNT(*) c FROM follows WHERE followee_id=?').get(u.id).c,
    following: db.prepare('SELECT COUNT(*) c FROM follows WHERE follower_id=?').get(u.id).c,
    is_following: me ? !!db.prepare('SELECT 1 x FROM follows WHERE follower_id=? AND followee_id=?').get(me.id, u.id) : false });
});
route('POST', '/api/users/([A-Za-z0-9_.~-]+)/follow', (req, res, m) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(m[1]);
  if (!u) return err(res, 'Not found', 404);
  const has = db.prepare('SELECT 1 x FROM follows WHERE follower_id=? AND followee_id=?').get(me.id, u.id);
  if (has) db.prepare('DELETE FROM follows WHERE follower_id=? AND followee_id=?').run(me.id, u.id);
  else db.prepare("INSERT INTO follows VALUES(?,?,datetime('now'))").run(me.id, u.id);
  j(res, { following: !has });
});
route('GET', '/api/challenges', (req, res) => {
  const rows = db.prepare('SELECT c.*, u.username, u.display_name, u.avatar, u.verified, (SELECT COUNT(*) FROM challenge_entries e WHERE e.challenge_id=c.id) participants FROM challenges c JOIN users u ON u.id=c.creator_id ORDER BY c.created_at DESC').all();
  j(res, { challenges: rows });
});
route('GET', '/api/challenges/([A-Za-z0-9_-]+)', (req, res, m) => {
  const me = auth(req);
  const c = db.prepare('SELECT c.*, u.username, u.display_name, u.avatar, u.verified FROM challenges c JOIN users u ON u.id=c.creator_id WHERE c.id=?').get(m[1]);
  if (!c) return err(res, 'Not found', 404);
  const entries = db.prepare('SELECT e.*, o.image, o.caption, u.username, u.display_name FROM challenge_entries e JOIN outfits o ON o.id=e.outfit_id JOIN users u ON u.id=e.user_id WHERE e.challenge_id=? ORDER BY e.votes DESC').all(c.id)
    .map(e => ({ ...e, voted: me ? !!db.prepare('SELECT 1 x FROM challenge_votes WHERE challenge_id=? AND outfit_id=? AND user_id=?').get(c.id, e.outfit_id, me.id) : false }));
  const piece = c.item_id ? db.prepare('SELECT id, brand, name, image FROM items WHERE id=?').get(c.item_id) : null;
  j(res, { challenge: c, entries, piece });
});
route('POST', '/api/challenges', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { title, description, rules, days, kind, item_id } = await body(req);
  if (!title) return err(res, 'title required');
  const cid = id();
  db.prepare('INSERT INTO challenges(id,creator_id,title,description,rules,ends_at,kind,item_id) VALUES(?,?,?,?,?,?,?,?)')
    .run(cid, me.id, title, description || '', rules || '', new Date(Date.now() + (days || 7) * 864e5).toISOString().slice(0, 19).replace('T', ' '),
      kind === 'one_piece' ? 'one_piece' : 'open', kind === 'one_piece' ? (item_id || null) : null);
  j(res, { challenge: db.prepare('SELECT * FROM challenges WHERE id=?').get(cid) }, 201);
});
route('GET', '/api/collections', (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const cols = db.prepare('SELECT c.*, (SELECT COUNT(*) FROM collection_entries e WHERE e.collection_id=c.id) count FROM collections c WHERE c.user_id=?').all(me.id);
  j(res, { collections: cols });
});
route('POST', '/api/collections', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { name, color } = await body(req);
  if (!name) return err(res, 'name required');
  const cid = id();
  db.prepare('INSERT INTO collections(id,user_id,name,color) VALUES(?,?,?,?)').run(cid, me.id, name, color || '#ff6b35');
  j(res, { collection: db.prepare('SELECT * FROM collections WHERE id=?').get(cid) }, 201);
});
route('POST', '/api/collections/([A-Za-z0-9_-]+)/add', async (req, res, m) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { ref_id } = await body(req);
  db.prepare("INSERT OR IGNORE INTO collection_entries VALUES(?,?,datetime('now'))").run(m[1], ref_id);
  j(res, { ok: true });
});
route('GET', '/api/chats', (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const rows = db.prepare(`SELECT c.*, CASE WHEN user_a=? THEN user_b ELSE user_a END other_id FROM chats c WHERE user_a=? OR user_b=?`).all(me.id, me.id, me.id);
  j(res, { chats: rows.map(r => ({ ...r, other: pub(q.userById.get(r.other_id)),
    last: db.prepare('SELECT text, created_at FROM messages WHERE chat_id=? ORDER BY created_at DESC LIMIT 1').get(r.id) })) });
});
route('GET', '/api/chats/([A-Za-z0-9_-]+)', (req, res, m) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  j(res, { messages: db.prepare('SELECT m.*, u.username, u.display_name, u.avatar FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.chat_id=? ORDER BY m.created_at').all(m[1]) });
});
route('POST', '/api/chats/([A-Za-z0-9_-]+)/messages', async (req, res, m) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { text } = await body(req);
  const mid = id();
  db.prepare("INSERT INTO messages VALUES(?,?,?,?,NULL,datetime('now'))").run(mid, m[1], me.id, text || '');
  j(res, { ok: true }, 201);
});
route('POST', '/api/chats/open', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { username } = await body(req);
  const other = db.prepare('SELECT * FROM users WHERE username=?').get(username || '');
  if (!other) return err(res, 'Not found', 404);
  let chat = db.prepare('SELECT * FROM chats WHERE (user_a=? AND user_b=?) OR (user_a=? AND user_b=?)').get(me.id, other.id, other.id, me.id);
  if (!chat) { const cid = id(); db.prepare("INSERT INTO chats VALUES(?,?,?,datetime('now'))").run(cid, me.id, other.id); chat = { id: cid }; }
  j(res, { chat });
});
route('GET', '/api/spotlight', (req, res) => {
  j(res, { leaders: db.prepare('SELECT username, display_name, avatar, verified, points FROM users ORDER BY points DESC LIMIT 20').all() });
});
route('GET', '/api/search', (req, res, m, url) => {
  const t = `%${url.searchParams.get('q') || ''}%`;
  j(res, {
    users: db.prepare('SELECT id, username, display_name, avatar, verified FROM users WHERE username LIKE ? OR display_name LIKE ? LIMIT 10').all(t, t),
    outfits: db.prepare('SELECT id, caption, image FROM outfits WHERE caption LIKE ? LIMIT 10').all(t),
    items: db.prepare('SELECT id, brand, name, image FROM items WHERE brand LIKE ? OR name LIKE ? LIMIT 10').all(t, t),
  });
});
route('GET', '/api/avatar/(.+)', (req, res, m) => send(res, 200, avatarSVG(m[1]), 'image/svg+xml'));
route('GET', '/api/itemimg/([A-Za-z0-9_-]+)', (req, res, m) => {
  const clean = req.url.includes('clean=1');
  const it = db.prepare('SELECT * FROM items WHERE id=?').get(m[1]);
  const obj = it || { category: 'tops', color: 'gray', brand: '?' };
  let svg = itemSVG({ ...obj, brand: clean ? '' : obj.brand });
  if (clean) svg = svg.replace(/<rect[^/]*\/>/, '');
  send(res, it ? 200 : 404, svg, 'image/svg+xml');
});
route('GET', '/api/outfitimg/([A-Za-z0-9_-]+)', (req, res, m) => {
  const o = db.prepare('SELECT wallpaper FROM outfits WHERE id=?').get(m[1]);
  send(res, 200, outfitSVG(m[1], o && o.wallpaper), 'image/svg+xml');
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  for (const r of routes) {
    if (r.method !== req.method) continue;
    const m = r.re.exec(url.pathname);
    if (m) return r.fn(req, res, m, url);
  }
  // static
  let p = path.normalize(decodeURIComponent(url.pathname));
  if (p === '/' || p === '\\') p = '/index.html';
  const f = path.join(PUB, p);
  if (!f.startsWith(PUB)) return err(res, 'Forbidden', 403);
  fs.readFile(f, (e, data) => {
    if (e) { // SPA fallback
      return fs.readFile(path.join(PUB, 'index.html'), (e2, idx) => e2 ? err(res, 'Not found', 404) : send(res, 200, idx, 'text/html'));
    }
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
    send(res, 200, data, types[path.extname(f)] || 'application/octet-stream');
  });
});
server.listen(PORT, () => console.log(`listening on :${PORT}`));

// challenge cover images (original generated art, no Combyne assets)
route('GET', '/api/challengeimg/([A-Za-z0-9_-]+)', (req, res, m) => {
  const c = db.prepare('SELECT * FROM challenges WHERE id=?').get(m[1]);
  const kind = (c && c.cover) || 'generic';
  let art;
  if (kind === 'sunset') art = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a5a"/><stop offset=".6" stop-color="#ff6b8a"/><stop offset="1" stop-color="#c44b76"/></linearGradient></defs><rect width="400" height="160" fill="url(#g)"/><circle cx="290" cy="105" r="34" fill="#ffd9a0"/><g fill="#5c2a4d"><rect x="20" y="60" width="26" height="100"/><rect x="55" y="40" width="34" height="120"/><rect x="98" y="70" width="24" height="90"/><rect x="130" y="30" width="40" height="130"/><path d="M340 160 q4 -70 -8 -95 M340 160 q-20 -50 -40 -70 M340 160 q25 -45 45 -60" stroke="#3d1f33" stroke-width="7" fill="none"/></g>`;
  else if (kind === 'y2k') art = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a1a5e"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><rect width="400" height="160" fill="url(#g)"/><g fill="#c4b5fd"><path d="M60 30 l4 12 12 4 -12 4 -4 12 -4 -12 -12 -4 12 -4z"/><path d="M330 90 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3z"/><path d="M200 20 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3z"/></g><rect x="150" y="45" width="100" height="70" rx="10" fill="#c0c8d8" stroke="#7c8698" stroke-width="3"/><rect x="163" y="58" width="74" height="30" rx="4" fill="#8fe3c0"/><circle cx="200" cy="102" r="6" fill="#7c8698"/>`;
  else art = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb56b"/><stop offset="1" stop-color="#ff6b8a"/></linearGradient></defs><rect width="400" height="160" fill="url(#g)"/><text x="200" y="100" font-size="64" font-weight="800" font-family="sans-serif" fill="rgba(255,255,255,.85)" text-anchor="middle">${(c ? c.title[0] : 'C').toUpperCase()}</text>`;
  send(res, 200, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 160">${art}</svg>`, 'image/svg+xml');
});

// ================= الأشيك additions: stories, AI, sponsored ads =================
const ai = require('./ai');

function aiErr(res, e) {
  if (e.code === 'no_key') return err(res, 'AI is not configured on this server yet', 503);
  if (e.code === 'quota') return err(res, 'AI image quota: this feature needs billing enabled on the AI key (Google AI Studio). Try again later or enable billing.', 402);
  return err(res, e.message || 'AI error', 500);
}

// ---------- AI ----------
route('GET', '/api/ai/status', (req, res) => j(res, { enabled: ai.hasKey }));
route('POST', '/api/ai/tag', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { image } = await body(req);
  if (!image) return err(res, 'image required');
  try { j(res, { tag: await ai.tagItem(image) }); } catch (e) { aiErr(res, e); }
});
route('POST', '/api/ai/suggest', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { occasion } = await body(req);
  const items = db.prepare("SELECT id,name,brand,category,color FROM items WHERE creator_id=? AND source!='sticker'").all(me.id);
  if (!items.length) return err(res, 'Add some wardrobe items first');
  try { j(res, await ai.suggestOutfit(occasion || 'a stylish day out', items)); } catch (e) { aiErr(res, e); }
});
route('POST', '/api/ai/genimage', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { prompt } = await body(req);
  if (!prompt) return err(res, 'prompt required');
  try { j(res, { image: await ai.genImage(prompt) }); } catch (e) { aiErr(res, e); }
});
route('POST', '/api/ai/cleanbg', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { image } = await body(req);
  if (!image) return err(res, 'image required');
  try { j(res, { image: await ai.cleanImage(image) }); } catch (e) { aiErr(res, e); }
});

// ---------- Stories (24h) ----------
route('GET', '/api/stories', (req, res) => {
  const me = auth(req);
  const rows = db.prepare(`SELECT s.*, u.username, u.display_name, u.avatar FROM stories s JOIN users u ON u.id=s.user_id
    WHERE s.expires_at > datetime('now') ORDER BY s.created_at DESC`).all();
  const byUser = {};
  for (const s of rows) {
    if (!byUser[s.user_id]) byUser[s.user_id] = { user: { id: s.user_id, username: s.username, display_name: s.display_name, avatar: s.avatar }, stories: [] };
    byUser[s.user_id].stories.push({ id: s.id, outfit_id: s.outfit_id, text: s.text, bg: s.bg, created_at: s.created_at,
      views: db.prepare('SELECT COUNT(*) c FROM story_views WHERE story_id=?').get(s.id).c,
      viewed: me ? !!db.prepare('SELECT 1 x FROM story_views WHERE user_id=? AND story_id=?').get(me.id, s.id) : false });
  }
  j(res, { groups: Object.values(byUser) });
});
route('POST', '/api/stories', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { outfit_id, text, bg } = await body(req);
  if (!outfit_id && !text) return err(res, 'outfit or text required');
  if (outfit_id && !db.prepare('SELECT 1 x FROM outfits WHERE id=? AND creator_id=?').get(outfit_id, me.id))
    return err(res, 'Only your own outfits can go to your story', 403);
  const sid = id();
  db.prepare(`INSERT INTO stories(id,user_id,outfit_id,text,bg,expires_at) VALUES(?,?,?,?,?,datetime('now','+24 hours'))`)
    .run(sid, me.id, outfit_id || null, (text || '').slice(0, 200), bg || '');
  j(res, { ok: true, id: sid }, 201);
});
route('POST', '/api/stories/([A-Za-z0-9_-]+)/view', (req, res, m) => {
  const me = auth(req); if (!me) return j(res, { ok: true });
  db.prepare('INSERT OR IGNORE INTO story_views VALUES(?,?,datetime(\'now\'))').run(me.id, m[1]);
  j(res, { ok: true });
});
route('DELETE', '/api/stories/([A-Za-z0-9_-]+)', (req, res, m) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  db.prepare('DELETE FROM stories WHERE id=? AND user_id=?').run(m[1], me.id);
  j(res, { ok: true });
});

// ---------- Sponsored ads ----------
const IMPRESSION_COST = 0.10, CLICK_COST = 1.0; // EGP
const wallet = (uid) => {
  let w = db.prepare('SELECT * FROM ad_wallet WHERE user_id=?').get(uid);
  if (!w) { db.prepare('INSERT INTO ad_wallet VALUES(?,0)').run(uid); w = { balance: 0 }; }
  return w;
};
function campaignJson(c) {
  let card = null;
  if (c.kind === 'outfit') {
    const o = db.prepare('SELECT * FROM outfits WHERE id=?').get(c.ref_id);
    if (o) card = { image: o.image, caption: o.caption };
  } else {
    const it = db.prepare('SELECT * FROM items WHERE id=?').get(c.ref_id);
    if (it) card = { image: it.image, caption: `${it.brand} - ${it.name}` };
  }
  const owner = db.prepare('SELECT username, display_name, avatar FROM users WHERE id=?').get(c.user_id);
  return { ...c, card, owner };
}
route('GET', '/api/ads/wallet', (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  j(res, { balance: wallet(me.id).balance });
});
route('GET', '/api/ads/mine', (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const rows = db.prepare('SELECT * FROM ads_campaigns WHERE user_id=? ORDER BY created_at DESC').all(me.id);
  j(res, { campaigns: rows.map(campaignJson), balance: wallet(me.id).balance });
});
route('POST', '/api/ads', async (req, res) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { kind, ref_id, budget, days } = await body(req);
  if (!['outfit', 'item'].includes(kind)) return err(res, 'kind must be outfit or item');
  const table = kind === 'outfit' ? 'outfits' : 'items';
  const thing = db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(ref_id || '');
  if (!thing) return err(res, 'Not found', 404);
  if (thing.creator_id !== me.id) return err(res, 'You can only promote your own content', 403);
  const b = Math.max(50, Math.min(100000, Number(budget) || 0));
  const d = Math.max(1, Math.min(30, Number(days) || 7));
  const w = wallet(me.id);
  if (w.balance < b) return err(res, `Not enough ad balance (you have ${w.balance.toFixed(2)} EGP, need ${b} EGP). Ask the admin to top up.`, 402);
  db.prepare('UPDATE ad_wallet SET balance = balance - ? WHERE user_id=?').run(b, me.id);
  const cid = id();
  db.prepare(`INSERT INTO ads_campaigns(id,user_id,kind,ref_id,name,budget,days,status,ends_at)
    VALUES(?,?,?,?,?,?,?,'pending',datetime('now', '+' || ? || ' days'))`)
    .run(cid, me.id, kind, ref_id, (thing.caption || thing.name || '').slice(0, 60), b, d, d);
  j(res, { campaign: campaignJson(db.prepare('SELECT * FROM ads_campaigns WHERE id=?').get(cid)) }, 201);
});
route('GET', '/api/ads/serve', (req, res, m, url) => {
  db.prepare(`UPDATE ads_campaigns SET status='finished' WHERE status='active' AND (ends_at <= datetime('now') OR spent >= budget)`).run();
  const count = Math.min(6, Number(url.searchParams.get('count')) || 2);
  const rows = db.prepare(`SELECT * FROM ads_campaigns WHERE status='active' ORDER BY RANDOM() LIMIT ?`).all(count);
  j(res, { ads: rows.map(campaignJson) });
});
route('POST', '/api/ads/impressions', async (req, res) => {
  const { ids } = await body(req);
  for (const cid of (ids || []).slice(0, 20)) {
    db.prepare('INSERT INTO ad_events VALUES(?,?,?,datetime(\'now\'))').run(id(), cid, 'impression');
    db.prepare(`UPDATE ads_campaigns SET impressions=impressions+1, spent=spent+? WHERE id=? AND status='active'`).run(IMPRESSION_COST, cid);
  }
  db.prepare(`UPDATE ads_campaigns SET status='finished' WHERE status='active' AND spent >= budget`).run();
  j(res, { ok: true });
});
route('POST', '/api/ads/click', async (req, res) => {
  const { id: cid } = await body(req);
  if (cid) {
    db.prepare('INSERT INTO ad_events VALUES(?,?,?,datetime(\'now\'))').run(id(), cid, 'click');
    db.prepare(`UPDATE ads_campaigns SET clicks=clicks+1, spent=spent+? WHERE id=? AND status='active'`).run(CLICK_COST, cid);
  }
  j(res, { ok: true });
});

// ---------- Ads admin ----------
function requireAdmin(req, res) {
  const me = auth(req);
  if (!me) { err(res, 'Login required', 401); return null; }
  if (!isAdmin(me)) { err(res, 'Admin only', 403); return null; }
  return me;
}
route('GET', '/api/admin/ads', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const rows = db.prepare('SELECT * FROM ads_campaigns ORDER BY CASE status WHEN \'pending\' THEN 0 WHEN \'active\' THEN 1 ELSE 2 END, created_at DESC').all();
  j(res, { campaigns: rows.map(campaignJson) });
});
route('POST', '/api/admin/ads/([A-Za-z0-9_-]+)/(approve|reject|pause|resume)', (req, res, m) => {
  if (!requireAdmin(req, res)) return;
  const c = db.prepare('SELECT * FROM ads_campaigns WHERE id=?').get(m[1]);
  if (!c) return err(res, 'Not found', 404);
  const action = m[2];
  if (action === 'approve') db.prepare(`UPDATE ads_campaigns SET status='active' WHERE id=?`).run(c.id);
  if (action === 'pause') db.prepare(`UPDATE ads_campaigns SET status='paused' WHERE id=?`).run(c.id);
  if (action === 'resume') db.prepare(`UPDATE ads_campaigns SET status='active' WHERE id=?`).run(c.id);
  if (action === 'reject') {
    db.prepare(`UPDATE ads_campaigns SET status='rejected' WHERE id=?`).run(c.id);
    db.prepare('UPDATE ad_wallet SET balance = balance + ? WHERE user_id=?').run(c.budget - c.spent, c.user_id); // refund unused
  }
  j(res, { campaign: campaignJson(db.prepare('SELECT * FROM ads_campaigns WHERE id=?').get(c.id)) });
});
route('POST', '/api/admin/wallet', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const { username, amount } = await body(req);
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(username || '');
  if (!u) return err(res, 'No such user', 404);
  const a = Number(amount) || 0;
  if (a <= 0 || a > 1000000) return err(res, 'Bad amount');
  wallet(u.id);
  db.prepare('UPDATE ad_wallet SET balance = balance + ? WHERE user_id=?').run(a, u.id);
  j(res, { balance: wallet(u.id).balance });
});

// ---------- لوك (Look): vertical outfit-clip feed ----------
route('GET', '/api/look', (req, res) => {
  const me = auth(req);
  const outfits = db.prepare('SELECT * FROM outfits ORDER BY created_at DESC LIMIT 30').all();
  const clip = (o) => {
    const pieces = db.prepare(`SELECT oi.item_id, oi.x, oi.y, oi.scale, oi.rot, i.brand, i.name, i.category, i.color, i.price
      FROM outfit_items oi JOIN items i ON i.id=oi.item_id WHERE oi.outfit_id=? ORDER BY oi.z`).all(o.id);
    return { ...outfitRow(o, me), pieces };
  };
  j(res, { clips: outfits.map(clip) });
});

// ---------- Challenge entries + votes (incl. "1 piece 3 styles") ----------
route('POST', '/api/challenges/([A-Za-z0-9_-]+)/enter', async (req, res, m) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const c = db.prepare('SELECT * FROM challenges WHERE id=?').get(m[1]);
  if (!c) return err(res, 'Not found', 404);
  const { outfit_id } = await body(req);
  const o = db.prepare('SELECT * FROM outfits WHERE id=? AND creator_id=?').get(outfit_id || '', me.id);
  if (!o) return err(res, 'You can only enter your own outfits', 403);
  if (c.kind === 'one_piece' && c.item_id) {
    const has = db.prepare('SELECT 1 x FROM outfit_items WHERE outfit_id=? AND item_id=?').get(o.id, c.item_id);
    if (!has) return err(res, 'This challenge is "1 piece 3 styles": your outfit must include the challenge piece');
  }
  db.prepare('INSERT OR IGNORE INTO challenge_entries(challenge_id,outfit_id,user_id) VALUES(?,?,?)').run(c.id, o.id, me.id);
  j(res, { ok: true }, 201);
});
route('POST', '/api/challenges/([A-Za-z0-9_-]+)/vote', async (req, res, m) => {
  const me = auth(req); if (!me) return err(res, 'Login required', 401);
  const { outfit_id } = await body(req);
  const entry = db.prepare('SELECT * FROM challenge_entries WHERE challenge_id=? AND outfit_id=?').get(m[1], outfit_id || '');
  if (!entry) return err(res, 'Not an entry', 404);
  const has = db.prepare('SELECT 1 x FROM challenge_votes WHERE challenge_id=? AND outfit_id=? AND user_id=?').get(m[1], outfit_id, me.id);
  if (has) {
    db.prepare('DELETE FROM challenge_votes WHERE challenge_id=? AND outfit_id=? AND user_id=?').run(m[1], outfit_id, me.id);
    db.prepare('UPDATE challenge_entries SET votes = MAX(votes-1, 0) WHERE challenge_id=? AND outfit_id=?').run(m[1], outfit_id);
  } else {
    db.prepare('INSERT INTO challenge_votes VALUES(?,?,?,datetime(\'now\'))').run(m[1], outfit_id, me.id);
    db.prepare('UPDATE challenge_entries SET votes = votes+1 WHERE challenge_id=? AND outfit_id=?').run(m[1], outfit_id);
  }
  j(res, { voted: !has });
});
