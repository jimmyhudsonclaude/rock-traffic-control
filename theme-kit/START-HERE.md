# Rock Traffic Control: Theme Starter Kit

Rock Traffic Control is the calendar on two TVs in the Administrative Pastor's office at The Rock (Jonesboro, Arkansas). The TVs are mounted **one above the other**, both 16:9, and run a web page full screen. This kit lets you design a new **theme** (a new look) for both TVs that drops straight into the real site.

**The short version:** copy the `my-theme` folder, write CSS for the page parts already listed in `my-theme/theme.css`, add artwork, and check your work in `preview/wall.html`. Don't change the HTML.

## What's in the kit

| File or folder | What it is |
|---|---|
| `preview/tv1.html` | The real TV 1 page (top TV) with fake events: this week and next, clock, weather, Today and Tomorrow |
| `preview/tv2.html` | The real TV 2 page (bottom TV): the four weeks after that, plus the core values footer |
| `preview/wall.html` | Both TVs stacked like the office wall. Use this to check artwork lines up where the screens meet |
| `my-theme/theme.css` | **Your starting file.** Every page part is already listed with a comment |
| `my-theme/THEME-NOTES.md` | Fill this in: name, description, and a few choices |
| `site/tv.css` | The base styles every theme sits on top of. Read it, don't edit it |
| `example-pixel-shire/` | A finished theme that's live now (landscape across both TVs plus an animated character). Copy its patterns |
| `screenshots/` | How the samples look in Original and Pixel Shire |

## How to preview

Open `preview/wall.html` in a browser. The links at the top switch between your theme, the Pixel Shire example, and the Original look. For a theme folder with another name, add `?theme=folder-name` to the address. Size a single TV page to 1920 × 1080 (or full screen) to see it at real size.

(Some browsers block local files from loading each other. If the page looks unstyled, run `python3 -m http.server` in the kit folder and open `http://localhost:8000/preview/wall.html`.)

## Rules for a theme that drops in

1. **One folder per theme.** Copy `my-theme`, rename the folder to a short id (lowercase with dashes, like `harvest-barn`), and change every `my-theme` inside its files to that id.
2. **Only CSS (plus an optional `theme.js`).** Every rule starts with `body.theme-<id>`. Don't edit the HTML pages or `tv.css`. Need an element that doesn't exist? Describe it in THEME-NOTES.md and it can be added.
3. **Use the real class names.** They're all listed in `my-theme/theme.css`: `.cell` is a day box, `.ev` is an event, `.bar` is a multi-day bar, `.sday` is a Today or Tomorrow panel, and so on. A preview with made-up names has to be translated by hand.
4. **Size everything in `rem`.** On the TVs, `1rem` = 1% of the screen width, so one file fits 1080p and 4K. Nothing may scroll or spill off the screen.
5. **Keep event colors.** Each event carries its Planning Center color as `--c` (plus faded versions `--c18`, `--c22`, `--c45`, `--c55`). Show it somewhere: a stripe, a dot, or a tint.
6. **Readable from across the room.** People read this from 10 to 15 feet away. Put text on solid or see-through panels with strong contrast, never straight on busy art.
7. **Design every state.** The samples include all of them, so check each one: a packed day, a multi-day bar ("Office Closed"), flagged events (yellow flag), faint routine events, the Ongoing strip, the Up next box, an empty Today panel, long event names, and past days.
8. **Original artwork only.** No characters, logos, or images from movies, games, or brands.

## Artwork

- **One picture across both TVs:** 3840 × 4320 pixels (16:18). TV 1 shows the top half and TV 2 the bottom half. See how `example-pixel-shire/theme.css` does it with `background-size: auto 200vh` and `body.screen-1` / `body.screen-2`.
- **A separate picture for each TV:** 3840 × 2160 each.
- PNG for pixel art or flat art; high-quality JPG for painted or photographic art. Keep the whole theme under about 4 MB.
- Remember the calendar covers most of each screen. Put the main subject where it will show, or accept that it shows faintly through see-through cells.
- Separate files in the theme folder. Don't embed images inside HTML.

## Motion (optional): theme.js

A theme can add movement, like Samwise in Pixel Shire. Copy the pattern from `example-pixel-shire/theme.js`:

```js
RTC_THEMES.hooks['<id>'] = {
  afterRender(ctx) { /* runs after every redraw: ctx.app, ctx.screen (1 or 2), ctx.preview */ },
  stop() { /* theme switched off: remove everything you added, clear timers */ }
};
```

- The calendar is redrawn every 5 minutes and at midnight, which replaces everything inside `#app`. Put moving pieces in `document.body` (position: fixed), not inside `#app`.
- Respect `prefers-reduced-motion`. Hide moving pieces when `body.slides-on` is set (the photo slideshow).
- The two TVs are separate browsers. To make them take turns, use the clock (see `SLOT_MS` in the example).
- The TVs run on small Android TV boxes. Animate only `transform` and `opacity`. Skip blur effects, video backgrounds, and heavy particle effects.
- Sprites: transparent PNG, one file per pose or a sprite sheet, with a note on the size and frames.

## What to hand back

A ZIP with one folder per theme. Each folder has:

1. `theme.css`
2. `theme.js`, only if it moves
3. Artwork files
4. `THEME-NOTES.md`, filled in
5. Optional: screenshots of `wall.html` showing the theme

Only include the approved design. No alternate color schemes or preview buttons.
