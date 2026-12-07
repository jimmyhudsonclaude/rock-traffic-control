// Shared code for the TV screens and the settings page.
const RTC = (() => {
  const CFG = window.RTC_CONFIG || {};
  const MOCK = !CFG.apiUrl || /[?&]mock\b/.test(location.search); // ?mock = fake data for testing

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

  function key() {
    const m = location.hash.match(/key=([\w-]+)/);
    return m ? m[1] : '';
  }

  // ---------- talking to the Google script ----------
  async function get(action) {
    if (MOCK) return mockGet(action);
    const r = await fetch(`${CFG.apiUrl}?action=${action}&key=${encodeURIComponent(key())}`);
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return j;
  }

  async function post(body) {
    if (MOCK) return mockPost(body);
    // Sent as plain text so the browser doesn't need an extra permission check.
    const r = await fetch(CFG.apiUrl, { method: 'POST', body: JSON.stringify(Object.assign({}, body, { key: key() })) });
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return j;
  }

  // ---------- preview mode (no Google script yet) ----------
  function store(name, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem('rtc-mock-' + name));
      if (val === null) localStorage.removeItem('rtc-mock-' + name);
      else localStorage.setItem('rtc-mock-' + name, JSON.stringify(val));
    } catch (e) { return null; }
  }

  function mockGet(action) {
    const settings = withDefaults(store('settings'));
    if (action.indexOf('display') === 0) {
      const out = { settings, events: mockEvents(), generated: new Date().toISOString(), mock: true };
      if (new Date().getDay() === 0 || /[?&]sunday\b/.test(location.search)) out.sunday = mockSunday();
      return out;
    }
    if (action === 'banner') return { dataUrl: store('banner') };
    if (action.indexOf('photos') === 0) return { photos: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'] };
    if (action.indexOf('photo&id=') === 0) return { dataUrl: mockPhoto(action.split('=')[1]) };
    if (action === 'admin') return { settings, viewKey: 'preview', photoFolderUrl: '', photoCount: 6, seen: { 1: Date.now() - 120000, 2: 0 } };
    return {};
  }

  function mockPost(body) {
    let s = withDefaults(store('settings'));
    if (body.action === 'saveSettings') s = withDefaults(body.settings);
    if (body.action === 'uploadBanner') { store('banner', body.dataUrl); s.bannerVersion = Date.now(); }
    if (body.action === 'removeBanner') { store('banner', null); s.bannerVersion = 0; }
    store('settings', s);
    return { ok: true, settings: s };
  }

  // Stand-in photos for preview mode (some tall, to test portrait photos)
  function mockPhoto(id) {
    const n = Number(String(id).slice(1)) || 1;
    const tall = n % 3 === 0;
    const c = document.createElement('canvas');
    c.width = tall ? 1080 : 1920; c.height = tall ? 1440 : 1080;
    const x = c.getContext('2d');
    const hues = [200, 25, 160, 280, 45, 340];
    const g = x.createLinearGradient(0, 0, c.width, c.height);
    g.addColorStop(0, `hsl(${hues[n % 6]},55%,45%)`); g.addColorStop(1, `hsl(${hues[(n + 2) % 6]},55%,25%)`);
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = 'rgba(255,255,255,.85)'; x.font = 'bold 120px sans-serif'; x.textAlign = 'center';
    x.fillText('Sample photo ' + n, c.width / 2, c.height / 2);
    return c.toDataURL('image/jpeg', 0.85);
  }

  // Fake Sunday plan for preview mode
  function mockSunday() {
    const at = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.toISOString(); };
    const it = (title, type, length, key) => ({ title, type, length: length || 0, key: key || '' });
    return {
      connected: true, me: 'Jimmy', date: ymd(new Date()),
      times: [at(8, 0), at(9, 30), at(11, 0)],
      items: [
        it('Pre-Service', 'header'), it('LIVE: Pre-Service Begins', 'item', 900), it('Host', 'header'), it('Greeting Host', 'item', 120),
        it('Worship', 'header'), it('Sample Song One', 'song', 311, 'G'), it('Sample Song Two', 'song', 454, 'A'), it('Sample Song Three', 'song', 498, 'D'),
        it('Mid Service', 'header'), it('Pastor Greeting', 'item', 420), it('Announcements', 'item', 70),
        it('Message', 'header'), it('Sermon', 'item', 1800), it('Worship (Altar)', 'header'),
        it('After Service', 'header'), it('Lock Up', 'item', 180), it('No Meetings After', 'item'), it('Up Next Sheet', 'item'),
        Object.assign(it('Questions or Comments?', 'item'), { notes: 'Will we be praying during the Christmas carol?\nWho is running slides at 11?' })
      ],
      lockUp: ['Pat Sample'],
      jobs: [{ team: 'PASTORS', position: 'Admin Pastor', service: 'Sunday Services' },
        { team: 'Announcement Team', position: '8AM Service', service: 'Sunday Services' },
        { team: 'Announcement Team', position: '9:30AM Service', service: 'Sunday Services' },
        { team: 'Announcement Team', position: '11AM Service', service: 'Sunday Services' }]
    };
  }

  // Fake church events placed around the current week, so the preview always looks "live".
  function mockEvents() {
    const S = weekStart(new Date());
    const ev = [];
    const timed = (d, h, m, title, mins = 60) => {
      const a = addDays(S, d); a.setHours(h, m, 0, 0);
      ev.push({ title, allDay: false, start: a.toISOString(), end: new Date(a.getTime() + mins * 60000).toISOString() });
    };
    const allDay = (d1, d2, title) => ev.push({ title, allDay: true, start: ymd(addDays(S, d1)), end: ymd(addDays(S, d2 + 1)) });

    for (let w = 0; w < 7; w++) {
      const o = w * 7;
      timed(o, 8, 0, 'Sunday Services', 240);
      timed(o + 1, 17, 45, 'Recovery at The Rock', 120);
      timed(o + 2, 9, 0, 'Staff Meeting', 120);
      timed(o + 3, 12, 0, 'Wednesday Noon Prayer', 45);
      timed(o + 3, 18, 30, 'Rock Youth', 90);
      timed(o + 4, 9, 30, 'Service Walkthrough', 60);
      timed(o + 4, 18, 0, 'Band Practice', 120);
    }
    allDay(-10, 30, 'Outreach Donations for the Month');
    allDay(1, 2, 'Johnson Family Vacation');
    allDay(3, 9, 'Honduras Mission Trip');
    allDay(4, 4, 'Office Closed');
    allDay(8, 12, 'Smith Family Vacation');
    allDay(15, 18, 'Middle School Youth Camp');
    allDay(26, 27, 'Day One Youth Conference');
    allDay(33, 38, 'Costa Rica Mission Trip');
    allDay(13, 13, 'Blessing Bags');
    allDay(20, 20, 'Christmas Set Up');
    // A packed Wednesday this week
    timed(3, 7, 0, 'Elders Breakfast');
    timed(3, 10, 0, 'Budget Review with Finance');
    timed(3, 13, 0, 'Facility Rental: Baby Shower', 180);
    timed(3, 14, 0, 'Hospital Visits');
    timed(3, 16, 30, 'Wedding Rehearsal', 90);
    timed(3, 18, 30, 'Grow Closer Groups', 90);
    timed(3, 19, 0, 'Serve Team Leader Huddle');
    // Other one-off events
    timed(2, 13, 0, 'Interview: Front Desk Candidate');
    timed(5, 10, 0, 'Golf Cart Maintenance');
    timed(6, 8, 0, "Men's Breakfast", 90);
    timed(6, 14, 0, 'Facility Rental: Birthday Party', 180);
    timed(9, 18, 0, 'Financial Elders Meeting', 90);
    timed(10, 10, 0, 'RocKidz VBS Planning');
    timed(10, 12, 0, 'Lunch with Bishop');
    timed(10, 15, 0, 'Insurance Walkthrough');
    timed(11, 11, 0, 'Staff Chapel and Worship');
    timed(14, 12, 30, 'Membership and More', 90);
    timed(17, 18, 30, 'Ladies Joy Club');
    timed(21, 10, 0, 'Wedding: Davis and Miller', 180);
    timed(22, 17, 0, 'Serve Team Awards', 120);
    timed(24, 9, 0, 'Quarterly Recovery Meeting');
    timed(29, 18, 0, 'Elders Meeting');
    timed(31, 10, 0, 'Year End Summary Due');
    timed(35, 17, 0, 'Christmas Eve Rehearsal', 120);
    return ev;
  }

  // ---------- dates ----------
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const weekStart = (d) => addDays(dayStart(d), -dayStart(d).getDay());
  const daysBetween = (a, b) => Math.round((dayStart(b) - dayStart(a)) / 86400000);

  // ---------- turning raw events into what the screens draw ----------
  function normalize(raw, settings) {
    const hidden = (settings.hidden || []).map((h) => h.trim().toLowerCase());
    const flags = (settings.flagWords || []).map((w) => w.trim().toLowerCase()).filter(Boolean);
    return raw.map((e) => {
      let startDay, lastDay, startTime = null, endTime = null;
      if (e.allDay) {
        startDay = parseYmd(e.start);
        lastDay = addDays(parseYmd(e.end), -1);
        if (lastDay < startDay) lastDay = startDay;
      } else {
        startTime = new Date(e.start);
        const end = new Date(e.end);
        endTime = end;
        startDay = dayStart(startTime);
        lastDay = end > startTime ? dayStart(new Date(end.getTime() - 60000)) : startDay;
      }
      const span = daysBetween(startDay, lastDay) + 1;
      return {
        title: e.title || '(No title)', allDay: !!e.allDay, startDay, lastDay, startTime, endTime, span,
        hidden: hidden.includes((e.title || '').trim().toLowerCase()),
        flagged: flags.some((w) => (e.title || '').toLowerCase().includes(w)),
        color: colorFor(e.title || '', settings)
      };
    }).filter((e) => !(e.hidden && settings.hiddenMode !== 'faint'));
  }

  function colorFor(title, settings) {
    const t = title.toLowerCase();
    const rule = (settings.colorRules || []).find((r) => r.word && t.includes(r.word.toLowerCase()));
    return COLORS[rule ? rule.color : settings.defaultColor] || COLORS.blue;
  }

  // Lays events out into weeks: multi-day events become bars, the rest go in day boxes.
  function buildWeeks(events, start, weeks, settings) {
    const end = addDays(start, weeks * 7 - 1);
    const minStrip = Number(settings.stripMinDays) || 0;
    const isStrip = (e) => minStrip > 0 && e.span >= minStrip;
    const strip = events.filter((e) => isStrip(e) && e.lastDay >= start && e.startDay <= end);

    const out = [];
    for (let w = 0; w < weeks; w++) {
      const ws = addDays(start, w * 7), we = addDays(ws, 6);
      const days = [];
      for (let i = 0; i < 7; i++) days.push({ date: addDays(ws, i), items: [] });

      const bars = [];
      events.forEach((e) => {
        if (isStrip(e) || e.lastDay < ws || e.startDay > we) return;
        if (e.span > 1) {
          bars.push({
            e, s: Math.max(0, daysBetween(ws, e.startDay)), end: Math.min(6, daysBetween(ws, e.lastDay)),
            contL: e.startDay < ws, contR: e.lastDay > we
          });
        } else {
          days[daysBetween(ws, e.startDay)].items.push(e);
        }
      });

      days.forEach((d) => d.items.sort((a, b) => (a.allDay === b.allDay ? (a.startTime || 0) - (b.startTime || 0) : a.allDay ? -1 : 1)));

      bars.sort((a, b) => a.s - b.s || (b.end - b.s) - (a.end - a.s));
      const laneEnds = [];
      bars.forEach((b) => {
        let lane = laneEnds.findIndex((endCol) => endCol < b.s);
        if (lane === -1) { lane = laneEnds.length; laneEnds.push(b.end); } else laneEnds[lane] = b.end;
        b.lane = lane;
      });
      out.push({ start: ws, days, bars, lanes: laneEnds.length });
    }
    return { weeks: out, strip };
  }

  function fmtTime(d, compact) {
    let h = d.getHours(); const m = d.getMinutes();
    const ap = h >= 12 ? (compact ? 'p' : ' PM') : (compact ? 'a' : ' AM');
    h = h % 12 || 12;
    return h + (m ? ':' + pad(m) : '') + ap;
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  return { MOCK, COLORS, DEFAULTS, sampleSunday: mockSunday, clone, withDefaults, key, get, post, ymd, parseYmd, addDays, dayStart, weekStart, daysBetween, normalize, buildWeeks, fmtTime, esc };
})();
