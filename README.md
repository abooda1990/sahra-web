# Sahra

A web video player for movies and series, built with React and TypeScript on top of a Go
streaming backend (a separate, private project).

> Work in progress. A learning project: I write the code myself to learn React, TypeScript and Go.

## Stack

- React 19 + TypeScript
- Vite
- ESLint

## Features

**Home**

- [x] Hero with the newest titles: zooming backdrops that fade into each other, and a muted
      YouTube trailer when there is one (IFrame Player API; it stops when scrolled away or on
      the other tab, and respects "reduce motion")
- [x] Rows by genre (TMDB), the provider's categories as a fallback; one genre per title
- [x] Duplicate copies (`AR:`, `EN:`, `Multi-Sub`...) grouped into one title, the best copy shown
- [x] Search by name, newest first, "See all" grid that loads 40 at a time
- [x] Posters from TMDB when the provider has none (found once by the server, then cached)

**Movies**

- [x] Details and video player; mp4 plays directly, other files are remuxed by the server
- [x] Seeking in any file (own seek bar for remuxed files)
- [x] Continue watching from where you stopped (saved in `localStorage`)

**Series**

- [x] Rows by genre, category or year; genres and start year from TMDB
- [x] Seasons and episodes, the next episode plays by itself, across seasons
- [x] Resume, "Next episode" after a finished one, a finished series leaves Continue watching

**Next**

- [ ] Live channels (mpegts.js)
- [ ] Arabic and English (RTL)
- [ ] Mobile layout

## How it fits together

```
browser (this app)  ->  Go server  ->  IPTV provider
                         - one shared connection per stream
                         - genres and posters from TMDB, cached
                         - ffmpeg remux for files a browser cannot play
```

The app only talks to its own server; it holds no stream links or accounts.

## Run it

```bash
npm install
npm run dev
```

The dev server forwards API requests to the backend at `http://localhost:3000`
(see `vite.config.ts`).
