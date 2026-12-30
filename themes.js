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
    },
    {
      id: 'retro-airfield', name: 'Retro Airfield', about: 'Blue-sky airfield with a runway and hangar. Samwise flies a little prop plane to each event.',
      css: 'themes/retro-airfield/theme.css', js: 'themes/retro-airfield/theme.js', sundays: false
    },
    {
      id: 'midnight-arcade', name: 'Midnight Arcade', about: 'Indoor retro arcade with neon trim. Samwise plays a tiny arcade cabinet on the calendar.',
      css: 'themes/midnight-arcade/theme.css', js: 'themes/midnight-arcade/theme.js', sundays: false
    },
    {
      id: 'lazy-beach', name: 'Lazy Beach', about: 'Calm shoreline across both TVs. Samwise relaxes on a lounger in an empty day.',
      css: 'themes/lazy-beach/theme.css', js: 'themes/lazy-beach/theme.js', sundays: false
    },
    {
      id: 'deep-sea-station', name: 'Deep Sea Station', about: 'Undersea research station. Samwise swims to an event and lets out bubbles.',
      css: 'themes/deep-sea-station/theme.css', js: 'themes/deep-sea-station/theme.js', sundays: false
    },
    {
      id: 'rainy-bookshop', name: 'Rainy Bookshop', about: 'Cozy two-story bookstore on a rainy day. Samwise bookmarks an event with a tiny book.',
      css: 'themes/rainy-bookshop/theme.css', js: 'themes/rainy-bookshop/theme.js', sundays: false
    },
    {
      id: 'dinosaur-dig', name: 'Dinosaur Dig', about: 'Sandstone canyon with a fossil dig. Samwise brushes up a fossil tooth on a quiet day.',
      css: 'themes/dinosaur-dig/theme.css', js: 'themes/dinosaur-dig/theme.js', sundays: false
    },
    {
      id: 'firefly-camp', name: 'Firefly Camp', about: 'Moonlit lake with a campfire and glowing tent. Samwise lets a firefly out at each visit.',
      css: 'themes/firefly-camp/theme.css', js: 'themes/firefly-camp/theme.js', sundays: false
    },
    {
      id: 'christmas-village', name: 'Christmas Village', about: 'Snowy village at blue hour with a town-square tree. Snow on a few dates, Christmas Day marked, snow showers, and Samwise throws snowballs.',
      css: 'themes/christmas-village/theme.css', js: 'themes/christmas-village/theme.js', sundays: false
    },
    {
      id: 'grand-railway', name: 'The Grand Railway', about: 'Mountain railway with a steam train and station. Conductor Samwise blows a whistle and a little engine rolls by.',
      css: 'themes/grand-railway/theme.css', js: 'themes/grand-railway/theme.js', sundays: false
    },
    {
      id: 'great-aquarium', name: 'The Great Aquarium', about: 'Coral reef with a whale shark, sea turtles, and an octopus. Samwise wears a brass diving helmet and opens a treasure chest.',
      css: 'themes/great-aquarium/theme.css', js: 'themes/great-aquarium/theme.js', sundays: false
    },
    {
      id: 'clockmakers-workshop', name: 'The Clockmaker’s Workshop', about: 'Brass gears and a giant clock face. Samwise turns a wrench and sets a gear spinning.',
      css: 'themes/clockmakers-workshop/theme.css', js: 'themes/clockmakers-workshop/theme.js', sundays: false
    },
    {
      id: 'saturday-morning-cartoons', name: 'Saturday Morning Cartoons', about: 'Retro living room with a big TV and a bowl of cereal. Samwise wears striped pajamas and takes a gaming break.',
      css: 'themes/saturday-morning-cartoons/theme.css', js: 'themes/saturday-morning-cartoons/theme.js', sundays: false
    },
    {
      id: 'wild-west', name: 'The Wild West', about: 'Frontier town at sunset. Samwise rides a pony as a tumbleweed rolls past.',
      css: 'themes/wild-west/theme.css', js: 'themes/wild-west/theme.js', sundays: false
    },
    {
      id: 'frosted-glass', name: 'Frosted Glass', about: 'Sky blue and aqua, with rounded glass cards, soft waves, and a deep blue Today panel.',
      css: 'themes/frosted-glass/theme.css', js: 'themes/frosted-glass/theme.js', sundays: false
    },
    {
      id: 'flightpath', name: 'Modern Airport', about: 'Clean white airport board with full grid lines and a yellow Today column. Each week is a flight path with a stop for every day.',
      css: 'themes/flightpath/theme.css', js: 'themes/flightpath/theme.js', sundays: false
    }
  ],
  // Theme scripts register here: hooks[id] = { afterRender(ctx), stop() }
  hooks: {},
  find(id) { return this.list.find((t) => t.id === id) || this.list[0]; }
};
