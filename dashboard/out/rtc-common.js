// Built from common.js by dashboard/build.py: the parts the settings page needs.
const RTC = (() => {
  const MOCK = false;
  const COLORS = {
    blue: '#3b82f6', teal: '#14b8a6', purple: '#8b5cf6', coral: '#f97362',
    amber: '#f59e0b', green: '#22c55e', pink: '#ec4899', red: '#ef4444', gray: '#94a3b8'
  };

  const DEFAULTS = {
    feeds: [], // Planning Center calendar subscription links (private)
    hidden: ['Sunday Services', 'Recovery at The Rock', 'Rock Youth', 'Wednesday Noon Prayer', 'Band Practice'],
    hiddenMode: 'hide', // 'hide' or 'faint'
    colorRules: [
      { word: 'Mission', color: 'coral' },
      { word: 'Vacation', color: 'gray' },
      { word: 'Office Closed', color: 'red' },
      { word: 'Youth', color: 'purple' },
      { word: 'Day One', color: 'purple' },
      { word: 'RocKidz', color: 'amber' },
      { word: 'Elder', color: 'teal' },
      { word: 'Recovery', color: 'green' }
    ],
    defaultColor: 'blue',
    theme: 'pixel-shire', // TV theme (see themes.js). Used until a theme is saved on the settings page.
    textSize: 100,
    scrollSpeed: 'normal', // slow, normal, fast
    tv2Weeks: 4,
    stripMinDays: 14,
    bannerTitle: 'Rock Traffic Control',
    bannerVersion: 0,
    coreValues: ['We Are Real', 'We Are One', 'We Believe for the Best', 'We Serve Together', 'We Value Every Person'],
    valueRotation: 'daily', // daily or weekly
    flagWords: ['Rental', 'Meeting', 'Birthday Party'], // heads-up flags
    slideshowOn: true,
    photoFolder: '', // Google Drive folder link for the slideshow
    calDays: [1, 2, 3, 4], // days the calendar shows (0 = Sunday)
    calStart: '08:00',
    calEnd: '15:00',
    sundayStart: '06:00', // Sunday morning screens (TV 1: What's Happening Today, TV 2: 3 weeks from today)
    sundayEnd: '13:00',
    sundayTitle: 'What’s Happening Today', // heading on TV 1's Sunday screen
    sundayPanels: ['order', 'jobs', 'questions', 'lock', 'calendar', 'radar'], // which boxes show on TV 1's Sunday screen
    sundayTv2Weeks: 3, // weeks TV 2 shows on Sundays
    sundayWeekday: '', // date (YYYY-MM-DD) of a Sunday that should use the weekday look instead; '' = off
    slideSeconds: 10,
    slideClock: true,
    slideCaption: 'The Rock of Northeast Arkansas'
  };

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const withDefaults = (s) => Object.assign(clone(DEFAULTS), s || {});

  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  return { MOCK, COLORS, DEFAULTS, clone, withDefaults, key: () => '', ymd, addDays, esc };
})();
