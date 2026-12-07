# Theme notes

- **Theme id** — `orbital-hangar`
- **Name** — Orbital Hangar
- **Description** — An open orbital hangar with a single shuttle, a clean two-tier silhouette, and Samwise in an orange pilot vest.
- **Sundays** — Use Original for the Sunday-morning screen. The supplied weekday kit does not include that layout.
- **Title** — Rock Traffic Control text title. The site's uploaded banner can still render when configured.
- **Font** — Built-in system sans-serif.
- **Artwork** — `landscape.png` is one 3840 × 4320 landscape at the required 8:9 ratio. TV 1 shows the upper half and TV 2 the lower half. `samwise.png` is a 24 × 24 transparent, single-pose sprite. The original pixel art was cropped to the shared aspect and enlarged with nearest-neighbor scaling.
- **Motion** — Samwise briefly traces a glowing blue energy-blade sweep beside the event. The TVs alternate on seven-second clock slots, so each display gets one visit about every 14 seconds. The actor lives outside the calendar markup and is removed when the theme stops. Reduced motion shows a static event highlight. The photo slideshow hides all theme motion.
- **HTML changes** — None. The sprite and effect are added by the existing theme hook.
