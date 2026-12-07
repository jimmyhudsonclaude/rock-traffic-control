// TV themes. Each theme is a look for both TVs. The calendar, weather, and
// settings are shared, so switching themes keeps the same events and options.
//
// To add a theme:
//   1. Make a folder: themes/<id>/ with a theme.css (and theme.js if it moves).
//   2. Add one entry to the list below.
//   3. In theme.css, start every rule with body.theme-<id> so it only applies
//      when that theme is picked. tv.css is the shared base (and is the Original look).
//
// Entry fields:
//   id        short name, used in the CSS class (body.theme-<id>) and saved in settings
//   name      what the settings page shows
//   about     one line for the settings page
//   css / js  files to load when the theme is picked (optional)
//   banner    false = show the text title instead of an uploaded banner image
//   sundays   false = use Original on Sundays (What's Happening Today keeps its look)
window.RTC_THEMES = {
  list: [
    { id: 'original', name: 'Original', about: 'Dark navy calendar with the airplane logo.' },
    {
      id: 'pixel-shire', name: 'Pixel Shire', about: 'Pixel landscape across both TVs, with Samwise running between events.',
      css: 'themes/pixel-shire/theme.css', js: 'themes/pixel-shire/theme.js', banner: false, sundays: false
    },
    {
      id: 'platform-world', name: 'Platform World', about: 'Side-view pixel forest with ledges and a bridge. Samwise pops a coin at each event.',
      css: 'themes/platform-world/theme.css', js: 'themes/platform-world/theme.js', banner: false, sundays: false
    },
    {
      id: 'orbital-hangar', name: 'Orbital Hangar', about: 'Space hangar with a shuttle. Samwise sweeps a blue energy blade at each event.',
      css: 'themes/orbital-hangar/theme.css', js: 'themes/orbital-hangar/theme.js', banner: false, sundays: false
    },
    {
      id: 'forest-village', name: 'Forest Village', about: 'Top-down village with paths and an orchard. Samwise swipes a gold sword at each event.',
      css: 'themes/forest-village/theme.css', js: 'themes/forest-village/theme.js', banner: false, sundays: false
    }
  ],
  // Theme scripts register here: hooks[id] = { afterRender(ctx), stop() }
  hooks: {},
  find(id) { return this.list.find((t) => t.id === id) || this.list[0]; }
};
