// db.js - SQLite schema + seed for the Combyne-style app
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const crypto = require('crypto');

const db = new DatabaseSync(path.join(__dirname, 'data.sqlite'));

db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(
  id TEXT PRIMARY KEY, username TEXT UNIQUE, display_name TEXT, email TEXT UNIQUE,
  password_hash TEXT, bio TEXT DEFAULT '', avatar TEXT DEFAULT '', banner TEXT DEFAULT '',
  verified INTEGER DEFAULT 0, points INTEGER DEFAULT 0, streak INTEGER DEFAULT 0,
  premium INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS items(
  id TEXT PRIMARY KEY, creator_id TEXT, brand TEXT, name TEXT, category TEXT,
  color TEXT, image TEXT, price TEXT, shop_url TEXT, source TEXT DEFAULT 'catalog',
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS outfits(
  id TEXT PRIMARY KEY, creator_id TEXT, caption TEXT DEFAULT '',
  canvas TEXT, image TEXT, wallpaper TEXT DEFAULT '#ffffff',
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS outfit_items(outfit_id TEXT, item_id TEXT, x REAL, y REAL, scale REAL, rot REAL, z INTEGER,
  PRIMARY KEY(outfit_id, item_id));
CREATE TABLE IF NOT EXISTS likes(user_id TEXT, outfit_id TEXT, created_at TEXT DEFAULT (datetime('now')), PRIMARY KEY(user_id, outfit_id));
CREATE TABLE IF NOT EXISTS fires(user_id TEXT, outfit_id TEXT, created_at TEXT DEFAULT (datetime('now')), PRIMARY KEY(user_id, outfit_id));
CREATE TABLE IF NOT EXISTS comments(id TEXT PRIMARY KEY, user_id TEXT, outfit_id TEXT, text TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS follows(follower_id TEXT, followee_id TEXT, created_at TEXT DEFAULT (datetime('now')), PRIMARY KEY(follower_id, followee_id));
CREATE TABLE IF NOT EXISTS collections(id TEXT PRIMARY KEY, user_id TEXT, name TEXT, color TEXT, kind TEXT DEFAULT 'item', created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS collection_entries(collection_id TEXT, ref_id TEXT, created_at TEXT DEFAULT (datetime('now')), PRIMARY KEY(collection_id, ref_id));
CREATE TABLE IF NOT EXISTS challenges(
  id TEXT PRIMARY KEY, creator_id TEXT, title TEXT, description TEXT, rules TEXT DEFAULT '',
  topic TEXT DEFAULT '', status TEXT DEFAULT 'Open', ends_at TEXT, cover TEXT,
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS challenge_entries(challenge_id TEXT, outfit_id TEXT, user_id TEXT, votes INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')), PRIMARY KEY(challenge_id, outfit_id));
CREATE TABLE IF NOT EXISTS chats(id TEXT PRIMARY KEY, user_a TEXT, user_b TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY, chat_id TEXT, sender_id TEXT, text TEXT, outfit_id TEXT,
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY, user_id TEXT, kind TEXT, actor_id TEXT, ref_id TEXT,
  text TEXT, read INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS stories(
  id TEXT PRIMARY KEY, user_id TEXT, outfit_id TEXT, text TEXT DEFAULT '', bg TEXT DEFAULT '',
  expires_at TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS story_views(user_id TEXT, story_id TEXT, created_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY(user_id, story_id));
CREATE TABLE IF NOT EXISTS ads_campaigns(
  id TEXT PRIMARY KEY, user_id TEXT, kind TEXT, ref_id TEXT, name TEXT DEFAULT '',
  budget REAL DEFAULT 0, days INTEGER DEFAULT 7, status TEXT DEFAULT 'pending',
  spent REAL DEFAULT 0, impressions INTEGER DEFAULT 0, clicks INTEGER DEFAULT 0,
  ends_at TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS ad_wallet(user_id TEXT PRIMARY KEY, balance REAL DEFAULT 0);
CREATE TABLE IF NOT EXISTS ad_events(id TEXT PRIMARY KEY, campaign_id TEXT, kind TEXT,
  created_at TEXT DEFAULT (datetime('now')));
`);

// lightweight migrations for DBs created before these columns existed
try { db.exec('ALTER TABLE users ADD COLUMN is_admin INTEGER DEFAULT 0'); } catch {}

const id = () => crypto.randomBytes(6).toString('base64url');
const hash = (p) => crypto.createHash('sha256').update(p).digest('hex');

function seed() {
  if (db.prepare('SELECT COUNT(*) c FROM users').get().c > 0) return;
  const users = [
    ['nina_kim', 'Nina Kim', 1, 240, 12], ['seora', 'seora', 1, 890, 30],
    ['lea_moreau', 'Lea Moreau', 1, 125, 5], ['style_mariam', 'Mariam ✨', 0, 76, 3],
    ['omar_fits', 'Omar Fits', 0, 54, 2], ['daily_looks', 'Daily Looks', 0, 31, 1],
  ];
  const insU = db.prepare('INSERT INTO users(id,username,display_name,email,password_hash,bio,verified,points,streak,avatar,banner) VALUES(?,?,?,?,?,?,?,?,?,?,?)');
  const uids = {};
  for (const [u, d, v, p, s] of users) {
    const uid = id(); uids[u] = uid;
    insU.run(uid, u, d, `${u}@example.com`, hash('demo1234'),
      'Fashion lover 👗 creating daily looks', v, p, s, `/api/avatar/${u}`, ['#f4a259','#bc4b51','#5b8e7d','#8e7cc3','#c3a47c','#7c9ec3'][users.findIndex(x=>x[0]===u)]);
  }
  const brands = [['Brandy Melville','Ribbed tank top','tops','white'],['Motel Rocks','Off-shoulder top','tops','black'],
    ['Princess Polly','Mini shoulder bag','bags','brown'],['Zara','Wide-leg jeans','jeans','blue'],
    ['Stradivarius','Faux leather jacket','jackets','brown'],['Meshki','Flared pants','pants','brown'],
    ['Adidas','Low sneakers','shoes','black'],['Prada','Oval sunglasses','accessories','black'],
    ['Weekday','Silver ring','accessories','silver'],['H&M','Wool coat','jackets','beige'],
    ['Bershka','Denim mini skirt','skirts','blue'],['Mango','Satin slip dress','dresses','pink'],
    ['Nike','Sport hoodie','tops','gray'],['Pull&Bear','Cargo pants','pants','green'],
    ['ASOS','Heeled boots','shoes','brown'],['Cos','Knit sweater','tops','cream']];
  const insI = db.prepare('INSERT INTO items(id,creator_id,brand,name,category,color,image,price,shop_url) VALUES(?,?,?,?,?,?,?,?,?)');
  const iids = [];
  brands.forEach(([b, n, c, col], i) => {
    const iid = id(); iids.push(iid);
    insI.run(iid, Object.values(uids)[i % 6], b, n, c, col, `/api/itemimg/${iid}`, `$${20 + i * 7}.99`, 'https://example.com/shop');
  });
  const insO = db.prepare("INSERT INTO outfits(id,creator_id,caption,image,wallpaper,created_at) VALUES(?,?,?,?,?,datetime('now', ?))");
  // [user, caption, wallpaper, topIdx, extraIdx|null, bottomIdx|null, shoesIdx, bagIdx, acc1Idx, acc2Idx]
  // pieces are placed in outfit anatomy: top high, bottoms mid, shoes low, bag + accessories right
  const defs = [
    ['nina_kim', 'Saving everything pink lately 🌸 #itgirlstyle #pinkaesthetic #fashioninspo #dailyinspiration', '#fde8ef', 11, 15, 10, 14, 2, 7, 8],
    ['seora', 'Sunset Streets look for the challenge 🌇 #sunset #challenge', '#fff3e0', 1, 4, 13, 6, 2, 7, 8],
    ['lea_moreau', 'coffee fuels creativity ☕ brown leather day #ootd #leather', '#f5efe6', 0, 4, 5, 14, 2, 7, 8],
    ['style_mariam', 'Cozy winter vibes 🎄✨ #cozy #winterlook #warm', '#e8f0fd', 15, 9, 3, 14, 2, 7, 8],
    ['omar_fits', 'Streetwear Friday 🖤 #street #blackfit', '#f2f2f2', 12, 1, 13, 6, 2, 7, 8],
    ['daily_looks', 'Soft girl morning ☁️ #softgirl #aesthetic', '#f3e8fd', 11, 0, 10, 6, 2, 7, 8],
    ['nina_kim', 'Denim on denim, always 🤠 #denim #y2k', '#e8f0fd', 1, 4, 3, 14, 2, 7, 8],
    ['seora', 'Y2K Rewind entry ✨ flip phone energy #y2k #2000s', '#fde8ef', 12, 11, 5, 14, 2, 7, 8],
    ['lea_moreau', 'Parisian fall 🍂 trench season #fall #parisian', '#faf7f2', 0, 9, 13, 14, 2, 7, 8],
    ['style_mariam', 'Date night fit 🌹 #datenight #satin', '#fde8ef', 11, null, null, 14, 2, 7, 8],
    ['omar_fits', 'Monochrome Monday ⬛⬜ #monochrome', '#f2f2f2', 1, 12, 13, 6, 2, 7, 8],
    ['daily_looks', 'Farmer market sunday 🧺 #cottagecore #sunday', '#eafbe7', 15, 11, 10, 6, 2, 7, 8],
  ];
  const POS = [
    [78, 28, 1.5],   // top / dress
    [192, 62, 1.2],  // extra layer
    [92, 205, 1.45], // bottoms
    [98, 350, 1.25], // shoes
    [252, 178, 1.05],// bag
    [258, 28, 0.95], // accessory 1
    [272, 102, 0.9], // accessory 2
  ];
  const oids = [];
  const insOI = db.prepare('INSERT INTO outfit_items VALUES(?,?,?,?,?,?,?)');
  defs.forEach(([u, cap, wall, ...idxs], i) => {
    const oid = id(); oids.push(oid);
    insO.run(oid, uids[u], cap, `/api/outfitimg/${oid}`, wall, `-${i * 4} hours`);
    let z = 0;
    idxs.forEach((ii, pi) => {
      if (ii === null || ii === undefined) return;
      const [x, y, sc] = POS[pi];
      const rot = ((i * 7 + pi * 11) % 13) - 6;
      insOI.run(oid, iids[ii % iids.length], x, y, sc, rot, z++);
    });
  });
  const insL = db.prepare("INSERT INTO likes VALUES(?,?,datetime('now', ?))");
  oids.forEach((o, i) => { Object.values(uids).forEach((u, j) => { if ((i + j) % 3 !== 0) insL.run(u, o, `-${j} hours`); }); });
  const insFi = db.prepare("INSERT INTO fires VALUES(?,?,datetime('now', ?))");
  oids.forEach((o, i) => { Object.values(uids).forEach((u, j) => { if ((i * 2 + j) % 4 === 0) insFi.run(u, o, `-${j + 2} hours`); }); });
  const insC = db.prepare("INSERT INTO comments VALUES(?,?,?,?,datetime('now', ?))");
  insC.run(id(), uids.seora, oids[0], 'Beautiful 🤩🤩', '-1 hours');
  insC.run(id(), uids.nina_kim, oids[0], '@seora TYYY!! 💕', '-2 hours');
  insC.run(id(), uids.lea_moreau, oids[1], 'Love this one!!', '-3 hours');
  insC.run(id(), uids.omar_fits, oids[0], 'The pink coat is everything', '-4 hours');
  insC.run(id(), uids.daily_looks, oids[0], 'saving this to my spring board 🌷', '-5 hours');
  insC.run(id(), uids.style_mariam, oids[1], 'Sunset challenge winner right here 🌇', '-2 hours');
  insC.run(id(), uids.nina_kim, oids[2], 'Leather weather!!', '-6 hours');
  insC.run(id(), uids.seora, oids[4], 'Black on black never misses 🖤', '-7 hours');
  insC.run(id(), uids.lea_moreau, oids[5], 'So soft, love the lilac bg', '-8 hours');
  insC.run(id(), uids.omar_fits, oids[6], 'denim x denim YES', '-9 hours');
  insC.run(id(), uids.daily_looks, oids[8], 'The trench!! Where is it from?', '-10 hours');
  insC.run(id(), uids.style_mariam, oids[9], 'Date night approved 🌹', '-11 hours');
  const insF = db.prepare("INSERT INTO follows VALUES(?,?,datetime('now'))");
  insF.run(uids.nina_kim, uids.seora); insF.run(uids.lea_moreau, uids.nina_kim);
  const insCh = db.prepare('INSERT INTO challenges(id,creator_id,title,description,rules,status,ends_at,cover) VALUES(?,?,?,?,?,?,?,?)');
  const ch1 = id(), ch2 = id();
  insCh.run(ch1, uids.nina_kim, 'Sunset Streets', 'Show us your best sunset-inspired street look 🌇', 'One look per creator. Most liked wins.', 'Open', datetime_in(3), 'sunset');
  insCh.run(ch2, uids.seora, 'Y2K Rewind', 'Bring back the 2000s: flip phones, low rise, metallic ✨', 'No more than 6 items.', 'Open', datetime_in(5), 'y2k');
  const insCE = db.prepare("INSERT INTO challenge_entries VALUES(?,?,?,?,datetime('now'))");
  insCE.run(ch1, oids[1], uids.seora, 42); insCE.run(ch1, oids[3], uids.style_mariam, 17);
  // default collections for demo users
  const insCol = db.prepare('INSERT INTO collections(id,user_id,name,color,kind) VALUES(?,?,?,?,?)');
  Object.values(uids).forEach(u => {
    insCol.run(id(), u, 'Everyday', '#ff4d6d', 'item');
    insCol.run(id(), u, 'Work', '#4361ee', 'item');
    insCol.run(id(), u, 'Festival', '#8338ec', 'item');
  });
}
function datetime_in(days) {
  const d = new Date(Date.now() + days * 864e5);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}
seed();
module.exports = { db, id, hash };

// لوك challenges + votes
try { db.exec("ALTER TABLE challenges ADD COLUMN kind TEXT DEFAULT 'open'"); } catch {}
try { db.exec("ALTER TABLE challenges ADD COLUMN item_id TEXT"); } catch {}
db.exec(`CREATE TABLE IF NOT EXISTS challenge_votes(challenge_id TEXT, outfit_id TEXT, user_id TEXT,
  created_at TEXT DEFAULT (datetime('now')), PRIMARY KEY(challenge_id, outfit_id, user_id));`);
