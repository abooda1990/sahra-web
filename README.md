# Sahra

A web video player for movies and series, built with React and TypeScript on top of a Go
streaming backend (a separate, private project). It works in Arabic and English, on desktop,
phones and TVs.

> A learning project: I write the code myself to learn React, TypeScript and Go.

## Stack

- React 19 + TypeScript (strict)
- Vite
- ESLint
- No UI or state library: plain React hooks and CSS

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
- [x] Seasons and episodes in a column next to the details
- [x] The next episode plays by itself, across seasons
- [x] Resume, "Next episode" after a finished one, a finished series leaves Continue watching

**Arabic and English**

- [x] Every text in both languages; the choice is saved, the browser language is the default
- [x] Typed translations: a key missing in one language fails the build
- [x] Full right-to-left layout with CSS logical properties; the seek bar stays left-to-right,
      as playback controls do in RTL apps

**Phones and TVs**

- [x] Side menu on desktop, bottom bar on phones, larger sizes for big TV screens
- [x] Arrow-key navigation for keyboards and TV remotes; Back returns to the same row and poster
- [x] iPhone: inline playback, fullscreen through the video element, and HLS for files Safari
      cannot play
- [x] A broken stream restarts by itself from the same second

## How it fits together

```
browser (this app)  ->  Go server  ->  media provider
                         - one shared connection per stream
                         - genres and posters from TMDB, cached
                         - ffmpeg: remux to fragmented MP4, or HLS for Safari
```

The app only talks to its own server; it holds no stream links or accounts.

## Project layout

| File | What it does |
|---|---|
| `api.ts` | All server calls and the stream URL for each browser |
| `i18n.ts` | Translations and the `useT` hook |
| `Player.tsx` | Video player: own seek bar, resume, fullscreen, recovery |
| `Home.tsx`, `SeriesHome.tsx` | Hero and rows for movies and series |
| `Row.tsx`, `Grid.tsx` | Scrolling row and the "See all" grid (generic `Grid<T>`) |
| `copies.ts`, `title.ts` | Clean titles and group duplicate copies |
| `progress.ts`, `episodes.ts` | Continue watching and the next episode |
| `useSpatialNav.ts` | Arrow-key navigation for TV remotes |

## Run it

```bash
npm install
npm run dev
```

The dev server forwards API requests to the backend at `http://localhost:3000`
(see `vite.config.ts`). `npm run build` writes `dist/`, which the Go server serves at `/app/`.
