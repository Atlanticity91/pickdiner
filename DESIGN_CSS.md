# DESIGN_CSS.md: Exact CSS for the Pick Diner design

Instructions for the coding agent. Use this file to write the CSS so the app matches the approved mockups pixel for pixel. It complements `AGENTS.md` (what to build) with exact styling values (how it must look).

Reference mockups: https://claude.ai/artifact/MasG3umHHE9D7H2Q7mWDa9 (7 screens, each 390 x 844). If you cannot open it, this file contains every value you need. **Do not guess or "improve" values. If something is not listed here, ask.**

## 1. How to use this file

- The mockups are drawn on a fixed 390 x 844 canvas with absolute positions. The real app must be **responsive**: translate those absolute positions into normal flow layout (flex and grid), keep the same sizes, gaps and colours, and use fixed positioning only for the bottom nav and bottom action bars.
- Sizes below are in `px` for design fidelity. Convert font sizes to `rem` (`16px = 1rem`) so user font scaling works. Keep spacing and radii in `px`.
- Put all colours in CSS variables (section 2). Never write a hex colour inside a component file, except in the gradients listed in section 3.
- One CSS Module per component. Class names in `camelCase`. Shared rules go in `src/theme/global.css`.
- Light theme only. There is no dark mode in this design.
- Design width is 390px. The app must also look right from 360px to 430px wide. On wider screens centre the app in a 430px column.

## 2. Tokens (`src/theme/tokens.css`)

```css
:root {
  --bg: #FFF8F6;
  --card: #FFFFFF;
  --primary: #D6336C;
  --accent: #E8577D;
  --tint: #FDE3EA;
  --tint-text: #B3265A;
  --text: #2B2430;
  --text-soft: #4A3F48;   /* note text */
  --text-body: #5E5460;   /* descriptions */
  --muted: #6E6470;
  --border: #D9CFD3;
  --star-off: #C9BDC3;
  --track: #F3DCE3;
  --donut-track: #F8DCE4;
  --gold: #F5A524;
  --pin-off: #9A9097;

  --map-land: #F3EDE9;
  --map-water: #BFDDF2;
  --map-water-label: #4F7590;
  --map-park: #D6EBD3;
  --map-road: #FFFFFF;

  --radius-card: 20px;
  --radius-chip: 18px;
  --radius-btn: 22px;
  --radius-cta: 26px;
  --radius-sheet: 28px;
  --radius-tile: 14px;

  --shadow-card: 0 2px 12px rgba(120, 60, 80, 0.08);
  --shadow-chip: 0 1px 6px rgba(120, 60, 80, 0.08);
  --shadow-nav: 0 -4px 20px rgba(120, 60, 80, 0.1);
  --shadow-round: 0 2px 10px rgba(0, 0, 0, 0.12);

  --font: 'Plus Jakarta Sans', system-ui, sans-serif;
}
```

Tile gradients (always `linear-gradient(135deg, from, to)`). Pick one per restaurant from its id (`index = hash(id) % 6`):

| Name | From | To |
|---|---|---|
| A | `#F6A6B8` | `#E8577D` |
| B | `#FFD08A` | `#F08A24` |
| C | `#B9A6F0` | `#7A5AD6` |
| D | `#9EDBC0` | `#2FA27A` |
| E | `#9CC8F5` | `#3F7FD6` |
| F | `#F5B7A0` | `#D9573B` |

## 3. Global rules (`src/theme/global.css`)

```css
*, *::before, *::after { box-sizing: border-box; }
html, body, #root { height: 100%; }
body {
  margin: 0;
  font-family: var(--font);
  color: var(--text);
  background: var(--bg);
  -webkit-text-size-adjust: 100%;
}
h1, h2, p { margin: 0; }
button { font-family: inherit; }
input, textarea { font-family: inherit; font-size: 16px; }   /* 16px stops iOS zoom on focus */
.app { max-width: 430px; margin: 0 auto; min-height: 100dvh; position: relative; background: var(--bg); }
/* page content leaves room for the fixed bottom nav (84px) plus the safe area */
.pageWithNav { padding-bottom: calc(100px + env(safe-area-inset-bottom)); }
```

Font weights: 400 body, 600 chips and small labels, 700 buttons and section labels, 800 titles.

Text scale:

| Use | Size / weight |
|---|---|
| App title (Home) | 28px / 800 |
| Screen title | 24px / 800 (Gallery), 26px / 800 (Detail, Pick, Add note) |
| Result restaurant name | 24px / 800 |
| Box card title | 17px / 800 |
| Section label | 15px / 700 (forms), 16px / 700 (lists) |
| Body, descriptions | 14px / 400, line-height 1.5 to 1.55 |
| Meta text | 12px to 13px, `--muted` |
| Opening label | 20px / 800 |

## 4. Shared components

### Card
```css
.card { background: var(--card); border-radius: var(--radius-card); box-shadow: var(--shadow-card); }
```

### Chip (a `<button>`)
```css
.chip {
  height: 36px; padding: 0 16px; border: 0; border-radius: var(--radius-chip);
  background: var(--card); color: var(--muted);
  display: inline-flex; align-items: center;
  font-size: 13px; font-weight: 600; box-shadow: var(--shadow-chip);
}
.chip[aria-pressed='true'], .chip.on { background: var(--primary); color: #fff; }
.chipSquare { width: 100%; height: 44px; padding: 0; justify-content: center; }  /* district grid and "Any district" */
```
Non-interactive info chips (Bistro, €€, Dinner) use the same style as a `<span>`.

### Primary button and secondary button
```css
.btn {
  height: 44px; padding: 0 20px; border: 0; border-radius: var(--radius-btn);
  background: var(--primary); color: #fff; font-size: 14px; font-weight: 700;
}
.btnCta { height: 52px; border-radius: var(--radius-cta); font-size: 15px; }   /* full-width bottom buttons */
.btnSecondary { background: var(--tint); color: var(--tint-text); box-shadow: none; }
```
Minimum touch target 44px. Disabled: `opacity: 0.4; cursor: not-allowed`.

### Pill ("Done")
```css
.pill {
  display: inline-flex; align-items: center; height: 28px; padding: 0 12px;
  border-radius: 14px; background: var(--tint); color: var(--tint-text);
  font-size: 12px; font-weight: 700;
}
```

### Round icon button (back, share, close)
```css
.round {
  width: 44px; height: 44px; border: 0; border-radius: 50%;
  background: #fff; box-shadow: var(--shadow-round);
  display: flex; align-items: center; justify-content: center;
}
```
Icons: 24px, stroke `currentColor`, stroke-width 1.8, round caps and joins (lucide default with `strokeWidth={1.8}`).

### Tile (image or gradient placeholder)
```css
.tile { display: flex; align-items: center; justify-content: center; border-radius: var(--radius-tile); overflow: hidden; }
.tile::after {            /* plate icon, only on the gradient placeholder */
  content: ''; width: 46px; height: 46px; border-radius: 50%;
  border: 3px solid rgba(255, 255, 255, 0.9);
  background: radial-gradient(circle, rgba(255, 255, 255, 0.55) 38%, transparent 40%);
}
.tileBig::after { width: 130px; height: 130px; }      /* detail hero */
.tile img { width: 100%; height: 100%; object-fit: cover; }
.notDone { filter: grayscale(1); opacity: 0.8; }      /* applied to the tile */
```
Tile heights: Home recent 64px, Gallery card 112px, Map card 72px (square 72 x 72), result card 170px, detail hero 250px (radius 0).

### Check badge (Gallery card, top right of the card)
```css
.ck {
  position: absolute; top: 14px; right: 14px; width: 24px; height: 24px; border-radius: 50%;
  background: var(--accent); display: flex; align-items: center; justify-content: center;
}
.ckOff { background: #fff; border: 2px solid var(--border); }   /* empty circle, no icon */
```
Check icon: 14px, stroke `#fff`, width 3.5, path `M5 12l5 5 9-10`.

### Stars
Star path (24 x 24 viewBox): `M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z`, `stroke-width: 1.6`, `stroke-linejoin: round`.
- Filled: `fill: var(--gold); stroke: var(--gold)`.
- Empty: `fill: none; stroke: var(--star-off)`.
- Gap between stars: 2px. Sizes: 14px (in note cards), 24px (detail rating row), 40px (add-note input).

### Progress bar (Gallery)
Track 6px high, radius 3px, `--track`. Fill same height and radius, `--accent`, width = percentage.

### Item box
```css
.itemBox {
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #FF6B6B, #FFB347, #FFE66D, #5BD6A0, #4DA3FF, #B36BFF);
  box-shadow: 0 6px 14px rgba(120, 60, 80, 0.25), inset 0 0 0 3px rgba(255, 255, 255, 0.55);
  color: #fff; font-weight: 800; text-shadow: 0 2px 0 rgba(0, 0, 0, 0.2);
}
```
Sizes: Home card 84px (radius 20px, "?" 48px, rotate -6deg), Pick header 64px (radius 16px, "?" 38px, rotate -6deg), Opening screen 160px (radius 36px, "?" 96px, no rest rotation).

### Bottom nav
```css
.nav {
  position: fixed; left: 50%; transform: translateX(-50%); bottom: 0;
  width: 100%; max-width: 430px; height: calc(84px + env(safe-area-inset-bottom));
  padding: 12px 8px env(safe-area-inset-bottom);
  background: #fff; border-radius: 24px 24px 0 0; box-shadow: var(--shadow-nav);
  display: flex; justify-content: space-around; z-index: 5;
}
.navItem {
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  min-width: 64px; min-height: 44px; text-decoration: none;
  font-size: 11px; color: var(--muted);
}
.navItem.active { color: var(--primary); font-weight: 700; }
```
Order: Home, Gallery, Map, Settings. Icons 24px: home, grid of 4 squares, map pin, settings.

## 5. Screen specs

Every top-level screen: padding `32px 20px 0` (plus `env(safe-area-inset-top)` on top), background `--bg`.

### 5.1 Home
- **Header row:** flex, `align-items: center`, `gap: 10px`. Logo: 40px circle, `--accent`, white fork and knife icon 22px (stroke 2). Title: 28px / 800.
- **Tagline:** `margin: 8px 0 18px`, 14px, `--muted`.
- **Progress card:** `.card`, `padding: 18px`, flex, centred, `gap: 20px`.
  - Donut: 112px circle, `background: conic-gradient(var(--accent) 0 {pct}%, var(--donut-track) 0)`, inner circle 80px white, centred percentage 24px bold. (Use this CSS version of the ring. If you use SVG instead, the look must be the same.)
  - Stats: column, `gap: 14px`. Label 12px `--muted`, value 20px bold. Texts: "Restaurants done" with "12 / 40", and "Still to try" with "28".
- **Item box card:** `.card`, `margin-top: 14px`, `padding: 16px`, flex, centred, `gap: 16px`, `background: linear-gradient(135deg, #FFE3EA, #FFF0D6)`. Box 84px (`flex: none`, rotated -6deg). Title "Can't decide?" 17px / 800. Text 13px, `#5E5460`, `margin: 4px 0 10px`. Then the "Open the box" button.
- **Recently visited:** header row `margin: 20px 0 10px`, flex space-between: title 16px bold, "View all" link 13px / 700 `--tint-text`, no underline. Row of 3 mini cards: flex, `gap: 12px`, each `.card` with `flex: 1; padding: 6px`, tile 64px high, name 12px / 600 with `margin: 6px 2px 2px`.

### 5.2 Gallery
- **Title:** 24px / 800.
- **Search:** `.card`, `margin-top: 14px`, `height: 48px`, `border-radius: 24px`, `padding: 0 16px`, flex, centred, `gap: 10px`, 14px `--muted`. Search icon 24px at the left.
- **Progress line:** flex space-between, `margin: 16px 0 6px`, 13px: left bold ("12 / 40 done"), right `--muted` ("All arrondissements"). Then the progress bar.
- **Chips row:** flex, `gap: 8px`, `margin: 14px 0`. First chip active.
- **Grid:** `display: grid; grid-template-columns: 1fr 1fr; gap: 12px`.
- **Gallery card:** `.card`, `padding: 8px`, `position: relative`. Tile 112px high. Name: block, 14px bold, `margin-top: 8px`. Arrondissement: 12px `--muted`. Check badge on top (section 4).
- Not-done cards: apply `.notDone` to the tile only, and use the empty badge.

### 5.3 Restaurant details
No bottom nav. Page is a stack: hero then sheet.
- **Hero:** tile 250px high, `border-radius: 0`, big plate. Round buttons absolute: back at `top: 28px; left: 20px`, share at `top: 28px; right: 20px` (add the top safe-area inset).
- **Sheet:** `margin-top: -36px` (so it starts at 214px), `background: var(--bg)`, `border-radius: 28px 28px 0 0`, `padding: 22px 20px`, and bottom padding that clears the fixed action bar (about 110px).
- **Address line:** 13px `--muted` ("Paris 6e · address").
- **Title row:** flex space-between, centred, `margin: 6px 0 8px`. Title 26px / 800. Pill on the right.
- **Rating row:** flex, centred, `gap: 8px`: stars 24px, average "4.0" 14px bold, "· 2 visits" 13px `--muted`.
- **Info chips:** flex, `gap: 8px`, `margin: 14px 0 12px`.
- **Description:** 14px, line-height 1.5, `--text-body`.
- **Visit notes header:** flex space-between, centred, `margin-top: 18px`: "Visit notes" 16px bold, right text 13px `--muted`.
- **Note card:** `.card`, `padding: 14px`, `margin-top: 10px`. Top row: flex space-between centred, "Visit N · date" 13px bold, stars 14px. Text: 14px, line-height 1.5, `--text-soft`, `margin-top: 6px`.
- **Bottom action bar:** `position: fixed; bottom: 0`, max width 430px centred, `padding: 12px 20px calc(28px + env(safe-area-inset-bottom))`, flex, `gap: 10px`, background `--bg` with a soft top fade. Two buttons, each `flex: 1`, CTA size (52px, radius 26px, 15px): "View on map" secondary, "+ Add note" primary.

### 5.4 Add note
No bottom nav. Padding `32px 20px 0`.
- Close button `.round` (static position, X icon).
- Title "Add a note": 26px / 800, `margin-top: 18px`. Subtitle: 14px `--muted`, `margin: 6px 0 22px`.
- Section labels 15px bold. Spacing after each field: 20px.
- **Date field:** `.card`, flex space-between centred, `height: 52px`, `padding: 0 16px`, 14px, calendar icon at the right, `margin: 10px 0 20px`.
- **Rating card:** `.card`, `height: 72px`, flex centred, stars 40px, `margin: 10px 0 20px`.
- **Textarea:** width 100%, `height: 140px`, `border: 0`, `border-radius: 20px`, `background: #fff`, `padding: 16px`, 16px font, `resize: none`, `box-shadow: var(--shadow-card)`, placeholder colour `--muted`. `margin: 10px 0 16px`.
- **Tags:** flex wrap, `gap: 8px`. First one active by default in the mockup, but in the app none are active initially.
- **Save button:** fixed bottom, CTA size, `left/right: 20px`, `bottom: 28px` (+ safe area).

### 5.5 Map
No page padding. The map fills the screen behind everything.
- **Search bar:** absolute, `top: 32px; left: 20px; right: 20px`, `.card`, `height: 48px`, `border-radius: 24px`, `padding: 0 16px`, flex, `gap: 10px`, 14px `--muted`.
- **Chips:** absolute, `top: 94px; left: 20px`, flex, `gap: 8px`.
- **Selected card:** absolute, `left: 16px; right: 16px; bottom: 100px` (above the nav, plus safe area), `.card`, `padding: 10px`, flex, centred, `gap: 12px`, `z-index: 4`. Tile 72 x 72 (radius 14px). Middle: name 15px bold, meta 12px `--muted` with `margin-top: 2px`. "Details" button with `padding: 0 16px`.
- **Pin:** 24px wide circle (radius 12px) on a small triangle (14px wide, 16px tall), pointing at the location, with a 9px white dot in the circle. Colour `--accent` when done, `--pin-off` when not. The anchor is the tip of the triangle.
- **Basemap colours:** land `--map-land`, water `--map-water`, parks `--map-park`, roads `--map-road`, water label `--map-water-label` (11px / 600). Keep labels small and muted. Roads are about 7px wide at the default zoom.

### 5.5b Map style rules (MapLibre style overrides)
Start from the Protomaps light flavour, then override: background `--map-land`, water fill `--map-water`, park and wood fills `--map-park`, road lines white, building fills slightly darker than land (about `#EAE2DD`), label text colour `--muted`. Hide POI icons you do not need so the restaurant pins stay the focus.

### 5.6 Pick: choose type and district
No bottom nav. Padding `32px 20px 0`.
- Back `.round` (static).
- **Header:** flex space-between, centred, `margin: 18px 0 22px`. Left: title "Open the box" 26px / 800, subtitle 14px `--muted` with `margin-top: 6px`. Right: small item box 64px.
- **"Restaurant type":** label 15px bold, then chips wrap with `gap: 8px`, `margin: 10px 0 22px`.
- **"Paris district":** label 15px bold. "Any district" chip full width (`.chipSquare`), `margin: 10px 0 8px`. Then `display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px` with 20 square chips (44px high).
- **Hint:** fixed above the button, centred, 12px `--muted` (`bottom` about 92px plus safe area).
- **Button:** fixed bottom CTA "Open the box".

### 5.7 Pick: box opening and result
Full-screen, no nav. Background `linear-gradient(180deg, #FFE3EA, #FFF8F6 70%)`.
- Close button `.round` at `top: 28px; left: 20px`.
- Labels: absolute, `top: 104px`, full width, centred, 20px / 800. Two labels in the same place: "Opening the box…" then "Your next table is…".
- **Glow:** absolute 300px circle at `left: 45px; top: 180px`, `background: radial-gradient(circle, #FFC9D6 0, rgba(255, 201, 214, 0) 65%)`.
- **Box:** absolute `left: 115px; top: 250px` (centre of the 390px screen: use `left: 50%; transform` in the real layout), 160px, `border-radius: 36px`, "?" 96px.
- **Flash:** absolute 120px circle at the box centre, `background: radial-gradient(circle, #fff, rgba(255, 255, 255, 0) 70%)`.
- **Confetti:** 10 squares, 14px, `border-radius: 4px`, starting at the box centre. Offsets (`--x`, `--y`) and colours:

| # | --x | --y | colour |
|---|---|---|---|
| 1 | -130px | -170px | `#FF6B6B` |
| 2 | 120px | -180px | `#FFB347` |
| 3 | -150px | -20px | `#FFE66D` |
| 4 | 150px | -30px | `#5BD6A0` |
| 5 | -120px | 130px | `#4DA3FF` |
| 6 | 130px | 140px | `#B36BFF` |
| 7 | 0 | -210px | `#E8577D` |
| 8 | -60px | 170px | `#FFB347` |
| 9 | 60px | 175px | `#5BD6A0` |
| 10 | -170px | -110px | `#4DA3FF` |

- **Result card:** absolute, `left: 20px; right: 20px; top: 190px`, `.card`, `padding: 12px`. Tile 170px high (gradient F in the mockup, the real photo or colour gradient in the app, never greyscale). Info block `padding: 14px 6px 4px`: name 24px / 800, meta 14px `--muted` with `margin-top: 4px`. Buttons: flex, `gap: 10px`, `margin-top: 12px`, each `flex: 1`, default 44px size: "View details" primary, "Spin again" secondary.

Animation CSS (the loop in the mockup is 6s with `infinite`. In the app play it **once**, about 3.5s total, with the same step proportions, `animation-fill-mode: forwards`). Mockup version, for reference. Scale the percentages to the real duration, or keep 6s with `forwards` and no repeat if you prefer.

```css
@keyframes wob {
  0% { transform: rotate(0) scale(1); }
  4% { transform: rotate(-10deg) scale(1.04); }
  8% { transform: rotate(10deg) scale(1.04); }
  12% { transform: rotate(-10deg) scale(1.08); }
  16% { transform: rotate(10deg) scale(1.08); }
  20% { transform: rotate(-13deg) scale(1.14); }
  24% { transform: rotate(13deg) scale(1.14); }
  28% { transform: rotate(-13deg) scale(1.2); }
  32% { transform: rotate(0) scale(1.3); }
  37% { transform: scale(1.5); opacity: 1; }
  41% { transform: scale(0.2) rotate(40deg); opacity: 0; }
  100% { transform: scale(0.2); opacity: 0; }
}
@keyframes burst {
  0%, 36% { transform: translate(0, 0) scale(0); opacity: 0; }
  40% { opacity: 1; transform: translate(0, 0) scale(1); }
  60% { transform: translate(var(--x), var(--y)) scale(1.3) rotate(200deg); opacity: 1; }
  74%, 100% { transform: translate(var(--x), var(--y)) scale(0); opacity: 0; }
}
@keyframes flash {
  0%, 36% { opacity: 0; transform: scale(0.2); }
  40% { opacity: 0.95; transform: scale(1); }
  58%, 100% { opacity: 0; transform: scale(3); }
}
@keyframes rev {
  0%, 42% { opacity: 0; transform: translateY(70px) scale(0.9); }
  52% { opacity: 1; transform: translateY(-8px) scale(1.02); }
  56% { transform: translateY(0) scale(1); }
  92% { opacity: 1; transform: none; }
  98%, 100% { opacity: 0; transform: none; }   /* mockup loop only: remove this fade-out in the app so the card stays */
}
@keyframes l1 { 0%, 32% { opacity: 1; } 38%, 100% { opacity: 0; } }
@keyframes l2 { 0%, 44% { opacity: 0; } 50%, 92% { opacity: 1; } 98%, 100% { opacity: 0; } }  /* in the app, keep it at 1 after 50% */

@media (prefers-reduced-motion: reduce) {
  .box, .confetti, .flash, .labelOpening { animation: none; opacity: 0; }
  .labelResult, .resultCard { animation: none; opacity: 1; }
}
```
Animate only `transform` and `opacity`. Use `ease-out` for the confetti.

### 5.8 Settings
There is no mockup. Use only the shared components above: a `.card` per group, 16px bold group titles, rows 52px high with 14px text and 44px minimum tap height, destructive actions in `--primary`. Do not introduce new colours, radii or shadows.

## 6. States to implement (not drawn in the mockups)

Use the same tokens. Do not add new colours.
- **Pressed** buttons and chips: `transform: scale(0.97)` for 100ms.
- **Focus:** `:focus-visible { outline: 3px solid var(--primary); outline-offset: 2px; }`.
- **Disabled:** `opacity: 0.4`.
- **Empty states:** centred, 14px `--muted`, max width 280px, with an optional primary button.
- **Loading:** a skeleton card, `background: var(--track)`, same radius as the real card, with a gentle opacity pulse (respect reduced motion).
- **Error text:** 13px, colour `--primary`, placed under the field.

## 7. Checklist before finishing any screen

1. Open the screen at **390 x 844** and compare it with the mockup. Spacing, sizes and colours must match.
2. Check at **360 x 740** and **430 x 932**: nothing overlaps or clips, and the fixed bars clear the content.
3. Check with the browser font size at 130%.
4. No hex colour appears in a component file (only in `tokens.css`, the tile gradients, the item box gradient, the home box card gradient, the opening background, and the confetti colours).
5. Contrast: `--muted` on white is about 5.4:1, white on `--primary` about 4.9:1, `--tint-text` on `--tint` about 5.2:1. Do not use lighter text colours.
6. Test on an iPhone: bottom bars sit above the home indicator, and focusing an input does not zoom the page.
7. For visual checks, use Playwright to screenshot each route at 390 x 844 and compare it side by side with the mockup. Fix differences before moving on.
