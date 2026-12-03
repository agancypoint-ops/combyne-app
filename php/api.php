<?php
// api.php - الأشيك backend (PHP port of the Node server). All /api/* routes.
require __DIR__ . '/config.php';

header('Cache-Control: no-store');

function db() {
  static $pdo = null;
  if ($pdo) return $pdo;
  $pdo = new PDO('mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4', DB_USER, DB_PASS, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
  ]);
  return $pdo;
}
function q($sql, $args = []) {
  $st = db()->prepare($sql);
  $st->execute($args);
  return $st;
}
function one($sql, $args = []) { $r = q($sql, $args)->fetch(); return $r === false ? null : $r; }
function all($sql, $args = []) { return q($sql, $args)->fetchAll(); }

function uid() { return rtrim(strtr(base64_encode(random_bytes(6)), '+/', '-_'), '='); }
function pwhash($p) { return hash('sha256', $p); }

function j($obj, $code = 200) {
  http_response_code($code);
  header('Content-Type: application/json');
  echo json_encode($obj, JSON_UNESCAPED_UNICODE);
  exit;
}
function err($msg, $code = 400) { j(['error' => $msg], $code); }
function body() {
  static $b = null;
  if ($b === null) { $b = json_decode(file_get_contents('php://input'), true) ?: []; }
  return $b;
}
function svg($s, $code = 200) {
  http_response_code($code);
  header('Content-Type: image/svg+xml');
  echo $s;
  exit;
}

function auth() {
  $t = $_COOKIE['session'] ?? '';
  if (!$t) return null;
  $s = one('SELECT * FROM sessions WHERE token=?', [$t]);
  return $s ? one('SELECT * FROM users WHERE id=?', [$s['user_id']]) : null;
}
function adminList() { return array_filter(array_map('trim', explode(',', ADMIN_USERS))); }
function isAdmin($u) { return $u && ((int)$u['is_admin'] || in_array($u['username'], adminList())); }
function pub($u) {
  if (!$u) return null;
  return ['id' => $u['id'], 'username' => $u['username'], 'display_name' => $u['display_name'],
    'bio' => $u['bio'], 'avatar' => $u['avatar'], 'banner' => $u['banner'],
    'verified' => (bool)$u['verified'], 'points' => (int)$u['points'], 'streak' => (int)$u['streak'],
    'premium' => (bool)$u['premium'], 'is_admin' => isAdmin($u)];
}
function setSession($token) {
  setcookie('session', $token, ['path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
}
function outfitRow($o, $me) {
  $c = one('SELECT * FROM users WHERE id=?', [$o['creator_id']]);
  $likes = (int)one('SELECT COUNT(*) c FROM likes WHERE outfit_id=?', [$o['id']])['c'];
  $fires = (int)one('SELECT COUNT(*) c FROM fires WHERE outfit_id=?', [$o['id']])['c'];
  $comments = (int)one('SELECT COUNT(*) c FROM comments WHERE outfit_id=?', [$o['id']])['c'];
  $o['creator'] = pub($c);
  $o['likes'] = $likes; $o['fires'] = $fires; $o['comments'] = $comments;
  $o['liked'] = $me ? (bool)one('SELECT 1 x FROM likes WHERE user_id=? AND outfit_id=?', [$me['id'], $o['id']]) : false;
  $o['fired'] = $me ? (bool)one('SELECT 1 x FROM fires WHERE user_id=? AND outfit_id=?', [$me['id'], $o['id']]) : false;
  return $o;
}

// --- SVG image generation ---
$COLORS = ['white'=>'#f5f5f0','black'=>'#2b2b2b','blue'=>'#7aa5d2','green'=>'#7d9b76','yellow'=>'#e8d44d',
  'orange'=>'#e8873a','red'=>'#d94f4f','pink'=>'#f2b8c6','purple'=>'#a88bc7','brown'=>'#8b5e3c','beige'=>'#e3d5c0',
  'gray'=>'#b0b0b0','silver'=>'#c9c9cf','cream'=>'#f1e8d8'];
function itemSVG($item) {
  global $COLORS;
  $c = $COLORS[$item['color'] ?? ''] ?? '#ccc';
  $st = 'stroke="#3a3a3a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
  $nm = strtolower($item['name'] ?? '');
  if (($item['category'] ?? '') === 'accessories') {
    if (preg_match('/ring/', $nm)) $inner = '<circle cx="50" cy="62" r="17" fill="none" stroke="'.$c.'" stroke-width="7"/><circle cx="50" cy="62" r="17" fill="none" '.$st.'/><path d="M44 38 L50 28 L56 38 L50 46 Z" fill="#cfe8ff" '.$st.'/>';
    elseif (preg_match('/glass|sunglass|shade/', $nm)) $inner = '<g '.$st.' fill="'.$c.'"><path d="M18 52 Q18 44 28 44 L42 44 Q48 44 48 52 Q48 64 36 64 Q24 64 24 56 L24 52 Z"/><path d="M82 52 Q82 44 72 44 L58 44 Q52 44 52 52 Q52 64 64 64 Q76 64 76 56 L76 52 Z"/><path d="M48 50 Q50 46 52 50" fill="none"/><path d="M18 48 L8 42 M82 48 L92 42" fill="none"/></g>';
    elseif (preg_match('/hat|cap|beanie/', $nm)) $inner = '<path d="M28 62 Q28 34 50 34 Q72 34 72 62 Z" fill="'.$c.'" '.$st.'/><path d="M20 64 Q50 56 80 64 L80 70 Q50 62 20 70 Z" fill="'.$c.'" '.$st.'/>';
    elseif (preg_match('/belt/', $nm)) $inner = '<path d="M15 50 L85 50 L85 62 L15 62 Z" fill="'.$c.'" '.$st.'/><rect x="44" y="47" width="12" height="18" rx="2" fill="none" '.$st.'/>';
    else $inner = '<path d="M28 35 Q50 75 72 35" fill="none" stroke="'.$c.'" stroke-width="5" stroke-linecap="round"/><path d="M28 35 Q50 75 72 35" fill="none" '.$st.'/><circle cx="50" cy="60" r="7" fill="'.$c.'" '.$st.'/>';
  } else {
    $shapes = [
      'tops' => '<path d="M38 26 L24 38 Q21 41 24 44 L32 52 Q34 54 36 51 L38 48 L38 88 Q38 91 41 91 L59 91 Q62 91 62 88 L62 48 L64 51 Q66 54 68 52 L76 44 Q79 41 76 38 L62 26 Q58 32 50 32 Q42 32 38 26 Z" fill="'.$c.'" '.$st.'/>',
      'jeans' => '<path d="M34 18 L66 18 L66 26 L68 88 Q68 91 65 91 L55 91 Q52 91 52 88 L50 46 L48 88 Q48 91 45 91 L35 91 Q32 91 32 88 L34 26 Z" fill="'.$c.'" '.$st.'/><path d="M34 26 L66 26" fill="none" '.$st.'/>',
      'pants' => '<path d="M34 18 L66 18 L70 88 Q70 91 67 91 L56 91 Q53 91 53 88 L50 48 L47 88 Q47 91 44 91 L33 91 Q30 91 30 88 Z" fill="'.$c.'" '.$st.'/>',
      'jackets' => '<path d="M36 24 L26 32 Q22 35 23 39 L28 88 Q28 91 31 91 L44 91 L44 44 L50 54 L56 44 L56 91 L69 91 Q72 91 72 88 L77 39 Q78 35 74 32 L64 24 Q58 32 50 32 Q42 32 36 24 Z" fill="'.$c.'" '.$st.'/><path d="M44 44 L50 54 L56 44" fill="none" '.$st.'/>',
      'skirts' => '<path d="M36 26 L64 26 L74 80 Q74 83 71 83 L29 83 Q26 83 26 80 Z" fill="'.$c.'" '.$st.'/><path d="M36 26 L64 26 L64 32 L36 32 Z" fill="'.$c.'" '.$st.'/>',
      'dresses' => '<path d="M40 18 L44 34 Q50 40 56 34 L60 18 Q66 20 64 26 L60 44 L68 84 Q69 88 65 88 L35 88 Q31 88 32 84 L40 44 L36 26 Q34 20 40 18 Z" fill="'.$c.'" '.$st.'/>',
      'shoes' => '<path d="M20 68 Q20 52 36 50 L54 48 Q68 48 74 56 L80 64 Q82 68 78 68 L22 68 Z" fill="'.$c.'" '.$st.'/><path d="M20 68 L80 68 L80 75 Q80 78 76 78 L24 78 Q20 78 20 75 Z" fill="#ffffff" '.$st.'/><path d="M36 56 L44 54 M40 61 L48 59" fill="none" '.$st.'/>',
      'bags' => '<path d="M36 46 Q36 30 50 30 Q64 30 64 46" fill="none" '.$st.'/><rect x="28" y="46" width="44" height="38" rx="8" fill="'.$c.'" '.$st.'/><path d="M28 58 L72 58" fill="none" '.$st.'/>',
    ];
    $inner = $shapes[$item['category'] ?? ''] ?? $shapes['tops'];
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110"><rect width="100" height="110" fill="#fafafa"/>'.$inner.'<text x="50" y="107" font-size="7" text-anchor="middle" fill="#888">'.htmlspecialchars($item['brand'] ?? '').'</text></svg>';
}
function outfitSVG($outfitId, $wallpaper) {
  $placed = all('SELECT oi.*, i.brand, i.category, i.color, i.image FROM outfit_items oi JOIN items i ON i.id=oi.item_id WHERE oi.outfit_id=? ORDER BY oi.z', [$outfitId]);
  $W = 400; $H = 520; $PAD = 14; $PIECE = 150;
  $xs = array_map(fn($p) => (float)$p['x'], $placed); $ys = array_map(fn($p) => (float)$p['y'], $placed);
  $minX = min(array_merge($xs, [0])); $minY = min(array_merge($ys, [0]));
  $spanX = max(array_merge(array_map(fn($x, $i) => $x + $PIECE * (float)$placed[$i]['scale'], $xs, array_keys($xs)), [1])) - $minX;
  $spanY = max(array_merge(array_map(fn($y, $i) => $y + $PIECE * (float)$placed[$i]['scale'], $ys, array_keys($ys)), [1])) - $minY;
  $k = min(($W - $PAD * 2) / $spanX, ($H - $PAD * 2) / $spanY, 3.0);
  $offX = ($W - $spanX * $k) / 2; $offY = ($H - $spanY * $k) / 2;
  $pieces = '';
  foreach ($placed as $p) {
    if (str_starts_with($p['image'] ?? '', 'data:image/')) {
      $inner = '<image href="'.$p['image'].'" width="'.$PIECE.'" height="'.$PIECE.'"/>';
    } else {
      $inner = itemSVG(['category' => $p['category'], 'color' => $p['color'], 'brand' => '', 'name' => '']);
      $inner = preg_replace('/<rect[^\/]*\/>/', '', $inner, 1);
      $inner = str_replace('<svg ', '<svg width="'.$PIECE.'" height="'.($PIECE * 1.1).'" ', $inner);
    }
    $px = $offX + ((float)$p['x'] - $minX) * $k; $py = $offY + ((float)$p['y'] - $minY) * $k;
    $sc = (float)$p['scale'] * $k; $rot = (float)$p['rot'];
    $pieces .= '<g transform="translate('.$px.','.$py.') scale('.$sc.') rotate('.$rot.')">'.$inner.'</g>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '.$W.' '.$H.'"><rect width="'.$W.'" height="'.$H.'" fill="'.($wallpaper ?: '#faf7f2').'"/>'.$pieces.'</svg>';
}
function avatarSVG($username) {
  $hue = 0; foreach (str_split($username) as $ch) $hue += ord($ch); $hue %= 360;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="hsl('.$hue.',60%,80%)"/><circle cx="50" cy="38" r="16" fill="hsl('.$hue.',50%,60%)"/><path d="M20 95 Q50 55 80 95 Z" fill="hsl('.$hue.',50%,60%)"/></svg>';
}
// part2: router + core routes
$ROUTES = [];
function route($method, $pattern, $fn) { global $ROUTES; $ROUTES[] = [$method, '#^' . $pattern . '$#', $fn]; }

route('POST', '/api/signup', function() {
  $b = body();
  if (empty($b['username']) || empty($b['email']) || empty($b['password'])) err('username, email and password are required');
  if (one('SELECT * FROM users WHERE username=? OR email=?', [$b['username'], $b['email']])) err('Username or email already taken', 409);
  $id = uid();
  q('INSERT INTO users(id,username,display_name,email,password_hash,avatar) VALUES(?,?,?,?,?,?)',
    [$id, $b['username'], $b['display_name'] ?? $b['username'], $b['email'], pwhash($b['password']), '/api/avatar/' . $b['username']]);
  foreach ([['Everyday','#ff4d6d'],['Work','#4361ee'],['Festival','#8338ec']] as $c)
    q('INSERT INTO collections(id,user_id,name,color) VALUES(?,?,?,?)', [uid(), $id, $c[0], $c[1]]);
  $token = uid() . uid();
  q('INSERT INTO sessions(token,user_id,created_at) VALUES(?,?,NOW())', [$token, $id]);
  setSession($token);
  j(['user' => pub(one('SELECT * FROM users WHERE id=?', [$id]))]);
});
route('POST', '/api/login', function() {
  $b = body();
  $u = one('SELECT * FROM users WHERE username=? OR email=?', [$b['username'] ?? '', $b['username'] ?? '']);
  if (!$u || $u['password_hash'] !== pwhash($b['password'] ?? '')) err('Wrong username or password', 401);
  $token = uid() . uid();
  q('INSERT INTO sessions(token,user_id,created_at) VALUES(?,?,NOW())', [$token, $u['id']]);
  setSession($token);
  j(['user' => pub($u)]);
});
route('POST', '/api/logout', function() {
  $me = auth(); if ($me) q('DELETE FROM sessions WHERE user_id=?', [$me['id']]);
  setcookie('session', '', ['path' => '/', 'expires' => 1]);
  j(['ok' => true]);
});
route('GET', '/api/me', function() { $me = auth(); j(['user' => $me ? pub($me) : null]); });
route('PATCH', '/api/me', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  if (isset($b['display_name'])) q('UPDATE users SET display_name=? WHERE id=?', [mb_substr((string)$b['display_name'], 0, 40), $me['id']]);
  if (isset($b['bio'])) q('UPDATE users SET bio=? WHERE id=?', [mb_substr((string)$b['bio'], 0, 160), $me['id']]);
  if (isset($b['banner'])) q('UPDATE users SET banner=? WHERE id=?', [mb_substr((string)$b['banner'], 0, 20), $me['id']]);
  j(['user' => pub(one('SELECT * FROM users WHERE id=?', [$me['id']]))]);
});
route('GET', '/api/outfits', function() {
  $me = auth(); $tab = $_GET['tab'] ?? 'for_you';
  if ($tab === 'following' && $me)
    $rows = all('SELECT o.* FROM outfits o JOIN follows f ON f.followee_id=o.creator_id WHERE f.follower_id=? ORDER BY o.created_at DESC', [$me['id']]);
  else $rows = all('SELECT * FROM outfits ORDER BY created_at DESC');
  j(['outfits' => array_map(fn($o) => outfitRow($o, $me), $rows)]);
});
route('GET', '/api/outfits/([A-Za-z0-9_-]+)', function($m) {
  $me = auth();
  $o = one('SELECT * FROM outfits WHERE id=?', [$m[1]]);
  if (!$o) err('Not found', 404);
  $items = all('SELECT i.*, u.username creator_username, u.display_name creator_name FROM outfit_items oi JOIN items i ON i.id=oi.item_id LEFT JOIN users u ON u.id=i.creator_id WHERE oi.outfit_id=?', [$o['id']]);
  $comments = all('SELECT c.*, u.username, u.display_name, u.avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.outfit_id=? ORDER BY c.created_at DESC', [$o['id']]);
  j(['outfit' => outfitRow($o, $me), 'items' => $items, 'comments' => $comments]);
});
route('POST', '/api/outfits', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  $oid = uid();
  q('INSERT INTO outfits(id,creator_id,caption,image,wallpaper) VALUES(?,?,?,?,?)',
    [$oid, $me['id'], $b['caption'] ?? '', '/api/outfitimg/' . $oid, $b['wallpaper'] ?? '#ffffff']);
  foreach (($b['pieces'] ?? []) as $z => $p) {
    $pid = $p['item_id'] ?? null;
    if (!$pid && str_starts_with($p['image'] ?? '', 'data:image/svg')) {
      $pid = uid();
      q('INSERT INTO items(id,creator_id,brand,name,category,color,image,price,source) VALUES(?,?,?,?,?,?,?,?,?)',
        [$pid, $me['id'], 'Sticker', 'Sticker', 'accessories', '', $p['image'], '', 'sticker']);
    }
    if ($pid) q('INSERT INTO outfit_items VALUES(?,?,?,?,?,?,?)',
      [$oid, $pid, $p['x'] ?? 0, $p['y'] ?? 0, $p['scale'] ?? 1, $p['rot'] ?? 0, $z]);
  }
  j(['outfit' => outfitRow(one('SELECT * FROM outfits WHERE id=?', [$oid]), $me)], 201);
});
route('POST', '/api/outfits/([A-Za-z0-9_-]+)/like', function($m) {
  $me = auth(); if (!$me) err('Login required', 401);
  $has = one('SELECT 1 x FROM likes WHERE user_id=? AND outfit_id=?', [$me['id'], $m[1]]);
  if ($has) q('DELETE FROM likes WHERE user_id=? AND outfit_id=?', [$me['id'], $m[1]]);
  else q('INSERT INTO likes VALUES(?,?,NOW())', [$me['id'], $m[1]]);
  j(['liked' => !$has]);
});
route('POST', '/api/outfits/([A-Za-z0-9_-]+)/fire', function($m) {
  $me = auth(); if (!$me) err('Login required', 401);
  $has = one('SELECT 1 x FROM fires WHERE user_id=? AND outfit_id=?', [$me['id'], $m[1]]);
  if ($has) q('DELETE FROM fires WHERE user_id=? AND outfit_id=?', [$me['id'], $m[1]]);
  else q('INSERT INTO fires VALUES(?,?,NOW())', [$me['id'], $m[1]]);
  j(['fired' => !$has]);
});
route('POST', '/api/outfits/([A-Za-z0-9_-]+)/comments', function($m) {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  if (empty($b['text'])) err('Empty comment');
  $cid = uid();
  q('INSERT INTO comments VALUES(?,?,?,?,NOW())', [$cid, $me['id'], $m[1], $b['text']]);
  j(['comment' => one('SELECT c.*, u.username, u.display_name, u.avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?', [$cid])], 201);
});
route('GET', '/api/items', function() {
  $cat = $_GET['category'] ?? null; $qtext = $_GET['q'] ?? null; $color = $_GET['color'] ?? null;
  $sql = "SELECT i.*, u.username creator_username, u.display_name creator_name FROM items i LEFT JOIN users u ON u.id=i.creator_id WHERE i.source != 'sticker'";
  $args = [];
  if ($cat) { $sql .= ' AND i.category=?'; $args[] = $cat; }
  if ($color) { $sql .= ' AND i.color=?'; $args[] = $color; }
  if ($qtext) { $sql .= ' AND (i.brand LIKE ? OR i.name LIKE ?)'; $args[] = "%$qtext%"; $args[] = "%$qtext%"; }
  j(['items' => all($sql . ' ORDER BY i.created_at DESC', $args)]);
});
route('GET', '/api/items/([A-Za-z0-9_-]+)', function($m) {
  $it = one('SELECT i.*, u.username creator_username, u.display_name creator_name FROM items i LEFT JOIN users u ON u.id=i.creator_id WHERE i.id=?', [$m[1]]);
  if (!$it) err('Not found', 404);
  $more = all('SELECT id, image FROM items WHERE creator_id=? AND id!=? LIMIT 3', [$it['creator_id'], $it['id']]);
  $creations = all('SELECT DISTINCT o.id, o.image, o.caption FROM outfits o JOIN outfit_items oi ON oi.outfit_id=o.id WHERE oi.item_id=? LIMIT 6', [$it['id']]);
  j(['item' => $it, 'more' => $more, 'creations' => $creations]);
});
route('POST', '/api/items', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  if (empty($b['name'])) err('name required');
  $iid = uid();
  $img = (str_starts_with($b['image'] ?? '', 'data:image/') && strlen($b['image']) < 3500000) ? $b['image'] : '/api/itemimg/' . $iid;
  q('INSERT INTO items(id,creator_id,brand,name,category,color,image,price,source) VALUES(?,?,?,?,?,?,?,?,?)',
    [$iid, $me['id'], $b['brand'] ?? 'My upload', $b['name'], $b['category'] ?? 'tops', $b['color'] ?? 'white', $img, (string)($b['price'] ?? ''), 'uploaded']);
  j(['item' => one('SELECT * FROM items WHERE id=?', [$iid])], 201);
});
route('GET', '/api/users/([A-Za-z0-9_.~-]+)', function($m) {
  $me = auth();
  $u = one('SELECT * FROM users WHERE username=?', [$m[1]]);
  if (!$u) err('Not found', 404);
  $outfits = all('SELECT * FROM outfits WHERE creator_id=? ORDER BY created_at DESC', [$u['id']]);
  j(['user' => pub($u),
    'outfits' => array_map(fn($o) => outfitRow($o, $me), $outfits),
    'items' => all('SELECT * FROM items WHERE creator_id=? ORDER BY created_at DESC', [$u['id']]),
    'challenges' => all('SELECT * FROM challenges WHERE creator_id=?', [$u['id']]),
    'followers' => (int)one('SELECT COUNT(*) c FROM follows WHERE followee_id=?', [$u['id']])['c'],
    'following' => (int)one('SELECT COUNT(*) c FROM follows WHERE follower_id=?', [$u['id']])['c'],
    'is_following' => $me ? (bool)one('SELECT 1 x FROM follows WHERE follower_id=? AND followee_id=?', [$me['id'], $u['id']]) : false]);
});
route('POST', '/api/users/([A-Za-z0-9_.~-]+)/follow', function($m) {
  $me = auth(); if (!$me) err('Login required', 401);
  $u = one('SELECT * FROM users WHERE username=?', [$m[1]]);
  if (!$u) err('Not found', 404);
  $has = one('SELECT 1 x FROM follows WHERE follower_id=? AND followee_id=?', [$me['id'], $u['id']]);
  if ($has) q('DELETE FROM follows WHERE follower_id=? AND followee_id=?', [$me['id'], $u['id']]);
  else q('INSERT INTO follows VALUES(?,?,NOW())', [$me['id'], $u['id']]);
  j(['following' => !$has]);
});
// part3: challenges, collections, chats, spotlight, search, image endpoints
route('GET', '/api/challenges', function() {
  j(['challenges' => all('SELECT c.*, u.username, u.display_name, u.avatar, u.verified, (SELECT COUNT(*) FROM challenge_entries e WHERE e.challenge_id=c.id) participants FROM challenges c JOIN users u ON u.id=c.creator_id ORDER BY c.created_at DESC')]);
});
route('GET', '/api/challenges/([A-Za-z0-9_-]+)', function($m) {
  $me = auth();
  $c = one('SELECT c.*, u.username, u.display_name, u.avatar, u.verified FROM challenges c JOIN users u ON u.id=c.creator_id WHERE c.id=?', [$m[1]]);
  if (!$c) err('Not found', 404);
  $entries = all('SELECT e.*, o.image, o.caption, u.username, u.display_name FROM challenge_entries e JOIN outfits o ON o.id=e.outfit_id JOIN users u ON u.id=e.user_id WHERE e.challenge_id=? ORDER BY e.votes DESC', [$c['id']]);
  foreach ($entries as &$e) {
    $e['votes'] = (int)$e['votes'];
    $e['voted'] = $me ? (bool)one('SELECT 1 x FROM challenge_votes WHERE challenge_id=? AND outfit_id=? AND user_id=?', [$c['id'], $e['outfit_id'], $me['id']]) : false;
  }
  unset($e);
  $piece = $c['item_id'] ? one('SELECT id, brand, name, image FROM items WHERE id=?', [$c['item_id']]) : null;
  j(['challenge' => $c, 'entries' => $entries, 'piece' => $piece]);
});
route('POST', '/api/challenges', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  if (empty($b['title'])) err('title required');
  $cid = uid();
  $days = (int)($b['days'] ?? 7);
  q('INSERT INTO challenges(id,creator_id,title,description,rules,ends_at,kind,item_id) VALUES(?,?,?,?,?,DATE_ADD(NOW(), INTERVAL ? DAY),?,?)',
    [$cid, $me['id'], $b['title'], $b['description'] ?? '', $b['rules'] ?? '', $days,
     ($b['kind'] ?? '') === 'one_piece' ? 'one_piece' : 'open',
     ($b['kind'] ?? '') === 'one_piece' ? ($b['item_id'] ?? null) : null]);
  j(['challenge' => one('SELECT * FROM challenges WHERE id=?', [$cid])], 201);
});
route('GET', '/api/collections', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  j(['collections' => all('SELECT c.*, (SELECT COUNT(*) FROM collection_entries e WHERE e.collection_id=c.id) count FROM collections c WHERE c.user_id=?', [$me['id']])]);
});
route('POST', '/api/collections', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  if (empty($b['name'])) err('name required');
  $cid = uid();
  q('INSERT INTO collections(id,user_id,name,color) VALUES(?,?,?,?)', [$cid, $me['id'], $b['name'], $b['color'] ?? '#ff6b35']);
  j(['collection' => one('SELECT * FROM collections WHERE id=?', [$cid])], 201);
});
route('POST', '/api/collections/([A-Za-z0-9_-]+)/add', function($m) {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  q('INSERT IGNORE INTO collection_entries VALUES(?,?,NOW())', [$m[1], $b['ref_id'] ?? '']);
  j(['ok' => true]);
});
route('GET', '/api/chats', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $rows = all('SELECT c.*, CASE WHEN user_a=? THEN user_b ELSE user_a END other_id FROM chats c WHERE user_a=? OR user_b=?', [$me['id'], $me['id'], $me['id']]);
  $out = [];
  foreach ($rows as $r) {
    $r['other'] = pub(one('SELECT * FROM users WHERE id=?', [$r['other_id']]));
    $r['last'] = one('SELECT text, created_at FROM messages WHERE chat_id=? ORDER BY created_at DESC LIMIT 1', [$r['id']]);
    $out[] = $r;
  }
  j(['chats' => $out]);
});
route('GET', '/api/chats/([A-Za-z0-9_-]+)', function($m) {
  $me = auth(); if (!$me) err('Login required', 401);
  j(['messages' => all('SELECT m.*, u.username, u.display_name, u.avatar FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.chat_id=? ORDER BY m.created_at', [$m[1]])]);
});
route('POST', '/api/chats/([A-Za-z0-9_-]+)/messages', function($m) {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  q('INSERT INTO messages VALUES(?,?,?,?,NULL,NOW())', [uid(), $m[1], $me['id'], $b['text'] ?? '']);
  j(['ok' => true], 201);
});
route('POST', '/api/chats/open', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  $other = one('SELECT * FROM users WHERE username=?', [$b['username'] ?? '']);
  if (!$other) err('Not found', 404);
  $chat = one('SELECT * FROM chats WHERE (user_a=? AND user_b=?) OR (user_a=? AND user_b=?)', [$me['id'], $other['id'], $other['id'], $me['id']]);
  if (!$chat) { $cid = uid(); q('INSERT INTO chats VALUES(?,?,?,NOW())', [$cid, $me['id'], $other['id']]); $chat = ['id' => $cid]; }
  j(['chat' => $chat]);
});
route('GET', '/api/spotlight', function() {
  j(['leaders' => all('SELECT username, display_name, avatar, verified, points FROM users ORDER BY points DESC LIMIT 20')]);
});
route('GET', '/api/search', function() {
  $t = '%' . ($_GET['q'] ?? '') . '%';
  j(['users' => all('SELECT id, username, display_name, avatar, verified FROM users WHERE username LIKE ? OR display_name LIKE ? LIMIT 10', [$t, $t]),
     'outfits' => all('SELECT id, caption, image FROM outfits WHERE caption LIKE ? LIMIT 10', [$t]),
     'items' => all('SELECT id, brand, name, image FROM items WHERE brand LIKE ? OR name LIKE ? LIMIT 10', [$t, $t])]);
});
route('GET', '/api/avatar/(.+)', function($m) { svg(avatarSVG($m[1])); });
route('GET', '/api/itemimg/([A-Za-z0-9_-]+)', function($m) {
  $clean = isset($_GET['clean']);
  $it = one('SELECT * FROM items WHERE id=?', [$m[1]]);
  $obj = $it ?: ['category' => 'tops', 'color' => 'gray', 'brand' => '?', 'name' => ''];
  $s = itemSVG(['category' => $obj['category'], 'color' => $obj['color'], 'brand' => $clean ? '' : $obj['brand'], 'name' => $obj['name'] ?? '']);
  if ($clean) $s = preg_replace('/<rect[^\/]*\/>/', '', $s, 1);
  svg($s, $it ? 200 : 404);
});
route('GET', '/api/outfitimg/([A-Za-z0-9_-]+)', function($m) {
  $o = one('SELECT wallpaper FROM outfits WHERE id=?', [$m[1]]);
  svg(outfitSVG($m[1], $o ? $o['wallpaper'] : null));
});
route('GET', '/api/challengeimg/([A-Za-z0-9_-]+)', function($m) {
  $c = one('SELECT * FROM challenges WHERE id=?', [$m[1]]);
  $kind = ($c && $c['cover']) ? $c['cover'] : 'generic';
  if ($kind === 'sunset') $art = '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a5a"/><stop offset=".6" stop-color="#ff6b8a"/><stop offset="1" stop-color="#c44b76"/></linearGradient></defs><rect width="400" height="160" fill="url(#g)"/><circle cx="290" cy="105" r="34" fill="#ffd9a0"/><g fill="#5c2a4d"><rect x="20" y="60" width="26" height="100"/><rect x="55" y="40" width="34" height="120"/><rect x="98" y="70" width="24" height="90"/><rect x="130" y="30" width="40" height="130"/><path d="M340 160 q4 -70 -8 -95 M340 160 q-20 -50 -40 -70 M340 160 q25 -45 45 -60" stroke="#3d1f33" stroke-width="7" fill="none"/></g>';
  elseif ($kind === 'y2k') $art = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a1a5e"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><rect width="400" height="160" fill="url(#g)"/><g fill="#c4b5fd"><path d="M60 30 l4 12 12 4 -12 4 -4 12 -4 -12 -12 -4 12 -4z"/><path d="M330 90 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3z"/><path d="M200 20 l3 9 9 3 -9 3 -3 9 -3 -9 -9 3 9 -3z"/></g><rect x="150" y="45" width="100" height="70" rx="10" fill="#c0c8d8" stroke="#7c8698" stroke-width="3"/><rect x="163" y="58" width="74" height="30" rx="4" fill="#8fe3c0"/><circle cx="200" cy="102" r="6" fill="#7c8698"/>';
  else $art = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb56b"/><stop offset="1" stop-color="#ff6b8a"/></linearGradient></defs><rect width="400" height="160" fill="url(#g)"/><text x="200" y="100" font-size="64" font-weight="800" font-family="sans-serif" fill="rgba(255,255,255,.85)" text-anchor="middle">'.strtoupper(mb_substr($c ? $c['title'] : 'C', 0, 1)).'</text>';
  svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 160">'.$art.'</svg>');
});
// part4: AI, stories, ads, admin, look, challenge votes
class AiException extends Exception {
  public $kind;
  function __construct($msg, $kind) { parent::__construct($msg); $this->kind = $kind; }
}
function gemini($model, $payload) {
  if (!GEMINI_API_KEY) throw new AiException('AI is not configured on this server', 'no_key');
  $ch = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . $model . ':generateContent');
  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true, CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'x-goog-api-key: ' . GEMINI_API_KEY],
    CURLOPT_POSTFIELDS => json_encode($payload), CURLOPT_TIMEOUT => 60,
  ]);
  $raw = curl_exec($ch);
  $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  $d = json_decode($raw, true) ?: [];
  if ($status < 200 || $status >= 300) {
    $msg = $d['error']['message'] ?? "AI request failed ($status)";
    throw new AiException($msg, $status === 429 ? 'quota' : 'api');
  }
  return $d;
}
function aiTextOf($d) {
  $out = '';
  foreach (($d['candidates'][0]['content']['parts'] ?? []) as $p) if (isset($p['text'])) $out .= $p['text'];
  return $out;
}
function aiImageOf($d) {
  foreach (($d['candidates'][0]['content']['parts'] ?? []) as $p)
    if (isset($p['inlineData'])) return 'data:' . $p['inlineData']['mimeType'] . ';base64,' . $p['inlineData']['data'];
  throw new AiException('The AI returned no image', 'no_image');
}
function dataUrlParts($u) {
  if (!preg_match('#^data:([^;]+);base64,(.+)$#s', $u ?? '', $m)) throw new AiException('image must be a data URL', 'bad_image');
  return [$m[1], $m[2]];
}
function aiErr($e) {
  $c = ($e instanceof AiException) ? $e->kind : 'api';
  if ($c === 'no_key') err('AI is not configured on this server yet', 503);
  if ($c === 'quota') err('AI image quota: this feature needs billing enabled on the AI key (Google AI Studio). Try again later or enable billing.', 402);
  err($e->getMessage() ?: 'AI error', 500);
}
function aiTagItem($dataUrl) {
  [$mime, $b64] = dataUrlParts($dataUrl);
  $d = gemini(GEMINI_TEXT_MODEL, ['contents' => [['parts' => [
    ['text' => 'Look at this clothing/fashion item photo. Reply with ONLY a compact JSON object, no markdown: {"name": short item name in English, "brand": visible brand or "" , "category": one of tops,jeans,pants,jackets,skirts,dresses,shoes,bags,accessories, "color": one of white,black,blue,green,yellow,orange,red,pink,purple,brown,beige,gray,silver,cream}. Best guess when unsure.'],
    ['inline_data' => ['mime_type' => $mime, 'data' => $b64]],
  ]]]]);
  $t = trim(str_replace(['```json', '```'], '', aiTextOf($d)));
  $s = substr($t, strpos($t, '{'), strrpos($t, '}') - strpos($t, '{') + 1);
  return json_decode($s, true);
}
function aiSuggestOutfit($occasion, $items) {
  $list = array_map(fn($i) => ['id' => $i['id'], 'name' => $i['name'], 'brand' => $i['brand'], 'category' => $i['category'], 'color' => $i['color']], $items);
  $d = gemini(GEMINI_TEXT_MODEL, ['contents' => [['parts' => [['text' =>
    'You are a fashion stylist. Wardrobe items as JSON: ' . json_encode($list) . '. ' .
    'Occasion: "' . $occasion . '". Pick 3-6 items that make one coherent outfit (at most one per category, shoes and one bag allowed). ' .
    'Reply ONLY with compact JSON: {"item_ids": [ids], "note": one short friendly sentence about the look}.']]]]]);
  $t = trim(str_replace(['```json', '```'], '', aiTextOf($d)));
  $s = substr($t, strpos($t, '{'), strrpos($t, '}') - strpos($t, '{') + 1);
  return json_decode($s, true);
}
function aiGenImage($prompt) {
  $d = gemini(GEMINI_IMAGE_MODEL, ['contents' => [['parts' => [['text' =>
    'Flat product photo of: ' . $prompt . '. Centered single clothing item on a clean soft pink studio background, no people, no mannequin face, no text or watermark.']]]],
    'generationConfig' => ['responseModalities' => ['TEXT', 'IMAGE']]]);
  return aiImageOf($d);
}
function aiCleanImage($dataUrl) {
  [$mime, $b64] = dataUrlParts($dataUrl);
  $d = gemini(GEMINI_IMAGE_MODEL, ['contents' => [['parts' => [
    ['text' => 'Keep the exact same clothing item, remove the background completely and place it on a clean solid soft pink (#f7e8ec) studio background. No text, no people.'],
    ['inline_data' => ['mime_type' => $mime, 'data' => $b64]],
  ]]], 'generationConfig' => ['responseModalities' => ['TEXT', 'IMAGE']]]);
  return aiImageOf($d);
}

route('GET', '/api/ai/status', function() { j(['enabled' => (bool)GEMINI_API_KEY]); });
route('POST', '/api/ai/tag', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body(); if (empty($b['image'])) err('image required');
  try { j(['tag' => aiTagItem($b['image'])]); } catch (Exception $e) { aiErr($e); }
});
route('POST', '/api/ai/suggest', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  $items = all("SELECT id,name,brand,category,color FROM items WHERE creator_id=? AND source!='sticker'", [$me['id']]);
  if (!$items) err('Add some wardrobe items first');
  try { j(aiSuggestOutfit($b['occasion'] ?? 'a stylish day out', $items)); } catch (Exception $e) { aiErr($e); }
});
route('POST', '/api/ai/genimage', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body(); if (empty($b['prompt'])) err('prompt required');
  try { j(['image' => aiGenImage($b['prompt'])]); } catch (Exception $e) { aiErr($e); }
});
route('POST', '/api/ai/cleanbg', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body(); if (empty($b['image'])) err('image required');
  try { j(['image' => aiCleanImage($b['image'])]); } catch (Exception $e) { aiErr($e); }
});

// ---------- Stories ----------
route('GET', '/api/stories', function() {
  $me = auth();
  $rows = all("SELECT s.*, u.username, u.display_name, u.avatar FROM stories s JOIN users u ON u.id=s.user_id WHERE s.expires_at > NOW() ORDER BY s.created_at DESC");
  $byUser = [];
  foreach ($rows as $s) {
    if (!isset($byUser[$s['user_id']]))
      $byUser[$s['user_id']] = ['user' => ['id' => $s['user_id'], 'username' => $s['username'], 'display_name' => $s['display_name'], 'avatar' => $s['avatar']], 'stories' => []];
    $byUser[$s['user_id']]['stories'][] = ['id' => $s['id'], 'outfit_id' => $s['outfit_id'], 'text' => $s['text'], 'bg' => $s['bg'], 'created_at' => $s['created_at'],
      'views' => (int)one('SELECT COUNT(*) c FROM story_views WHERE story_id=?', [$s['id']])['c'],
      'viewed' => $me ? (bool)one('SELECT 1 x FROM story_views WHERE user_id=? AND story_id=?', [$me['id'], $s['id']]) : false];
  }
  j(['groups' => array_values($byUser)]);
});
route('POST', '/api/stories', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  if (empty($b['outfit_id']) && empty($b['text'])) err('outfit or text required');
  if (!empty($b['outfit_id']) && !one('SELECT 1 x FROM outfits WHERE id=? AND creator_id=?', [$b['outfit_id'], $me['id']]))
    err('Only your own outfits can go to your story', 403);
  $sid = uid();
  q("INSERT INTO stories(id,user_id,outfit_id,text,bg,expires_at) VALUES(?,?,?,?,?,DATE_ADD(NOW(), INTERVAL 24 HOUR))",
    [$sid, $me['id'], $b['outfit_id'] ?? null, mb_substr($b['text'] ?? '', 0, 200), $b['bg'] ?? '']);
  j(['ok' => true, 'id' => $sid], 201);
});
route('POST', '/api/stories/([A-Za-z0-9_-]+)/view', function($m) {
  $me = auth(); if (!$me) j(['ok' => true]);
  q("INSERT IGNORE INTO story_views VALUES(?,?,NOW())", [$me['id'], $m[1]]);
  j(['ok' => true]);
});
route('DELETE', '/api/stories/([A-Za-z0-9_-]+)', function($m) {
  $me = auth(); if (!$me) err('Login required', 401);
  q('DELETE FROM stories WHERE id=? AND user_id=?', [$m[1], $me['id']]);
  j(['ok' => true]);
});

// ---------- Sponsored ads ----------
define('IMPRESSION_COST', 0.10);
define('CLICK_COST', 1.0);
function wallet($uid) {
  $w = one('SELECT * FROM ad_wallet WHERE user_id=?', [$uid]);
  if (!$w) { q('INSERT INTO ad_wallet VALUES(?,0)', [$uid]); $w = ['balance' => 0]; }
  $w['balance'] = (float)$w['balance'];
  return $w;
}
function campaignJson($c) {
  $card = null;
  if ($c['kind'] === 'outfit') {
    $o = one('SELECT * FROM outfits WHERE id=?', [$c['ref_id']]);
    if ($o) $card = ['image' => $o['image'], 'caption' => $o['caption']];
  } else {
    $it = one('SELECT * FROM items WHERE id=?', [$c['ref_id']]);
    if ($it) $card = ['image' => $it['image'], 'caption' => $it['brand'] . ' - ' . $it['name']];
  }
  $owner = one('SELECT username, display_name, avatar FROM users WHERE id=?', [$c['user_id']]);
  $c['budget'] = (float)$c['budget']; $c['spent'] = (float)$c['spent'];
  $c['days'] = (int)$c['days']; $c['impressions'] = (int)$c['impressions']; $c['clicks'] = (int)$c['clicks'];
  $c['card'] = $card; $c['owner'] = $owner;
  return $c;
}
route('GET', '/api/ads/wallet', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  j(['balance' => wallet($me['id'])['balance']]);
});
route('GET', '/api/ads/mine', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $rows = all('SELECT * FROM ads_campaigns WHERE user_id=? ORDER BY created_at DESC', [$me['id']]);
  j(['campaigns' => array_map('campaignJson', $rows), 'balance' => wallet($me['id'])['balance']]);
});
route('POST', '/api/ads', function() {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  $kind = $b['kind'] ?? '';
  if (!in_array($kind, ['outfit', 'item'])) err('kind must be outfit or item');
  $table = $kind === 'outfit' ? 'outfits' : 'items';
  $thing = one("SELECT * FROM $table WHERE id=?", [$b['ref_id'] ?? '']);
  if (!$thing) err('Not found', 404);
  if ($thing['creator_id'] !== $me['id']) err('You can only promote your own content', 403);
  $budget = max(50, min(100000, (float)($b['budget'] ?? 0)));
  $days = max(1, min(30, (int)($b['days'] ?? 7)));
  $w = wallet($me['id']);
  if ($w['balance'] < $budget)
    err('Not enough ad balance (you have ' . number_format($w['balance'], 2) . ' EGP, need ' . $budget . ' EGP). Ask the admin to top up.', 402);
  q('UPDATE ad_wallet SET balance = balance - ? WHERE user_id=?', [$budget, $me['id']]);
  $cid = uid();
  q("INSERT INTO ads_campaigns(id,user_id,kind,ref_id,name,budget,days,status,ends_at) VALUES(?,?,?,?,?,?,?,'pending',DATE_ADD(NOW(), INTERVAL ? DAY))",
    [$cid, $me['id'], $kind, $b['ref_id'], mb_substr($thing['caption'] ?? $thing['name'] ?? '', 0, 60), $budget, $days, $days]);
  j(['campaign' => campaignJson(one('SELECT * FROM ads_campaigns WHERE id=?', [$cid]))], 201);
});
route('GET', '/api/ads/serve', function() {
  q("UPDATE ads_campaigns SET status='finished' WHERE status='active' AND (ends_at <= NOW() OR spent >= budget)");
  $count = min(6, (int)($_GET['count'] ?? 2) ?: 2);
  j(['ads' => array_map('campaignJson', all("SELECT * FROM ads_campaigns WHERE status='active' ORDER BY RAND() LIMIT $count"))]);
});
route('POST', '/api/ads/impressions', function() {
  $b = body();
  foreach (array_slice($b['ids'] ?? [], 0, 20) as $cid) {
    q("INSERT INTO ad_events VALUES(?,?,'impression',NOW())", [uid(), $cid]);
    q("UPDATE ads_campaigns SET impressions=impressions+1, spent=spent+? WHERE id=? AND status='active'", [IMPRESSION_COST, $cid]);
  }
  q("UPDATE ads_campaigns SET status='finished' WHERE status='active' AND spent >= budget");
  j(['ok' => true]);
});
route('POST', '/api/ads/click', function() {
  $b = body();
  if (!empty($b['id'])) {
    q("INSERT INTO ad_events VALUES(?,?,'click',NOW())", [uid(), $b['id']]);
    q("UPDATE ads_campaigns SET clicks=clicks+1, spent=spent+? WHERE id=? AND status='active'", [CLICK_COST, $b['id']]);
  }
  j(['ok' => true]);
});

// ---------- Ads admin ----------
function requireAdmin() {
  $me = auth();
  if (!$me) err('Login required', 401);
  if (!isAdmin($me)) err('Admin only', 403);
  return $me;
}
route('GET', '/api/admin/ads', function() {
  requireAdmin();
  $rows = all("SELECT * FROM ads_campaigns ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'active' THEN 1 ELSE 2 END, created_at DESC");
  j(['campaigns' => array_map('campaignJson', $rows)]);
});
route('POST', '/api/admin/ads/([A-Za-z0-9_-]+)/(approve|reject|pause|resume)', function($m) {
  requireAdmin();
  $c = one('SELECT * FROM ads_campaigns WHERE id=?', [$m[1]]);
  if (!$c) err('Not found', 404);
  $action = $m[2];
  if ($action === 'approve' || $action === 'resume') q("UPDATE ads_campaigns SET status='active' WHERE id=?", [$c['id']]);
  if ($action === 'pause') q("UPDATE ads_campaigns SET status='paused' WHERE id=?", [$c['id']]);
  if ($action === 'reject') {
    q("UPDATE ads_campaigns SET status='rejected' WHERE id=?", [$c['id']]);
    q('UPDATE ad_wallet SET balance = balance + ? WHERE user_id=?', [(float)$c['budget'] - (float)$c['spent'], $c['user_id']]);
  }
  j(['campaign' => campaignJson(one('SELECT * FROM ads_campaigns WHERE id=?', [$c['id']]))]);
});
route('POST', '/api/admin/wallet', function() {
  requireAdmin();
  $b = body();
  $u = one('SELECT * FROM users WHERE username=?', [$b['username'] ?? '']);
  if (!$u) err('No such user', 404);
  $a = (float)($b['amount'] ?? 0);
  if ($a <= 0 || $a > 1000000) err('Bad amount');
  wallet($u['id']);
  q('UPDATE ad_wallet SET balance = balance + ? WHERE user_id=?', [$a, $u['id']]);
  j(['balance' => wallet($u['id'])['balance']]);
});

// ---------- لوك (Look) ----------
route('GET', '/api/look', function() {
  $me = auth();
  $outfits = all('SELECT * FROM outfits ORDER BY created_at DESC LIMIT 30');
  $clips = [];
  foreach ($outfits as $o) {
    $row = outfitRow($o, $me);
    $row['pieces'] = all('SELECT oi.item_id, oi.x, oi.y, oi.scale, oi.rot, i.brand, i.name, i.category, i.color, i.price FROM outfit_items oi JOIN items i ON i.id=oi.item_id WHERE oi.outfit_id=? ORDER BY oi.z', [$o['id']]);
    foreach ($row['pieces'] as &$p) { $p['x'] = (float)$p['x']; $p['y'] = (float)$p['y']; $p['scale'] = (float)$p['scale']; $p['rot'] = (float)$p['rot']; }
    unset($p);
    $clips[] = $row;
  }
  j(['clips' => $clips]);
});

// ---------- Challenge entries + votes ----------
route('POST', '/api/challenges/([A-Za-z0-9_-]+)/enter', function($m) {
  $me = auth(); if (!$me) err('Login required', 401);
  $c = one('SELECT * FROM challenges WHERE id=?', [$m[1]]);
  if (!$c) err('Not found', 404);
  $b = body();
  $o = one('SELECT * FROM outfits WHERE id=? AND creator_id=?', [$b['outfit_id'] ?? '', $me['id']]);
  if (!$o) err('You can only enter your own outfits', 403);
  if ($c['kind'] === 'one_piece' && $c['item_id']) {
    if (!one('SELECT 1 x FROM outfit_items WHERE outfit_id=? AND item_id=?', [$o['id'], $c['item_id']]))
      err('This challenge is "1 piece 3 styles": your outfit must include the challenge piece');
  }
  q('INSERT IGNORE INTO challenge_entries(challenge_id,outfit_id,user_id) VALUES(?,?,?)', [$c['id'], $o['id'], $me['id']]);
  j(['ok' => true], 201);
});
route('POST', '/api/challenges/([A-Za-z0-9_-]+)/vote', function($m) {
  $me = auth(); if (!$me) err('Login required', 401);
  $b = body();
  $entry = one('SELECT * FROM challenge_entries WHERE challenge_id=? AND outfit_id=?', [$m[1], $b['outfit_id'] ?? '']);
  if (!$entry) err('Not an entry', 404);
  $has = one('SELECT 1 x FROM challenge_votes WHERE challenge_id=? AND outfit_id=? AND user_id=?', [$m[1], $b['outfit_id'], $me['id']]);
  if ($has) {
    q('DELETE FROM challenge_votes WHERE challenge_id=? AND outfit_id=? AND user_id=?', [$m[1], $b['outfit_id'], $me['id']]);
    q('UPDATE challenge_entries SET votes = GREATEST(votes-1, 0) WHERE challenge_id=? AND outfit_id=?', [$m[1], $b['outfit_id']]);
  } else {
    q('INSERT INTO challenge_votes VALUES(?,?,?,NOW())', [$m[1], $b['outfit_id'], $me['id']]);
    q('UPDATE challenge_entries SET votes = votes+1 WHERE challenge_id=? AND outfit_id=?', [$m[1], $b['outfit_id']]);
  }
  j(['voted' => !$has]);
});
// part5: schema install, seed, dispatcher
function installSchema() {
  $ddl = [
    "CREATE TABLE IF NOT EXISTS users(
      id VARCHAR(32) PRIMARY KEY, username VARCHAR(64) UNIQUE, display_name VARCHAR(128), email VARCHAR(190) UNIQUE,
      password_hash VARCHAR(64), bio VARCHAR(200) DEFAULT '', avatar VARCHAR(190) DEFAULT '', banner VARCHAR(32) DEFAULT '',
      verified INT DEFAULT 0, points INT DEFAULT 0, streak INT DEFAULT 0,
      premium INT DEFAULT 0, is_admin INT DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS sessions(token VARCHAR(64) PRIMARY KEY, user_id VARCHAR(32), created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS items(
      id VARCHAR(32) PRIMARY KEY, creator_id VARCHAR(32), brand VARCHAR(128), name VARCHAR(190), category VARCHAR(32),
      color VARCHAR(32), image MEDIUMTEXT, price VARCHAR(32), shop_url TEXT, source VARCHAR(32) DEFAULT 'catalog',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS outfits(
      id VARCHAR(32) PRIMARY KEY, creator_id VARCHAR(32), caption TEXT,
      canvas MEDIUMTEXT, image VARCHAR(190), wallpaper VARCHAR(16) DEFAULT '#ffffff',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS outfit_items(outfit_id VARCHAR(32), item_id VARCHAR(32), x DOUBLE, y DOUBLE, scale DOUBLE, rot DOUBLE, z INT,
      PRIMARY KEY(outfit_id, item_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS likes(user_id VARCHAR(32), outfit_id VARCHAR(32), created_at DATETIME DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id, outfit_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS fires(user_id VARCHAR(32), outfit_id VARCHAR(32), created_at DATETIME DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id, outfit_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS comments(id VARCHAR(32) PRIMARY KEY, user_id VARCHAR(32), outfit_id VARCHAR(32), text TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS follows(follower_id VARCHAR(32), followee_id VARCHAR(32), created_at DATETIME DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(follower_id, followee_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS collections(id VARCHAR(32) PRIMARY KEY, user_id VARCHAR(32), name VARCHAR(128), color VARCHAR(16), kind VARCHAR(16) DEFAULT 'item', created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS collection_entries(collection_id VARCHAR(32), ref_id VARCHAR(32), created_at DATETIME DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(collection_id, ref_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS challenges(
      id VARCHAR(32) PRIMARY KEY, creator_id VARCHAR(32), title VARCHAR(190), description TEXT, rules TEXT,
      topic VARCHAR(190) DEFAULT '', status VARCHAR(16) DEFAULT 'Open', ends_at DATETIME, cover VARCHAR(32),
      kind VARCHAR(16) DEFAULT 'open', item_id VARCHAR(32),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS challenge_entries(challenge_id VARCHAR(32), outfit_id VARCHAR(32), user_id VARCHAR(32), votes INT DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(challenge_id, outfit_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS challenge_votes(challenge_id VARCHAR(32), outfit_id VARCHAR(32), user_id VARCHAR(32),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(challenge_id, outfit_id, user_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS chats(id VARCHAR(32) PRIMARY KEY, user_a VARCHAR(32), user_b VARCHAR(32), created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS messages(id VARCHAR(32) PRIMARY KEY, chat_id VARCHAR(32), sender_id VARCHAR(32), text TEXT, outfit_id VARCHAR(32),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS notifications(id VARCHAR(32) PRIMARY KEY, user_id VARCHAR(32), kind VARCHAR(32), actor_id VARCHAR(32), ref_id VARCHAR(32),
      text TEXT, is_read INT DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS stories(
      id VARCHAR(32) PRIMARY KEY, user_id VARCHAR(32), outfit_id VARCHAR(32), text VARCHAR(220) DEFAULT '', bg VARCHAR(32) DEFAULT '',
      expires_at DATETIME, created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS story_views(user_id VARCHAR(32), story_id VARCHAR(32), created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY(user_id, story_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS ads_campaigns(
      id VARCHAR(32) PRIMARY KEY, user_id VARCHAR(32), kind VARCHAR(16), ref_id VARCHAR(32), name VARCHAR(80) DEFAULT '',
      budget DOUBLE DEFAULT 0, days INT DEFAULT 7, status VARCHAR(16) DEFAULT 'pending',
      spent DOUBLE DEFAULT 0, impressions INT DEFAULT 0, clicks INT DEFAULT 0,
      ends_at DATETIME, created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS ad_wallet(user_id VARCHAR(32) PRIMARY KEY, balance DOUBLE DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS ad_events(id VARCHAR(32) PRIMARY KEY, campaign_id VARCHAR(32), kind VARCHAR(16),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
  ];
  foreach ($ddl as $sql) db()->exec($sql);
}

function seed() {
  if ((int)one('SELECT COUNT(*) c FROM users')['c'] > 0) return;
  $users = [['nina_kim','Nina Kim',1,240,12],['seora','seora',1,890,30],['lea_moreau','Lea Moreau',1,125,5],
    ['style_mariam','Mariam ✨',0,76,3],['omar_fits','Omar Fits',0,54,2],['daily_looks','Daily Looks',0,31,1]];
  $banners = ['#f4a259','#bc4b51','#5b8e7d','#8e7cc3','#c3a47c','#7c9ec3'];
  $uids = [];
  foreach ($users as $i => [$u, $d, $v, $p, $s]) {
    $uid = uid(); $uids[$u] = $uid;
    q('INSERT INTO users(id,username,display_name,email,password_hash,bio,verified,points,streak,avatar,banner) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
      [$uid, $u, $d, "$u@example.com", pwhash('demo1234'), 'Fashion lover 👗 creating daily looks', $v, $p, $s, "/api/avatar/$u", $banners[$i]]);
  }
  $brands = [['Brandy Melville','Ribbed tank top','tops','white'],['Motel Rocks','Off-shoulder top','tops','black'],
    ['Princess Polly','Mini shoulder bag','bags','brown'],['Zara','Wide-leg jeans','jeans','blue'],
    ['Stradivarius','Faux leather jacket','jackets','brown'],['Meshki','Flared pants','pants','brown'],
    ['Adidas','Low sneakers','shoes','black'],['Prada','Oval sunglasses','accessories','black'],
    ['Weekday','Silver ring','accessories','silver'],['H&M','Wool coat','jackets','beige'],
    ['Bershka','Denim mini skirt','skirts','blue'],['Mango','Satin slip dress','dresses','pink'],
    ['Nike','Sport hoodie','tops','gray'],['Pull&Bear','Cargo pants','pants','green'],
    ['ASOS','Heeled boots','shoes','brown'],['Cos','Knit sweater','tops','cream']];
  $iids = [];
  $uidVals = array_values($uids);
  foreach ($brands as $i => [$b, $n, $c, $col]) {
    $iid = uid(); $iids[] = $iid;
    q('INSERT INTO items(id,creator_id,brand,name,category,color,image,price,shop_url) VALUES(?,?,?,?,?,?,?,?,?)',
      [$iid, $uidVals[$i % 6], $b, $n, $c, $col, "/api/itemimg/$iid", '$' . (20 + $i * 7) . '.99', 'https://example.com/shop']);
  }
  $defs = [
    ['nina_kim','Saving everything pink lately 🌸 #itgirlstyle #pinkaesthetic #fashioninspo #dailyinspiration','#fde8ef',[11,15,10,14,2,7,8]],
    ['seora','Sunset Streets look for the challenge 🌇 #sunset #challenge','#fff3e0',[1,4,13,6,2,7,8]],
    ['lea_moreau','coffee fuels creativity ☕ brown leather day #ootd #leather','#f5efe6',[0,4,5,14,2,7,8]],
    ['style_mariam','Cozy winter vibes 🎄✨ #cozy #winterlook #warm','#e8f0fd',[15,9,3,14,2,7,8]],
    ['omar_fits','Streetwear Friday 🖤 #street #blackfit','#f2f2f2',[12,1,13,6,2,7,8]],
    ['daily_looks','Soft girl morning ☁️ #softgirl #aesthetic','#f3e8fd',[11,0,10,6,2,7,8]],
    ['nina_kim','Denim on denim, always 🤠 #denim #y2k','#e8f0fd',[1,4,3,14,2,7,8]],
    ['seora','Y2K Rewind entry ✨ flip phone energy #y2k #2000s','#fde8ef',[12,11,5,14,2,7,8]],
    ['lea_moreau','Parisian fall 🍂 trench season #fall #parisian','#faf7f2',[0,9,13,14,2,7,8]],
    ['style_mariam','Date night fit 🌹 #datenight #satin','#fde8ef',[11,null,null,14,2,7,8]],
    ['omar_fits','Monochrome Monday ⬛⬜ #monochrome','#f2f2f2',[1,12,13,6,2,7,8]],
    ['daily_looks','Farmer market sunday 🧺 #cottagecore #sunday','#eafbe7',[15,11,10,6,2,7,8]],
  ];
  $POS = [[78,28,1.5],[192,62,1.2],[92,205,1.45],[98,350,1.25],[252,178,1.05],[258,28,0.95],[272,102,0.9]];
  $oids = [];
  foreach ($defs as $i => [$u, $cap, $wall, $idxs]) {
    $oid = uid(); $oids[] = $oid;
    q("INSERT INTO outfits(id,creator_id,caption,image,wallpaper,created_at) VALUES(?,?,?,?,?,DATE_SUB(NOW(), INTERVAL ? HOUR))",
      [$oid, $uids[$u], $cap, "/api/outfitimg/$oid", $wall, $i * 4]);
    $z = 0;
    foreach ($idxs as $pi => $ii) {
      if ($ii === null) continue;
      [$x, $y, $sc] = $POS[$pi];
      $rot = (($i * 7 + $pi * 11) % 13) - 6;
      q('INSERT INTO outfit_items VALUES(?,?,?,?,?,?,?)', [$oid, $iids[$ii % count($iids)], $x, $y, $sc, $rot, $z++]);
    }
  }
  foreach ($oids as $i => $o) foreach ($uidVals as $j => $u) {
    if (($i + $j) % 3 !== 0) q('INSERT INTO likes VALUES(?,?,DATE_SUB(NOW(), INTERVAL ? HOUR))', [$u, $o, $j]);
    if (($i * 2 + $j) % 4 === 0) q('INSERT INTO fires VALUES(?,?,DATE_SUB(NOW(), INTERVAL ? HOUR))', [$u, $o, $j + 2]);
  }
  $comments = [
    ['seora',0,'Beautiful 🤩🤩',1],['nina_kim',0,'@seora TYYY!! 💕',2],['lea_moreau',1,'Love this one!!',3],
    ['omar_fits',0,'The pink coat is everything',4],['daily_looks',0,'saving this to my spring board 🌷',5],
    ['style_mariam',1,'Sunset challenge winner right here 🌇',2],['nina_kim',2,'Leather weather!!',6],
    ['seora',4,'Black on black never misses 🖤',7],['lea_moreau',5,'So soft, love the lilac bg',8],
    ['omar_fits',6,'denim x denim YES',9],['daily_looks',8,'The trench!! Where is it from?',10],
    ['style_mariam',9,'Date night approved 🌹',11],
  ];
  foreach ($comments as [$u, $oi, $text, $hrs])
    q('INSERT INTO comments VALUES(?,?,?,?,DATE_SUB(NOW(), INTERVAL ? HOUR))', [uid(), $uids[$u], $oids[$oi], $text, $hrs]);
  q('INSERT INTO follows VALUES(?,?,NOW())', [$uids['nina_kim'], $uids['seora']]);
  q('INSERT INTO follows VALUES(?,?,NOW())', [$uids['lea_moreau'], $uids['nina_kim']]);
  $ch1 = uid(); $ch2 = uid();
  q('INSERT INTO challenges(id,creator_id,title,description,rules,status,ends_at,cover) VALUES(?,?,?,?,?,?,DATE_ADD(NOW(), INTERVAL 3 DAY),?)',
    [$ch1, $uids['nina_kim'], 'Sunset Streets', 'Show us your best sunset-inspired street look 🌇', 'One look per creator. Most liked wins.', 'Open', 'sunset']);
  q('INSERT INTO challenges(id,creator_id,title,description,rules,status,ends_at,cover) VALUES(?,?,?,?,?,?,DATE_ADD(NOW(), INTERVAL 5 DAY),?)',
    [$ch2, $uids['seora'], 'Y2K Rewind', 'Bring back the 2000s: flip phones, low rise, metallic ✨', 'No more than 6 items.', 'Open', 'y2k']);
  q('INSERT INTO challenge_entries VALUES(?,?,?,?,NOW())', [$ch1, $oids[1], $uids['seora'], 42]);
  q('INSERT INTO challenge_entries VALUES(?,?,?,?,NOW())', [$ch1, $oids[3], $uids['style_mariam'], 17]);
  foreach ($uidVals as $u) {
    q("INSERT INTO collections(id,user_id,name,color,kind) VALUES(?,?,?,?,'item')", [uid(), $u, 'Everyday', '#ff4d6d']);
    q("INSERT INTO collections(id,user_id,name,color,kind) VALUES(?,?,?,?,'item')", [uid(), $u, 'Work', '#4361ee']);
    q("INSERT INTO collections(id,user_id,name,color,kind) VALUES(?,?,?,?,'item')", [uid(), $u, 'Festival', '#8338ec']);
  }
}

// ---- boot: install + seed on first use ----
try {
  $cnt = one('SELECT COUNT(*) c FROM users');
  if ((int)$cnt['c'] === 0) seed();
} catch (Exception $e) {
  try { installSchema(); seed(); } catch (Exception $e2) {
    err('Database setup failed: ' . $e2->getMessage(), 500);
  }
}

// ---- dispatch ----
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$dispatched = false;
foreach ($ROUTES as [$m, $re, $fn]) {
  if ($m !== $method) continue;
  if (preg_match($re, $path, $matches)) {
    $fn($matches);
    $dispatched = true;
    break;
  }
}
if (!$dispatched) err('Not found', 404);
