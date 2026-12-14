// Draws TV 1 (this week and next) or TV 2 (the weeks after that).
(() => {
  const params = new URLSearchParams(location.search);
  const SCREEN = params.get('screen') === '2' ? 2 : 1;
  const PREVIEW = params.has('preview'); // inside the settings page
  const FROM_APP = params.has('app'); // opened by the Fire Stick app (only these count as TV check-ins)
  const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?latitude=35.8423&longitude=-90.7043' +
    '&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min' +
    '&temperature_unit=fahrenheit&timezone=America%2FChicago&forecast_days=5';

  let raw = [];
  let settings = RTC.withDefaults({});
  let bannerUrl = null, bannerVer = -1;
  let weather = null;
  let renderedDay = '';
  let lastReloadDay = RTC.ymd(new Date());
  let overridden = false;
  let todayEvents = [];
  let sunday = null; // today's plan from Planning Center (Sundays only)
  const FORCE_SUNDAY = params.has('sunday'); // ?sunday = test the Sunday screens on any day
  const FORCE_WEEKDAY = params.has('weekday'); // ?weekday = test the weekday screens on a Sunday
  const FORCE_THEME = params.get('theme'); // ?theme=pixel-shire = try a theme without saving it
  const TZ = 'America/Chicago';
  document.body.classList.add('screen-' + SCREEN, 'theme-original');

  // Slideshow state
  let forceMode = params.get('mode'); // ?mode=slides or ?mode=calendar for testing
  let mode = '';
  let photos = [], photosAt = 0, slideTimer = null, showing = 0, slideBusy = false;
  const photoCache = new Map();

  const $ = (id) => document.getElementById(id);
  const status = (msg) => { $('status').textContent = msg; };

  // Color helpers (rgba instead of newer CSS so older Fire TV browsers work)
  function cvars(hex) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const a = (x) => `rgba(${r},${g},${b},${x})`;
    return `--c:${hex};--c18:${a(0.18)};--c22:${a(0.22)};--c45:${a(0.45)};--c55:${a(0.55)}`;
  }

  let lastSig = '';
  async function loadData() {
    try {
      const d = await RTC.get(FROM_APP && !PREVIEW ? 'display&screen=' + SCREEN : 'display');
      // Checked every minute so a LIVE switch (dashboard, settings page, or a text to Sam) shows fast.
      // Only redraw when something actually changed, so scrolling days don't restart every minute.
      const sig = JSON.stringify([d.events, d.sunday, d.settings, d.bannerUrl]);
      if (sig === lastSig) { checkRefreshRequest(d.settings || {}); updateMode(); return; }
      lastSig = sig;
      raw = d.events || [];
      sunday = d.sunday || null;
      if (!overridden) settings = RTC.withDefaults(d.settings);
      checkRefreshRequest(d.settings || {});
      await loadBanner();
      status(d.mock && !PREVIEW ? 'Preview mode: fake events' : '');
      render();
      updateMode();
    } catch (e) {
      status(raw.length ? 'Calendar update failed. Showing the last good copy.' : 'Can’t reach the calendar yet. Retrying in a minute.');
      if (!raw.length) setTimeout(loadData, 60000);
    }
  }

  // Reload the whole page when the settings page asks ("Refresh TVs now")
  // or when new TV code has been published. Each TV compares against what it saw
  // when it first loaded, so a reload never loops.
  let knownRefresh;
  function checkRefreshRequest(raw) {
    if (PREVIEW || RTC.MOCK) return;
    const r = raw.reloadAt || 0;
    if (knownRefresh === undefined) knownRefresh = r;
    else if (r !== knownRefresh) location.reload();
  }
  let knownCode = null;
  async function checkForNewCode() {
    if (PREVIEW || RTC.MOCK) return;
    try {
      const files = ['tv.html', 'tv.js', 'tv.css', 'common.js', 'config.js', 'themes.js'];
      RTC_THEMES.list.forEach((t) => { if (t.css) files.push(t.css); if (t.js) files.push(t.js); });
      // cache: 'reload' gets a fresh copy AND refreshes the browser's saved copy, so the reload below uses the new files.
      const texts = await Promise.all(files.map((f) => fetch(f, { cache: 'reload' }).then((r) => { if (!r.ok) throw 0; return r.text(); })));
      let h = 0;
      for (const t of texts) for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
      if (knownCode === null) knownCode = h;
      else if (h !== knownCode) location.reload();
    } catch (e) { /* offline or GitHub hiccup: try again next time */ }
  }

  async function loadBanner() {
    const v = settings.bannerVersion || 0;
    if (v === bannerVer) return;
    bannerVer = v;
    bannerUrl = null;
    if (!v) return;
    try { bannerUrl = await trimImage((await RTC.get('banner')).dataUrl || null); } catch (e) { bannerVer = -1; }
  }

  // Cuts off see-through empty space around the banner so it fills the header.
  function trimImage(url) {
    if (!url) return Promise.resolve(null);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.naturalWidth, h = img.naturalHeight;
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
          const a = ctx.getImageData(0, 0, w, h).data;
          let top = h, left = w, right = -1, bottom = -1;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (a[(y * w + x) * 4 + 3] > 40) {
              if (y < top) top = y; if (y > bottom) bottom = y;
              if (x < left) left = x; if (x > right) right = x;
            }
          }
          if (right < 0 || (right - left + 1 === w && bottom - top + 1 === h)) return resolve(url);
          const out = document.createElement('canvas');
          out.width = right - left + 1; out.height = bottom - top + 1;
          out.getContext('2d').drawImage(c, left, top, out.width, out.height, 0, 0, out.width, out.height);
          resolve(out.toDataURL('image/png'));
        } catch (e) { resolve(url); }
      };
      img.onerror = () => resolve(url);
      img.src = url;
    });
  }

  // Forecast for TV 1. A failed check keeps the last good forecast and tries again in a minute,
  // so a hiccup at startup doesn't leave the forecast blank until the next half-hour check.
  let wxRetry;
  async function loadWeather() {
    if (SCREEN !== 1) return;
    clearTimeout(wxRetry);
    try {
      const w = await (await fetch(WEATHER_URL)).json();
      if (!w || !w.daily || !w.daily.time || !w.daily.time.length) throw new Error('no forecast');
      weather = w;
      const el = $('wx');
      if (el) el.innerHTML = weatherHtml();
      radarNow();
    } catch (e) {
      wxRetry = setTimeout(loadWeather, 60000);
    }
  }

  function wxIcon(code) {
    if (code <= 1) return ['ti-sun', ''];
    if (code === 2) return ['ti-cloud', 'cool'];
    if (code === 3) return ['ti-cloud', 'cool'];
    if (code === 45 || code === 48) return ['ti-mist', 'cool'];
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ['ti-snowflake', 'cool'];
    if (code >= 95) return ['ti-cloud-storm', 'cool'];
    return ['ti-cloud-rain', 'cool'];
  }

  function weatherHtml() {
    if (!weather || !weather.daily) return '';
    const d = weather.daily;
    return d.time.map((t, i) => {
      const [ic, cls] = wxIcon(d.weather_code[i]);
      const name = i === 0 ? 'Today' : RTC.parseYmd(t).toLocaleDateString('en-US', { weekday: 'short' });
      const now = i === 0 && weather.current ? `${Math.round(weather.current.temperature_2m)}° now` : '';
      return `<div class="d ${i === 0 ? 'now' : ''}"><div class="n">${name}</div><i class="ti ${ic} ${cls}"></i>` +
        `<div class="t">${Math.round(d.temperature_2m_max[i])}° <span>${Math.round(d.temperature_2m_min[i])}°</span></div>` +
        (now ? `<div class="n" style="margin-top:.2rem">${now}</div>` : '') + '</div>';
    }).join('');
  }

  function tick() {
    const now = new Date();
    const t = $('time'), d = $('date');
    if (t) t.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
    if (d) d.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: TZ });
    const st = $('sltime');
    if (st) st.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
    updateUpNext();
    const today = RTC.ymd(now);
    if (today !== renderedDay) render();
    // Reload once a day around 3 AM to pick up any updates to the display itself.
    if (!PREVIEW && now.getHours() === 3 && lastReloadDay !== today) { lastReloadDay = today; location.reload(); }
  }

  // Sunday screens? The settings preview can force either look ("Calendar" = weekday, "Sundays" = Sunday).
  // A Sunday can be switched to the weekday look on the settings page (settings.sundayWeekday = that Sunday's date).
  const isSunday = () => {
    if (PREVIEW && forceMode === 'sunday') return true;
    if (FORCE_WEEKDAY || (PREVIEW && forceMode === 'calendar')) return false;
    if (FORCE_SUNDAY) return true;
    if (liveHold() === 'calendar') return false; // LIVE: Calendar uses the regular week view
    return new Date().getDay() === 0 && settings.sundayWeekday !== RTC.ymd(new Date());
  };
  const sundayOn = (k) => (settings.sundayPanels || []).indexOf(k) >= 0;
  // The Sunday plan to show. The settings preview uses sample data when Planning Center has none (any day but Sunday).
  function sundayData() {
    if (sunday && sunday.connected) return sunday;
    if (PREVIEW && forceMode === 'sunday') return Object.assign(RTC.sampleSunday(), { sample: true });
    return null;
  }

  // ---------- themes ----------
  // The saved theme (or ?theme= for testing). Themes marked sundays:false use Original on Sundays.
  let themeNow = 'original';
  const themeReady = { original: true };
  const themeLoading = {};
  function wantedTheme() {
    const t = RTC_THEMES.find(FORCE_THEME || settings.theme);
    return t.sundays === false && isSunday() ? RTC_THEMES.list[0] : t;
  }
  const themeDef = () => RTC_THEMES.find(themeNow);
  const themeHook = () => RTC_THEMES.hooks[themeNow] || {};
  // Switch to the wanted theme. A theme's files load first (the old look stays up meanwhile).
  function syncTheme() {
    const t = wantedTheme();
    if (t.id === themeNow) return;
    if (!themeReady[t.id]) {
      if (!themeLoading[t.id]) {
        const v = '?v=' + Date.now();
        themeLoading[t.id] = Promise.all([t.css && loadCss(t.css + v), t.js && loadScript(t.js + v)])
          .then(() => { themeReady[t.id] = true; render(); })
          .catch(() => { delete themeLoading[t.id]; }); // try again next render
      }
      return;
    }
    if (themeHook().stop) themeHook().stop();
    document.body.classList.remove('theme-' + themeNow);
    themeNow = t.id;
    document.body.classList.add('theme-' + themeNow);
  }
  function themeAfterRender() {
    const h = themeHook();
    if (h.afterRender) h.afterRender({ app: $('app'), screen: SCREEN, settings, preview: PREVIEW });
  }
  // Title text, with the last word in <b> so a theme can color it.
  function titleHtml() {
    const words = RTC.esc(settings.bannerTitle || 'Rock Traffic Control').split(' ');
    const last = words.pop();
    return (words.length ? words.join(' ') + ' ' : '') + `<b>${last}</b>`;
  }
  function brandHtml() {
    return bannerUrl && themeDef().banner !== false ? `<img src="${bannerUrl}" alt="">`
      : `<div class="title"><i class="ti ti-plane"></i><span>${titleHtml()}</span></div>`;
  }

  function render() {
    document.documentElement.style.fontSize = (Number(settings.textSize) || 100) / 100 + 'vw';
    syncTheme();
    const today = RTC.dayStart(new Date());
    renderedDay = RTC.ymd(today);
    const events = RTC.normalize(raw, settings);
    todayEvents = events;
    // Sunday: TV 1 becomes "What's Happening Today" (once Planning Center is connected)
    if (SCREEN === 1 && isSunday() && sundayData()) return renderSunday(events, today);
    const thisWeek = RTC.weekStart(today);
    // Sunday: TV 2 shows this week and the next two. Other days: the weeks after TV 1's two.
    const sun2 = SCREEN === 2 && isSunday();
    const start = SCREEN === 1 || sun2 ? thisWeek : RTC.addDays(thisWeek, 14);
    const weeks = SCREEN === 1 ? 2 : sun2 ? (Number(settings.sundayTv2Weeks) === 2 ? 2 : 3) : Math.min(6, Math.max(2, Number(settings.tv2Weeks) || 4));
    const { weeks: wk, strip } = RTC.buildWeeks(events, start, weeks, settings);
    const end = RTC.addDays(start, weeks * 7 - 1);

    let h = '';
    if (SCREEN === 1) {
      h += `<header class="hdr"><div class="brand">${brandHtml()}</div><div class="clock"><div class="time" id="time"></div><div class="date" id="date"></div></div><div class="wx" id="wx">${weatherHtml()}</div></header>`;
    } else {
      const f = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      h += `<header class="hdr slim"><div class="range-title">Coming up<span>${f(start)} to ${f(end)}</span></div><div class="clock"><div class="time" id="time"></div></div></header>`;
    }

    if (strip.length) {
      h += `<div class="strip"><span class="lbl">Ongoing</span>` + strip.map((e) => {
        const thru = e.lastDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return `<span class="chip ${e.hidden ? 'faint' : ''}" style="${cvars(e.color)}">${RTC.esc(e.title)}<small>through ${thru}</small></span>`;
      }).join('') + '</div>';
    }

    if (SCREEN === 2) h += '<div class="dow-row">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((x) => `<div>${x}</div>`).join('') + '</div>';
    const grid = `<main class="weeks tv${SCREEN}">` + wk.map((w, wi) => weekHtml(w, wi, today)).join('') + '</main>';
    h += SCREEN === 1 ? `<div class="tv1-wrap">${grid}<aside class="side">${sideDay(events, today, 'Today', true)}${sideDay(events, RTC.addDays(today, 1), 'Tomorrow', false)}</aside></div>` : grid;

    const values = (settings.coreValues || []).filter((v) => v && v.trim());
    if (SCREEN === 2 && values.length) {
      const dayNum = Math.floor(today.getTime() / 86400000 - today.getTimezoneOffset() / 1440);
      const idx = (settings.valueRotation === 'weekly' ? Math.floor(dayNum / 7) : dayNum) % values.length;
      h += `<footer class="values"><span class="lbl">Our Core Values:</span><span class="txt">${RTC.esc(values[idx])}</span></footer>`;
    }

    $('app').innerHTML = h;
    updateUpNext();
    tick();
    requestAnimationFrame(() => { setupScroll(); themeAfterRender(); });
  }

  // ---------- Sunday morning: What's Happening Today (TV 1) ----------
  function header() {
    return `<header class="hdr"><div class="brand">${brandHtml()}</div><div class="clock"><div class="time" id="time"></div><div class="date" id="date"></div></div><div class="wx" id="wx">${weatherHtml()}</div></header>`;
  }

  function mins(sec) {
    const m = Math.round((sec || 0) / 60);
    return m ? m + ' min' : '';
  }

  // "Questions or Comments?" from the plan: its notes show under Jimmy's Jobs.
  function questionsHtml(sd) {
    const q = (sd.items || []).find((it) => /questions?\s*(or|&)\s*comments?/i.test(it.title || ''));
    if (!q || q.notes === undefined) return ''; // not in this plan (or the script hasn't been updated yet)
    const lines = String(q.notes).split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const body = lines.length ? lines.map((l) => `<div class="qline">${RTC.esc(l)}</div>`).join('') : '<div class="empty">None yet</div>';
    return `<section class="spanel questions"><div class="sh"><h3><i class="ti ti-message-question"></i> ${RTC.esc(q.title)}</h3></div>` +
      `<div class="body"><div class="inner">${body}</div></div></section>`;
  }

  function renderSunday(events, today) {
    const sd = sundayData();
    let h = header();
    h += `<div class="sun-title"><h2>${RTC.esc(settings.sundayTitle || '')}</h2>${sd.sample ? '<span>Sample data</span>' : ''}</div>`; // the date is already under the clock

    // Order of service
    const times = (sd.times || []).map((t) => `<span class="stime">${RTC.fmtTime(new Date(t))}</span>`).join('');
    const SKIP = /^(up next|what'?s next) sheet$/i; // only used at the Thursday walkthrough
    // Stop after the altar worship section: lock up, meetings, and the rest show elsewhere on the screen.
    let list = sd.items || [];
    const altar = list.findIndex((it) => it.type === 'header' && /altar/i.test(it.title || ''));
    const cutFrom = altar >= 0 ? list.findIndex((it, i) => i > altar && it.type === 'header')
      : list.findIndex((it) => it.type === 'header' && /after service/i.test(it.title || ''));
    if (cutFrom > 0) list = list.slice(0, cutFrom);
    const items = list.filter((it) => !SKIP.test((it.title || '').trim())).map((it) => {
      if (it.type === 'header') return `<div class="oh">${RTC.esc(it.title)}</div>`;
      const song = it.type === 'song';
      return `<div class="oi ${song ? 'song' : ''}"><span class="on">${song ? '<i class="ti ti-music"></i> ' : ''}${RTC.esc(it.title)}</span>` +
        `<span class="ol">${it.key ? RTC.esc(it.key) + ' · ' : ''}${mins(it.length)}</span></div>`;
    }).join('') || `<div class="empty">${sd.error ? 'Can’t reach Planning Center right now.' : 'No Sunday plan in Planning Center for today.'}</div>`;
    const order = `<section class="spanel order"><div class="sh"><h3>Order of Service</h3><div class="stimes">${times}</div></div>` +
      `<div class="body"><div class="inner">${items}</div></div></section>`;

    // Jimmy's jobs and lock up
    const who = sd.me || 'Jimmy';
    // Same team more than once (like Announcement Team at 8, 9:30, and 11) becomes one line.
    const groups = [];
    (sd.jobs || []).forEach((j) => {
      const g = groups.find((x) => x.team === j.team && x.service === j.service);
      if (g) { if (g.positions.indexOf(j.position) < 0) g.positions.push(j.position); } else groups.push({ team: j.team, service: j.service, positions: [j.position] });
    });
    const svc = (g) => g.service && g.service !== 'Sunday Services' ? ' · ' + RTC.esc(g.service) : '';
    const jobs = groups.map((g) => {
      if (g.positions.length === 1) return `<div class="job"><div class="jp">${RTC.esc(g.positions[0])}</div><div class="jt">${RTC.esc(g.team)}${svc(g)}</div></div>`;
      const allSvc = g.positions.every((p) => / service$/i.test(p));
      const list = g.positions.map((p) => allSvc ? p.replace(/ service$/i, '') : p);
      return `<div class="job"><div class="jp">${RTC.esc(g.team)}</div><div class="jt">${RTC.esc(list.join(', '))}${allSvc ? ' services' : ''}${svc(g)}</div></div>`;
    }).join('') ||
      '<div class="empty">Nothing scheduled today</div>';
    const lock = (sd.lockUp || []).length ? sd.lockUp.map((n) => `<div class="lname">${RTC.esc(n)}</div>`).join('')
      : '<div class="empty">No one scheduled yet</div>';
    const midInner = (sundayOn('jobs') ? `<section class="spanel jobs"><div class="sh"><h3>${RTC.esc(who)}’s Jobs</h3></div>` +
      `<div class="body"><div class="inner">${jobs}</div></div></section>` : '') +
      (sundayOn('questions') ? questionsHtml(sd) : '') +
      (sundayOn('lock') ? `<section class="spanel lock"><div class="sh"><h3><i class="ti ti-lock"></i> Lock Up</h3></div>${lock}</section>` : '');
    const mid = midInner ? `<div class="scol">${midInner}</div>` : '';

    // Today's meetings and events from the Planning Center calendar
    const cal = sundayOn('calendar') ? sideDay(events, today, 'Calendar', true) : '';
    const rad = sundayOn('radar') ? '<section class="spanel radar"><div id="radar-slot"></div></section>' : '';
    const side = cal || rad ? `<aside class="side">${cal}${rad}</aside>` : '';
    const showOrder = sundayOn('order');
    // Classes let the remaining boxes stretch to fill the space.
    const cls = [showOrder ? '' : 'no-order', mid ? '' : 'no-mid', side ? '' : 'no-side'].filter(Boolean).join(' ');
    h += `<div class="sun-wrap ${cls}">${showOrder ? order : ''}${mid}${side}</div>`;
    $('app').innerHTML = h;
    placeRadar();
    updateUpNext();
    tick();
    requestAnimationFrame(() => { setupScroll(); themeAfterRender(); });
  }

  // ---------- live radar (RainViewer, free) on Esri's dark gray map (no key needed), under the Sunday calendar ----------
  const RADAR_CENTER = [35.8423, -90.7043]; // The Rock, Jonesboro
  let radar = null; // { el, map, layers, frames, idx, timer }

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  function loadCss(href) {
    return new Promise((res, rej) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = res; l.onerror = rej; document.head.appendChild(l); });
  }

  async function placeRadar() {
    const slot = $('radar-slot');
    if (!slot) return;
    if (radar) { // keep the same map; just move it into the new screen
      slot.appendChild(radar.el);
      if (radar.map) radar.map.invalidateSize();
      radarNow();
      return;
    }
    const el = document.createElement('div');
    el.className = 'radar-box';
    el.innerHTML = '<div id="radar-map"></div><div class="radar-tag"><span class="lbl">Radar</span><span id="radar-now"></span><span id="radar-time"></span></div>';
    slot.appendChild(el);
    radar = { el, map: null, layers: {}, frames: [], idx: 0, timer: null };
    radarNow();
    try {
      if (!window.L) {
        loadCss('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');
        await loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js');
      }
      const map = L.map(el.querySelector('#radar-map'), {
        center: RADAR_CENTER, zoom: 7, zoomControl: false, attributionControl: false,
        dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false
      });
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}').addTo(map);
      map.createPane('labels'); map.getPane('labels').style.zIndex = 450; map.getPane('labels').style.pointerEvents = 'none';
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { pane: 'labels' }).addTo(map);
      L.circleMarker(RADAR_CENTER, { radius: 6, color: '#fff', weight: 2, fillColor: '#38bdf8', fillOpacity: 1, pane: 'labels' }).addTo(map);
      radar.map = map;
      await loadRadarFrames();
      setInterval(loadRadarFrames, 5 * 60000);
    } catch (e) { el.querySelector('#radar-map').innerHTML = '<div class="empty" style="padding:1rem">Radar unavailable right now.</div>'; }
  }

  async function loadRadarFrames() {
    try {
      const j = await (await fetch('https://api.rainviewer.com/public/weather-maps.json', { cache: 'no-store' })).json();
      const frames = ((j.radar && j.radar.past) || []).slice(-8); // about the last 70 minutes
      const keep = {};
      frames.forEach((f) => {
        keep[f.path] = true;
        if (!radar.layers[f.path]) {
          radar.layers[f.path] = L.tileLayer(j.host + f.path + '/256/{z}/{x}/{y}/2/1_1.png', { opacity: 0, maxNativeZoom: 7, maxZoom: 7 }).addTo(radar.map);
        }
      });
      Object.keys(radar.layers).forEach((p) => { if (!keep[p]) { radar.map.removeLayer(radar.layers[p]); delete radar.layers[p]; } });
      radar.frames = frames;
      radar.idx = frames.length - 1;
      if (!radar.timer) radarStep();
    } catch (e) { /* keep the old frames */ }
  }

  // Loops through the last hour, holding on the newest frame.
  function radarStep() {
    const fr = radar.frames;
    if (fr.length) {
      radar.idx = (radar.idx + 1) % fr.length;
      fr.forEach((f, i) => { const l = radar.layers[f.path]; if (l) l.setOpacity(i === radar.idx ? 0.75 : 0); });
      const t = $('radar-time');
      const newest = radar.idx === fr.length - 1;
      if (t) {
        t.textContent = RTC.fmtTime(new Date(fr[radar.idx].time * 1000)) + (newest ? ' (now)' : '');
        t.className = newest ? 'now' : '';
      }
    }
    radar.timer = setTimeout(radarStep, fr.length && radar.idx === fr.length - 1 ? 3000 : 600);
  }

  // Current temperature and conditions on the radar label
  function radarNow() {
    const el = $('radar-now');
    if (!el || !weather || !weather.current) return;
    const code = weather.current.weather_code;
    const words = code <= 1 ? 'Clear' : code === 2 ? 'Partly cloudy' : code === 3 ? 'Cloudy' : code === 45 || code === 48 ? 'Fog'
      : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'Snow' : code >= 95 ? 'Storms' : 'Rain';
    el.textContent = `${Math.round(weather.current.temperature_2m)}° ${words}`;
  }

  // The big Today / Tomorrow panel on TV 1
  function sideDay(events, day, label, isToday) {
    const minStrip = Number(settings.stripMinDays) || 0;
    const list = events.filter((e) => e.startDay <= day && e.lastDay >= day && !(minStrip > 0 && e.span >= minStrip))
      .sort((a, b) => (a.allDay || a.span > 1) === (b.allDay || b.span > 1) ? (a.startTime || 0) - (b.startTime || 0) : (a.allDay || a.span > 1) ? -1 : 1);
    const items = list.map((e) => {
      let when, sub = '';
      if (e.span > 1) {
        when = 'All day';
        sub = `Day ${RTC.daysBetween(e.startDay, day) + 1} of ${e.span}`;
      } else if (e.allDay) {
        when = 'All day';
      } else {
        when = RTC.fmtTime(e.startTime);
        if (e.endTime && e.endTime > e.startTime) sub = 'until ' + RTC.fmtTime(e.endTime);
      }
      return `<div class="sitem ${e.hidden ? 'faint' : ''}${e.flagged ? ' flag' : ''}" style="${cvars(e.color)}"><div class="st">${when}</div>` +
        `<div><div class="sn">${e.flagged ? '<i class="ti ti-flag"></i> ' : ''}${RTC.esc(e.title)}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div></div>`;
    }).join('') || '<div class="empty">Nothing on the calendar</div>';
    const date = day.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    return `<section class="sday ${isToday ? 'today' : ''}"><div class="sh"><h3>${label}</h3><span>${date}</span></div>` +
      (isToday ? '<div id="upnext"></div>' : '') +
      `<div class="body"><div class="inner">${items}</div></div></section>`;
  }

  function weekHtml(w, wi, today) {
    const compact = SCREEN === 2;
    let h = `<section class="week" style="grid-template-rows:auto${' auto'.repeat(w.lanes)} 1fr">`;
    w.days.forEach((d, i) => {
      const isToday = +d.date === +today;
      const isPast = d.date < today;
      const col = i + 1;
      h += `<div class="cell ${isToday ? 'today' : ''}" style="grid-column:${col};grid-row:1/-1"></div>`;
      let label;
      if (compact) {
        const showMon = d.date.getDate() === 1 || (wi === 0 && i === 0);
        label = (showMon ? `<span class="mon">${d.date.toLocaleDateString('en-US', { month: 'short' })}</span>` : '') + `<span class="num">${d.date.getDate()}</span>`;
      } else {
        label = `<span class="dow">${d.date.toLocaleDateString('en-US', { weekday: 'short' })}</span><span class="num">${d.date.getDate()}</span>` +
          (d.date.getDate() === 1 ? `<span class="dow">${d.date.toLocaleDateString('en-US', { month: 'short' })}</span>` : '') +
          (isToday ? '<span class="badge">Today</span>' : '');
      }
      h += `<div class="dh ${isPast ? 'past' : ''}" style="grid-column:${col};grid-row:1">${label}</div>`;
      const items = d.items.map((e) => {
        const t = e.allDay ? '' : `<span class="t">${RTC.fmtTime(e.startTime, compact)}</span>`;
        return `<div class="ev ${e.allDay ? 'allday' : ''} ${e.hidden ? 'faint' : ''}${e.flagged ? ' flag' : ''}" style="${cvars(e.color)}">${t}<span class="n">${e.flagged ? '<i class="ti ti-flag"></i> ' : ''}${RTC.esc(e.title)}</span></div>`;
      }).join('');
      h += `<div class="body ${isPast ? 'past' : ''}" style="grid-column:${col};grid-row:${w.lanes + 2}"><div class="inner">${items}</div></div>`;
    });
    w.bars.forEach((b) => {
      const pastBar = b.e.lastDay < today;
      h += `<div class="bar ${b.contL ? 'cl' : ''} ${b.contR ? 'cr' : ''} ${b.e.hidden ? 'faint' : ''} ${pastBar ? 'past' : ''}${b.e.flagged ? ' flag' : ''}" ` +
        `style="grid-column:${b.s + 1}/${b.end + 2};grid-row:${b.lane + 2};${cvars(b.e.color)}">${b.e.flagged ? '<i class="ti ti-flag"></i> ' : ''}${RTC.esc(b.e.title)}</div>`;
    });
    return h + '</section>';
  }

  // "Up next" strip at the top of the Today panel: the next timed event still to come today.
  function updateUpNext() {
    const el = $('upnext');
    if (!el) return;
    const now = new Date(), todayStart = RTC.dayStart(now);
    const next = todayEvents
      .filter((e) => !e.allDay && !e.hidden && e.span === 1 && +e.startDay === +todayStart && e.startTime > now)
      .sort((a, b) => a.startTime - b.startTime)[0];
    if (!next) { el.innerHTML = ''; el.className = ''; return; }
    const mins = Math.ceil((next.startTime - now) / 60000);
    let when = 'at ' + RTC.fmtTime(next.startTime);
    if (mins <= 60) when = mins <= 1 ? 'starting now' : `in ${mins} minutes`;
    el.className = 'upnext' + (mins <= 15 ? ' soon' : '');
    el.innerHTML = `<span class="lbl">Up next</span><span class="nm">${RTC.esc(next.title)}</span><span class="wh">${when}</span>`;
  }

  // Days with more events than fit slowly scroll down and back up.
  function setupScroll() {
    const speed = { slow: 1.6, normal: 1, fast: 0.6 }[settings.scrollSpeed] || 1;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    document.querySelectorAll('.body').forEach((body) => {
      const inner = body.firstElementChild;
      inner.style.animation = 'none';
      const dist = inner.scrollHeight - body.clientHeight + rem * 0.4;
      body.classList.toggle('more', dist > rem * 0.5);
      if (dist > rem * 0.5) {
        inner.style.setProperty('--d', -dist + 'px');
        const secs = (10 + (dist / rem) * 1.2) * speed;
        inner.style.animation = `rtcScroll ${secs.toFixed(1)}s ease-in-out infinite`;
      }
    });
  }

  // ---------- photo slideshow ----------
  // LIVE switch on the settings page: calendar or slideshow until liveUntil, then back to the normal schedule.
  const liveHold = () => (Number(settings.liveUntil || 0) > Date.now() ? settings.liveMode || '' : '');
  const toMin = (s) => { const p = String(s || '0:00').split(':').map(Number); return p[0] * 60 + (p[1] || 0); };

  function wantMode() {
    if (forceMode === 'slides' || forceMode === 'calendar') return forceMode;
    if (forceMode === 'sunday') return 'calendar';
    const live = liveHold();
    if (live === 'calendar' || live === 'slides') return live;
    if (!settings.slideshowOn) return 'calendar';
    const now = new Date(), min = now.getHours() * 60 + now.getMinutes();
    if (now.getDay() === 0 && settings.sundayStart && settings.sundayEnd) // Sunday has its own hours
      return min >= toMin(settings.sundayStart) && min < toMin(settings.sundayEnd) ? 'calendar' : 'slides';
    const onDay = (settings.calDays || []).map(Number).indexOf(now.getDay()) >= 0;
    return onDay && min >= toMin(settings.calStart) && min < toMin(settings.calEnd) ? 'calendar' : 'slides';
  }

  async function updateMode() {
    let want = wantMode();
    if (want === 'slides') { await loadPhotos(); if (!photos.length) want = 'calendar'; } // no photos: keep the calendar up
    const over = $('slover');
    if (over) {
      over.style.display = settings.slideClock ? '' : 'none';
      over.querySelector('.sl-cap').textContent = settings.slideCaption || '';
    }
    if (want === mode) return;
    mode = want;
    document.body.classList.toggle('slides-on', mode === 'slides');
    if (mode === 'slides') { buildSlides(); nextSlide(); } else { clearTimeout(slideTimer); }
  }

  async function loadPhotos(force) {
    if (!force && photosAt && Date.now() - photosAt < 15 * 60000) return;
    try {
      const r = await RTC.get('photos');
      photos = shuffle(r.photos || [], RTC.ymd(new Date()));
      photosAt = Date.now();
      Array.from(photoCache.keys()).forEach((id) => { if (photos.indexOf(id) < 0) forgetPhoto(id); }); // removed from the folder
    } catch (e) { /* keep the old list */ }
  }

  // Same mixed-up order on both TVs, new each day.
  function shuffle(list, seedText) {
    let s = 7;
    for (let i = 0; i < seedText.length; i++) s = (s * 31 + seedText.charCodeAt(i)) >>> 0;
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0;
      const j = s % (i + 1); const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Each photo is downloaded once and kept on the TV (as a small in-memory file),
  // so the slideshow doesn't ask Google for the same photo over and over.
  const MAX_KEPT = 150;
  async function getPhoto(id) {
    if (photoCache.has(id)) return photoCache.get(id);
    const dataUrl = (await RTC.get('photo&id=' + encodeURIComponent(id))).dataUrl;
    let url = dataUrl;
    try { url = URL.createObjectURL(await (await fetch(dataUrl)).blob()); } catch (e) { /* keep the data URL */ }
    photoCache.set(id, url);
    while (photoCache.size > MAX_KEPT) forgetPhoto(photoCache.keys().next().value);
    return url;
  }
  function forgetPhoto(id) {
    const url = photoCache.get(id);
    if (url && url.indexOf('blob:') === 0) URL.revokeObjectURL(url);
    photoCache.delete(id);
  }

  // Which photo now: based on the clock, so the two TVs change together. TV 2 is half a lap ahead.
  const slideSecs = () => Math.max(5, Number(settings.slideSeconds) || 10);
  function slotIndex(offset) {
    const n = Math.floor(Date.now() / 1000 / slideSecs()) + (offset || 0);
    return (n + (SCREEN === 2 ? Math.floor(photos.length / 2) : 0)) % photos.length;
  }

  function buildSlides() {
    if ($('slides')) return;
    const el = document.createElement('div');
    el.id = 'slides';
    el.innerHTML = '<div class="sl" id="sl0"><img alt=""></div><div class="sl" id="sl1"><img alt=""></div>' +
      '<div class="sl-scrim"></div><div class="sl-over" id="slover"><div class="sl-time" id="sltime"></div><div class="sl-cap"></div></div>';
    document.body.appendChild(el);
    updateMode();
    tick();
  }

  async function nextSlide() {
    clearTimeout(slideTimer);
    if (mode !== 'slides' || !photos.length) return;
    const ms = slideSecs() * 1000;
    slideTimer = setTimeout(nextSlide, ms - (Date.now() % ms) + 50);
    if (slideBusy) return;
    slideBusy = true;
    try {
      const url = await getPhoto(photos[slotIndex()]);
      const layer = $('sl' + (1 - showing)), old = $('sl' + showing);
      const img = layer.querySelector('img');
      await new Promise((res) => { img.onload = res; img.onerror = res; img.src = url; });
      layer.classList.toggle('portrait', img.naturalHeight > img.naturalWidth);
      img.style.setProperty('--ox', (20 + Math.random() * 60) + '%');
      img.style.setProperty('--oy', (20 + Math.random() * 60) + '%');
      img.style.animation = 'none';
      void img.offsetWidth;
      img.style.animation = `rtcZoom ${slideSecs() + 3}s ease-out forwards`;
      layer.classList.add('show');
      old.classList.remove('show');
      showing = 1 - showing;
      getPhoto(photos[slotIndex(1)]).catch(() => {}); // get the next one ready
    } catch (e) { /* skip this one; try again next turn */ }
    slideBusy = false;
  }

  // Live preview from the settings page
  window.addEventListener('message', (ev) => {
    const m = ev.data;
    if (!m || m.type !== 'rtc-preview') return;
    overridden = true;
    settings = RTC.withDefaults(m.settings);
    if ('forceMode' in m) forceMode = m.forceMode;
    const go = () => { render(); updateMode(); };
    if ('bannerUrl' in m) {
      bannerVer = settings.bannerVersion || 0;
      trimImage(m.bannerUrl).then((u) => { bannerUrl = u; go(); });
    } else go();
  });

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(render, 300); });

  loadData();
  loadWeather();
  setInterval(tick, 15000);
  setInterval(updateMode, 30000);
  setInterval(loadData, 60000);
  checkForNewCode();
  setInterval(checkForNewCode, 5 * 60000);
  setInterval(loadWeather, 30 * 60000);
})();
