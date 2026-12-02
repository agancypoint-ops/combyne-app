# combyne-app

A Combyne-style outfit creation app: virtual wardrobe, canvas outfit editor, feed, challenges, comments, likes, collections, profiles and chats.

## Stack
- Server: dependency-free Node `http` + `node:sqlite` (no npm packages needed)
- Client: vanilla JS single-page app in `public/`
- All item/avatar/outfit art is generated inline SVG (original artwork, no Combyne assets)

## Run
Requires Node >= 22.5.

```
npm start
# or
node --experimental-sqlite server/server.js
```

Server listens on `PORT` (default 4173). The SQLite database seeds itself on first start.

## Layout
- `server/server.js` - REST API + static hosting + SVG generators
- `server/db.js` - schema + seed data
- `public/` - SPA (index.html, styles.css, app.js)
- `inventory/INVENTORY.md` - feature/screen inventory this build follows
