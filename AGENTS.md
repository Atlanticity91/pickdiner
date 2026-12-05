# AGENTS.md: Pick Diner (React + Vite PWA)

Instructions for the coding agent (opencode) building this app. Read this whole file before writing code, then work through the milestones in order.

## 1. What we are building

**Pick Diner** is a personal restaurant-challenge app for Paris. The user has a list of restaurants to try (target: 40). Each restaurant starts "not done" (shown in black and white). After a visit, the user marks it done, rates it with stars and leaves a note. Visiting the same restaurant again adds another note, so the notes build a history for the user's future self. A Mario Kart-style item box picks the next restaurant at random from the ones not yet done.

Delivery: a **Progressive Web App (PWA)**. No app store, no install step. People open a link, and on iPhone use Safari > Share > Add to Home Screen, on Android Chrome > Install app. It must work on iPhone (Safari) and Android (Chrome), portrait, phone-first.

Data: **local-first**. Everything is stored on the device in IndexedDB. No backend and no accounts in the first version. Each person has their own list. An optional sync milestone exists at the end (section 10), but do not start it without the user's approval.

Visual reference: 7 mockup screens at https://claude.ai/artifact/MasG3umHHE9D7H2Q7mWDa9 (if you cannot open it, everything you need is written in this file, so follow this file).

## 2. Tech stack (use exactly this unless told otherwise)

- Vite, React 18 or newer, TypeScript in `strict` mode
- Routing: `react-router-dom` with `HashRouter` (works on any static host without server rewrites)
- Storage: Dexie (IndexedDB) with `dexie-react-hooks` (`useLiveQuery`)
- Validation of imported files: Zod
- PWA: `vite-plugin-pwa` (Workbox, `generateSW`)
- Map: MapLibre GL JS (`maplibre-gl`) with the `pmtiles` package and the Protomaps basemap style (`@protomaps/basemaps`; older versions were called `protomaps-themes-base`, so check the current package name and API in the Protomaps docs before coding). No React wrapper: write one `MapView` component with `useRef` and `useEffect`.
- Icons: `lucide-react`
- Fonts: `@fontsource/plus-jakarta-sans` (weights 400, 600, 700, 800), bundled so it works offline
- Dates: `date-fns`
- Styling: plain CSS with CSS variables for tokens, one CSS Module per component. No UI framework, no Tailwind.
- Tests: Vitest, React Testing Library, `fake-indexeddb`
- Lint and format: ESLint and Prettier

Ask before adding any dependency that is not in this list.

**Map:** the map uses a self-hosted extract of Paris (`public/map/paris.pmtiles`). There is no tile provider, no API key and no account, and it can work offline. Details are in section 6.5.

## 3. Commands

```bash
npm create vite@latest pickdiner -- --template react-ts   # only if the repo is empty
npm install
npm run dev -- --host     # dev server, reachable from a phone on the same Wi-Fi
npm run build             # production build in dist/
npm run preview           # serve the production build locally
npm run typecheck         # tsc --noEmit (add this script)
npm run lint
npm test                  # vitest run
bash scripts/extract-paris-tiles.sh   # one-time: builds public/map/paris.pmtiles (needs the pmtiles CLI)
```

Before saying any task is finished, `typecheck`, `lint`, `test` and `build` must all pass.

Note: service workers need HTTPS (or localhost). To test the PWA install and offline behaviour on a real phone, test on a deployed preview (see section 12), not on the LAN dev URL.

## 4. Project structure

```
index.html                    # viewport-fit=cover, theme-color, iOS meta tags
public/                       # icons: 192, 512, maskable-512, apple-touch-icon (180)
  map/                        # paris.pmtiles, glyphs/ (font PBFs), sprites/ (if the style uses them)
scripts/                      # extract-paris-tiles.sh
vite.config.ts                # includes VitePWA config and manifest
src/
  main.tsx  App.tsx           # providers, HashRouter, routes
  routes/                     # Home, Gallery, Map, Settings, RestaurantDetail, AddNote, Pick, PickResult
  components/                 # Card, Chip, Button, StarRating, ProgressRing, Tile, ItemBox, BottomNav, ...
  features/
    pick/                     # pickRestaurant.ts (pure logic), BoxOpening.tsx, box.css
    backup/                   # exportData.ts, importData.ts (Zod schema)
  db/                         # db.ts (Dexie), queries.ts, seed.ts
  theme/                      # tokens.css, global.css
  strings.ts                  # all UI text
  types.ts
  utils/                      # image resize, dates, share
tests/
```

Keep route components thin. Put logic in `features/`, `db/` and `utils/`, and UI in `components/`.

## 5. Design tokens (from the mockups)

Put these in `src/theme/tokens.css` as CSS variables. Never hard-code a colour in a component.

| Variable | Value | Use |
|---|---|---|
| `--bg` | `#FFF8F6` | page background |
| `--card` | `#FFFFFF` | cards, search bar |
| `--primary` | `#D6336C` | primary buttons, active nav, active chips |
| `--accent` | `#E8577D` | progress fill, done pins, check badges |
| `--tint` | `#FDE3EA` | pills, note callouts, secondary buttons |
| `--tint-text` | `#B3265A` | text on `--tint` |
| `--text` | `#2B2430` | main text |
| `--muted` | `#6E6470` | secondary text |
| `--border` | `#D9CFD3` | empty check circle, inactive stars |
| `--track` | `#F3DCE3` | progress track |
| `--gold` | `#F5A524` | filled stars |
| `--pin-off` | `#9A9097` | not-done map pins |

- Font: Plus Jakarta Sans. Titles 800, section labels 700, buttons 700, body 400, chips 600. Sizes: app title 28px, screen titles 24 to 26px, section labels 15 to 16px, body 14px, small text 12 to 13px. Write sizes in `rem` so user font scaling works.
- Radii: card 20px, chip 18px (height 36px), button 22px (full-width CTAs 52px high with 26px radius), bottom sheet top 28px, small tile 14px.
- Card shadow: `0 2px 12px rgba(120, 60, 80, 0.08)`.
- Minimum touch target: 44x44px.
- Item box gradient (135deg): `#FF6B6B, #FFB347, #FFE66D, #5BD6A0, #4DA3FF, #B36BFF`. It has a 3px inset white border at about 55% opacity, a soft drop shadow, and a white bold "?" with a small dark text shadow. The box is rotated -6deg at rest.
- Restaurant photos: the mockups use gradient placeholders. In the app, show the restaurant's photo and fall back to a gradient tile with a plate icon (a white ring with a translucent white centre) when there is none. Provide six preset gradients and choose one from the restaurant's id.

**Layout rules for PWA:**
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`
- Respect safe areas with `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`: the bottom nav and fixed bottom buttons add the bottom inset to their padding.
- Use `100dvh` rather than `100vh`.
- On wide screens (desktop), centre the app in a column with `max-width: 430px`.
- Prevent text size inflation and accidental zoom on inputs: input font size must be at least 16px.

## 6. Screens

All screens use `--bg` as background. The bottom nav has, in order: **Home, Gallery, Map, Settings**. It is white, 84px high plus the safe area, top radius 24px, and the active item uses `--primary` with a bold label. The detail, add-note and pick screens are not top-level and do **not** show the bottom nav.

### 6.1 Home (`/`)
- Header: round pink logo (fork and knife icon), title "Pick Diner", tagline "Eat your way through Paris, one table at a time."
- Progress card: donut ring (`ProgressRing`, an SVG circle with `stroke-dasharray`) showing the percentage done, with "Restaurants done X / Y" and "Still to try N".
- Item box card (gradient background `#FFE3EA` to `#FFF0D6`): the tilted rainbow box, the title "Can't decide?", the text "Open the box and let fate pick your next table.", and an "Open the box" button that goes to `/pick`.
- "Recently visited": a row of the last 3 visited restaurants (tile and name) and a "View all" link to Gallery filtered to Done.

### 6.2 Gallery (`/gallery`)
- Title, search bar ("Search restaurants or arrondissement"), progress line "X / Y done" with a progress bar, and filter chips: All, Done, To try. Keep the filter and search in the URL query string so back navigation restores them.
- 2-column grid of cards: image tile, name, "Paris 6e".
- **Done restaurants are in colour with a pink check badge (top right). Not-done restaurants are in black and white with an empty circle badge.** Use CSS `filter: grayscale(1)` and `opacity: 0.8` on the image of not-done restaurants.
- A "+" button in the header opens an "Add restaurant" form (see section 7).
- Tapping a card opens the details screen.

### 6.3 Restaurant details (`/restaurant/:id`)
- Hero image (250px high) with round back and share buttons over it. A sheet with 28px top radius overlaps the bottom of the hero.
- Sheet: "Paris 6e · address", name, a "Done" pill (only if visited), a 5-star row with the average (one decimal) and "N visits", chips (cuisine, price as €/€€/€€€, meal), a short description.
- **Visit notes** section: one card per visit, newest first. Each card shows "Visit N · date", that visit's stars and the note text. If there are no visits, show an empty state ("No visits yet. Add your first note after you go.").
- Bottom bar (fixed): "View on map" (secondary) goes to `/map?focus=:id`, and "+ Add note" (primary) goes to `/restaurant/:id/note`. The sheet content scrolls, the bar stays fixed.
- Share uses `navigator.share` (name and address) when available, and copies the text to the clipboard otherwise, with a small confirmation message.

### 6.4 Add note (`/restaurant/:id/note`)
- Close button, title "Add a note", subtitle "name · Paris Ne".
- Visit date field (`<input type="date">`, defaults to today).
- Rating: 5 large tappable stars (40px), required. Implement as a radio group (`role="radiogroup"`) so it works with keyboard and screen readers. Tapping the same star again does not clear it.
- Text area "Note for future you" (placeholder "What to order, what to avoid, who to bring…"). The note text is optional.
- Tag chips (multi-select): Would go again, Book ahead, Good for groups, Skip next time.
- "Save note" button, disabled until a rating is set. Saving adds a `Visit`, which also makes the restaurant done. Then go back.

### 6.5 Map (`/map`)

**Basemap (offline-capable, no key):**
- Use MapLibre GL JS. Register the PMTiles protocol once at startup: `maplibregl.addProtocol("pmtiles", new Protocol().tile)`.
- The vector tile source points to `pmtiles://` plus the absolute URL of the Paris file. Build that URL from `import.meta.env.BASE_URL` (default `map/paris.pmtiles`), or from `VITE_MAP_URL` when the file is hosted elsewhere (that host must allow CORS and HTTP range requests).
- Style: Protomaps basemap layers (light flavour), recoloured to match the mockups: land `#F3EDE9`, water `#BFDDF2`, parks `#D6EBD3`, roads white. Keep labels small and muted.
- **Glyphs and sprites must be served locally** from `public/map/` (the glyph PBF files for the font stack the style uses, and the sprite files if the style uses them). Do not leave remote glyph or sprite URLs in the style, or labels and icons will disappear offline.
- Initial view: longitude 2.3522, latitude 48.8566, zoom 12. Set `maxBounds` to the extract's bounding box plus a small margin, `minZoom` 10, and `maxZoom` 17 (the extract stops at zoom 14, MapLibre scales the tiles beyond that, so the map does not go blank when zooming in).
- Show the attribution "© OpenStreetMap contributors · Protomaps" with MapLibre's attribution control.

**Map data file:**
- Create `scripts/extract-paris-tiles.sh`. It uses the `pmtiles` CLI (a single binary from the go-pmtiles GitHub releases):
  ```bash
  # Pick a recent daily build at https://maps.protomaps.com/builds (the date changes daily)
  pmtiles extract https://build.protomaps.com/YYYYMMDD.pmtiles public/map/paris.pmtiles \
    --bbox=2.20,48.80,2.50,48.92 --maxzoom=14
  ```
  Run it with `--dry-run` first to see the size. Aim for under about 30 MB. If it is bigger, lower `--maxzoom`. The bounding box is approximate: check it in the viewer at maps.protomaps.com, and widen it if the user's restaurants are outside it.
- If you cannot download the file yourself, do not fake one. Write the script, and tell the user the exact command to run.
- Check the hosting provider's single-file size limit before committing the file. If the file is too big, host it on object storage and set `VITE_MAP_URL`.

**Pins and interaction:**
- Markers for every restaurant that has coordinates, using `maplibregl.Marker` with a custom HTML element styled with CSS: `--accent` pin when done, `--pin-off` grey pin when not done (circle on a small triangle with a white centre dot).
- Floating search bar on top and filter chips (All, Done, To try) under it.
- Tapping a marker shows a bottom card (tile, name, "Paris 6e · cuisine · price", "Details" button).
- When opened with `?focus=:id`, centre on that restaurant and select it.
- Restaurants with no coordinates are not shown on the map.
- The "Add restaurant" form reuses the same `MapView` component in a small size, where the user taps to place the pin.

**Offline behaviour:**
- Everything the map needs (the Paris file, glyphs, sprites) is same-origin, so it can be cached.
- If the Paris file fails to load (offline and not cached), show a short message ("The map isn't available offline yet. Download it in Settings when you have a connection") and keep a plain list of restaurants usable.

### 6.6 Pick: choose type and district (`/pick`)
- Title "Open the box", subtitle "Tell the box what you're craving.", small tilted box on the right.
- "Restaurant type": multi-select chips built from the cuisine types in the data, plus an "Any type" chip. "Any type" and specific types are mutually exclusive.
- "Paris district": an "Any district" full-width chip (default selected), then chips 1er to 20e in a 5-column grid. Single select.
- Note: "Picks from the N restaurants you haven't tried yet." (live count for the current filters).
- "Open the box" button goes to `/pick/result` with the filters. If no restaurant matches, do not navigate and show the empty state in section 6.7.

### 6.7 Pick: box opening and result (`/pick/result`)
- Run `pickRestaurant(...)` once when the screen opens (and again on "Spin again").
- Play the animation (section 8), then show the result card: the picked restaurant's image (in colour), name, "Paris Ne · cuisine · price", and two buttons: "View details" (primary) and "Spin again" (secondary).
- Empty state (no match): a friendly message ("Nothing left to try with these filters") and a "Change filters" button that goes back.

### 6.8 Settings (`/settings`)
No mockup exists. Keep it minimal and follow the tokens:
- "Export data" (downloads or shares a JSON file) and "Import data" (file input, validated with Zod, asks whether to merge or replace).
- "Last backup: date", with a reminder banner if there was no backup for more than 30 days and the user has at least one visit.
- "Reset progress" (confirmation dialog, deletes all visits).
- Offline map: shows "Available offline" or a "Download for offline use (XX MB)" button. The download fetches the whole Paris file and stores it in Cache Storage so the service worker can serve it with no connection. Show progress, and handle failure with a retry.
- Install help: on iOS Safari when not installed, show the steps "Share > Add to Home Screen". Detect standalone mode with `navigator.standalone` or `matchMedia('(display-mode: standalone)')`.
- App version.
Do not add other features.

## 7. Data model and persistence

```ts
type Restaurant = {
  id: string;                       // crypto.randomUUID()
  name: string;
  arrondissement: number;           // 1 to 20
  cuisines: string[];               // e.g. ["Bistro"]
  priceLevel: 1 | 2 | 3;            // shown as €, €€, €€€
  address?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  photo?: Blob;                     // resized image stored in IndexedDB
  createdAt: number;
  updatedAt: number;
};

type Visit = {
  id: string;
  restaurantId: string;
  date: string;                     // YYYY-MM-DD
  rating: 1 | 2 | 3 | 4 | 5;
  note?: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
};
```

Dexie tables: `restaurants` (indexed by `id`, `arrondissement`) and `visits` (indexed by `id`, `restaurantId`, `date`). Use UUID string ids and `updatedAt` on every record so a later sync is possible.

Rules:
- A restaurant is **done** if it has at least one visit. Never store a separate "done" flag.
- Average rating is the mean of that restaurant's visit ratings, shown with one decimal.
- Overall progress is done restaurants divided by total restaurants.
- Use Dexie's versioned schema and write a proper `upgrade` function when the schema changes. Never delete the database to fix a schema problem.
- Call `navigator.storage.persist()` after the first save to ask the browser not to evict the data.
- The user adds and edits restaurants themselves. The "Add restaurant" form has fields for name, arrondissement, cuisines, price, address, photo (`<input type="file" accept="image/*">`) and location. Resize photos to at most 1280px on the longest side and compress them (canvas, JPEG or WebP) before saving. For location, show a small map (the same `MapView` component) where the user taps to place the pin (this stores latitude and longitude).
- **Seed data:** `seed.ts` contains a few clearly marked sample entries (names prefixed "Sample") loaded only in development (`import.meta.env.DEV`), so the UI is not empty during development. Do not invent real addresses, coordinates or descriptions for real restaurants. Use `// TODO` placeholders. The user will enter their own list.
- **Export format:** `{ version: 1, exportedAt, restaurants: [...], visits: [...] }` with photos as base64 data URLs. Validate on import with a Zod schema and reject invalid files with a clear message.

## 8. Item box animation spec

Implement in `features/pick/BoxOpening.tsx` with CSS keyframes (or the Web Animations API). Animate only `transform` and `opacity`. Total about 3.5 seconds, played once when the result screen opens, and again on "Spin again".

1. **Wobble (0 to 1.9s):** the box rotates left and right, with the angle growing from about 10deg to 13deg (about 8 swings), and scales from 1 to 1.2. Label above: "Opening the box…".
2. **Settle and pop (1.9s to 2.2s):** rotation returns to 0, scale rises to 1.3 and then 1.5.
3. **Burst (2.2s to 2.5s):** the box shrinks to 0.2 scale and fades out. At the same moment a white radial flash expands (scale 0.2 to 3, fading out) and 10 small rounded squares (14px, colours from the item box gradient) fly outward from the box centre to preset offsets (set with CSS variables `--x` and `--y`) while rotating about 200deg, then shrink and fade.
4. **Reveal (2.5s to 3.4s):** the label changes to "Your next table is…". The result card slides up from 70px below with a slight overshoot (use a spring-like `cubic-bezier`) and fades in.
5. Optional: call `navigator.vibrate?.(20)` at the burst. This is not supported on iPhone, so never rely on it.

Reduced motion: under `@media (prefers-reduced-motion: reduce)`, skip steps 1 to 3 and show the result card immediately.

## 9. Pick logic (`features/pick/pickRestaurant.ts`)

Pure function, fully unit-tested:

```ts
pickRestaurant(
  restaurants: Restaurant[],
  visits: Visit[],
  filters: { cuisines: string[]; district: number | null }, // [] = any type, null = any district
  options?: { excludeId?: string; random?: () => number },
): Restaurant | null
```

- Candidates are restaurants that are not done.
- Apply the cuisine filter (any of the selected cuisines) and the district filter.
- Return a uniformly random candidate, or `null` if there are none.
- If `excludeId` is set, drop that restaurant from the candidates unless it is the only one left.
- Accept the `random` option so tests can pass a deterministic function.

## 10. Milestones

Complete in order. After each one, make sure the app builds and runs, then commit.

1. **Foundation:** Vite project, TypeScript strict, tokens, bundled font, HashRouter, bottom nav with 4 empty screens, safe-area handling, PWA manifest and icons (no offline behaviour yet).
2. **Data:** Dexie schema, queries, seed data (dev only), selectors (done, progress, average rating), unit tests.
3. **Home and Gallery:** progress ring, item box component, recently visited, gallery grid with the black-and-white state, filters and search, "Add restaurant" form with photo resize and tap-to-place location.
4. **Details and notes:** details screen, add-note screen, multiple visits, average rating, share, empty states.
5. **Map:** `scripts/extract-paris-tiles.sh` and the local Paris file, MapLibre map with Protomaps style, local glyphs and sprites, pins coloured by status, selected-restaurant card, focus from details, offline message.
6. **Pick flow:** filter screen, `pickRestaurant` with tests, box animation, result screen, empty state.
7. **Settings, PWA and deploy:** settings screen with export and import, backup reminder, install help, service worker with offline app shell (precache the build, add a Workbox `CacheFirst` route with the `workbox-range-requests` plugin for the Paris file, so the "Download for offline use" button in Settings makes the map work with no connection; test it in the browser's offline mode and with airplane mode on a real phone), accessibility pass, final lint and tests, deploy config (section 12).
8. **Optional sync (only if the user asks):** see below.

**Milestone 8, optional sync with Supabase.** Do not start without the user's approval. Plan: Supabase Auth with email magic links, tables that mirror `restaurants` and `visits` with a `user_id` column and Row Level Security (`user_id = auth.uid()`), photos in Supabase Storage, last-write-wins sync using `updatedAt`, and the local database stays the source for the UI so the app still works offline. Use `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from environment variables. Never put a service-role key in the client.

## 11. Quality rules

- TypeScript `strict`, no `any`, no `@ts-ignore` without a comment explaining why.
- Use semantic HTML: real `<button>`, `<a>`, `<label>` and `<nav>`. Every icon-only button has an `aria-label`. Chips that toggle use `aria-pressed`. Show a visible `:focus-visible` outline.
- Text and background pairs from the tokens must keep a contrast ratio of at least 4.5:1.
- Support small phones (width 360px) and large phones, and text scaled to 130% without clipping. Use flexible layouts, not fixed screen heights.
- All UI text lives in `src/strings.ts` (English), never hard-coded in components.
- No network calls at all in the first version (the map is self-hosted). The app, including the map once downloaded for offline use, must work fully offline once loaded.
- Handle storage errors (quota exceeded, private mode) with a visible message, not a silent failure.
- Write unit tests for the selectors, the pick logic and the import validation. Add a render test for the Gallery's done versus not-done state, and a test that the "Save note" button is disabled without a rating.
- Check Lighthouse (PWA and accessibility) on the production build and fix any errors it reports.
- Manually verify on iPhone Safari (installed to the Home Screen) and Android Chrome before calling a milestone done where the user can test.

## 12. Deployment (static hosting)

- Build with `npm run build` and deploy the `dist/` folder to a static host over HTTPS (Cloudflare Pages, Netlify or GitHub Pages). Ask the user which host to use.
- If the host serves the app from a sub-path (GitHub Pages), set Vite's `base` accordingly and make sure the manifest `start_url` and `scope` match. HashRouter avoids server rewrite rules.
- Sharing with friends is just sending the URL. On iPhone they open it in Safari and use Share > Add to Home Screen. On Android they use Chrome > Install app.
- New versions: the service worker should update on the next launch and show a small "Update available, reload" prompt (use `registerType: 'prompt'`), never replace the app silently in the middle of a session.

## 13. Do not

- Do not invent real restaurant names, addresses or reviews as if they were real data.
- Do not add a backend, analytics, ads or accounts unless milestone 8 is approved.
- Do not use a paid or key-based map tile provider without asking.
- Do not commit API keys or `.env` files with secrets. Keep a `.env.example` with variable names only.
- Do not change the design tokens or screen layouts without asking.
- Do not skip tests, lint or the build to finish faster.
- Do not rewrite unrelated files while working on a milestone.
