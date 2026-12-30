/* Office TVs tab in the Rock Admin Dashboard: the Rock Traffic Control settings page, run inside the dashboard.
   Built by rock-traffic-control/dashboard/build.py from settings.html + settings.js. Edit those, not the built copy.

   Dashboard pages can't talk to the TV script's web link, so everything goes through two kinds of small files
   in the "Rock Traffic Control" Google Drive folder:
     rtc-state.json     the TV script writes it (settings and TV status; no feed links or TV keys)
     rtc-req-<id>.json  this tab writes one per change (save, banner, refresh, Live switch)
   The script checks the folder every minute, applies the request, and records it in rtc-state.json. */
(() => {
  const FOLDER = '1Mf-NhMsUxB5ibNyuwq2Fp5k4x7RHhlKH';
  const THUMBS = {"christmas-village-1": "922aa1fb368817c0a076bf5265a37ecd", "christmas-village-2": "4894ad03bb173aeac027a73cccacd8d4", "clockmakers-workshop-1": "abc32c645f77b6ece89bc710aa95e2b8", "clockmakers-workshop-2": "198ad6b0e427587d06bb33de537fa5ec", "deep-sea-station-1": "13a81797bde5dd878deb04b633ab49a1", "deep-sea-station-2": "15ad592c2fea461567d12a650be50456", "dinosaur-dig-1": "82d33704589285660f7e456348416f23", "dinosaur-dig-2": "5a9deb4ad37ff029c7524e3f0f6f549c", "firefly-camp-1": "13cf8de291f36f40dcf86b8f42aade43", "firefly-camp-2": "8dd8d6972dc858e1e88c62921a81d486", "flightpath-1": "3ceeb065daf882dc674f8f2f90b9bccf", "flightpath-2": "54ca39d50e1c6126eb8e7368048cce0b", "forest-village-1": "e899b92320f50d788e753cd9767d33ea", "forest-village-2": "aec31696944197e0b23e304cb7b99be3", "frosted-glass-1": "940b5a1df79e51ec6784bfa6f7a12924", "frosted-glass-2": "3947141b5a8be3448d1975e5741685c1", "grand-railway-1": "0d49cac85146b7a87a184fa8587c4886", "grand-railway-2": "53354b2db78013d23b82b8b8a55fca8d", "great-aquarium-1": "925b3ee3b1dfe1411cfecd7ec8d3b81f", "great-aquarium-2": "53e203e2936a3a01e4dff6280ab19446", "lazy-beach-1": "4bfdb04833f2e162e15b646ba696c557", "lazy-beach-2": "5abf0c9743131cc1aa7777d6153cfd7f", "midnight-arcade-1": "9c5d4ac362e9efe09e62ca314a07601d", "midnight-arcade-2": "35d35b075024c12470446cf4f384eb22", "orbital-hangar-1": "d3e501f922a1f477c0eb7ac99a0c2d5a", "orbital-hangar-2": "95a697f300e6e00e4f497c82e7f1faec", "original-1": "d188f67907947238c435e569cfa4c302", "original-2": "44cd3b2289a9b3b180f7a835ece8f7a6", "pixel-shire-1": "52732d4c134293f0e5b482e8951fe90d", "pixel-shire-2": "3561f3aa2819818798b28c6fefde1c11", "platform-world-1": "68fde3f2d3c6d63a7d0e6f1bf9c5db01", "platform-world-2": "5a5455900fb44450551386cad0a9817c", "rainy-bookshop-1": "ac0596687b9b36e1b91dd736c4a554c8", "rainy-bookshop-2": "b1cced0b6f46afe6af081854d18ad2e6", "retro-airfield-1": "67cdc6a517c4c2db53f3ce7a949caf1a", "retro-airfield-2": "ce52a2007ff00bd06ceb9e0a5e4bb351", "saturday-morning-cartoons-1": "48c50a934261d0649ea9060fc530abcd", "saturday-morning-cartoons-2": "88fd7ffd2ef2c3e1209f55aacba20161", "slides-1": "4ad6dfa78db5ad7e1016037c91a8fd75", "slides-2": "176a6fcb033c5e45f85e4a819c861940", "sunday-1": "60a044faba1d046fb0075a45bfbee091", "sunday-2": "1fda21834a78f2d72550bf70c844b48e", "wild-west-1": "e9959d20a566a2a380ceb0d38e6df923", "wild-west-2": "3595ee6d329028a9a4a94019ab5943cd"};
  const MARKUP = "<div class=\"top\"><div class=\"top-in\">\n  <h1><i class=\"ti ti-plane\"></i>Office TVs</h1>\n  <span id=\"rtc-pulse\" class=\"hint\"></span><div id=\"rtc-save-status\"></div>\n  <button class=\"primary\" id=\"rtc-save\" disabled>Save</button>\n</div></div>\n<div id=\"rtc-fatal\">\n  <h2>This settings link isn't working</h2>\n  <p class=\"hint\">Make sure you opened the full link, including everything after the # sign. If it still fails, ask Sam to check the Google script.</p>\n</div>\n<div class=\"rtc-main\" id=\"rtc-main\">\n  <div style=\"display:flex;align-items:center;gap:12px;flex-wrap:wrap\">\n    <span class=\"pv-label\" style=\"margin:0\">Preview</span>\n    <div class=\"seg\" id=\"rtc-pv-mode\"><button data-v=\"\">Right now</button><button data-v=\"calendar\">Calendar</button><button data-v=\"slides\">Slideshow</button><button data-v=\"sunday\">Sundays</button></div>\n    <span class=\"pv-label\" style=\"margin:0 0 0 18px\">Live</span>\n    <div class=\"seg\" id=\"rtc-live-mode\"><button data-v=\"\">Normal schedule</button><button data-v=\"calendar\">Calendar</button><button data-v=\"slides\">Slideshow</button></div>\n    <span class=\"hint\" id=\"rtc-live-msg\" style=\"margin:0\"></span>\n  </div>\n  <section class=\"previews\">\n    <div><div class=\"pv-label\">TV 1 &middot; this week and next</div><div class=\"pv\"><iframe id=\"rtc-pv1\" title=\"TV 1 preview\"></iframe></div></div>\n    <div><div class=\"pv-label\">TV 2 &middot; coming up</div><div class=\"pv\"><iframe id=\"rtc-pv2\" title=\"TV 2 preview\"></iframe></div></div>\n  </section>\n  <section class=\"card\">\n    <h2><i class=\"ti ti-brush\"></i>TV theme</h2>\n    <p class=\"hint\">The look of both TVs. Your events and settings stay the same in every theme. After you save, both TVs switch within 5 minutes on their own (or press \"Refresh TVs now\" below). On Sundays the TVs use the Original look (see Sundays below). To see a theme on a Sunday, pick Calendar in the pictures above.</p>\n    <div class=\"themes\" id=\"rtc-tv-theme\"></div>\n  </section>\n  <section class=\"card\">\n    <h2><i class=\"ti ti-building-church\"></i>Sundays</h2>\n    <p class=\"hint\">Sunday mornings, TV 1 shows the Sunday screen and TV 2 shows the weeks ahead, always in the Original look. Pick Sundays in the preview above to see your changes.</p>\n    <div class=\"grid2\" style=\"gap:8px 28px\">\n      <div>\n        <div class=\"field\"><label>This Sunday</label>\n          <div class=\"seg\" id=\"rtc-sun-look\"><button data-v=\"sunday\">Sunday look</button><button data-v=\"weekday\">Weekday look</button></div>\n          <p class=\"hint\" style=\"margin:6px 0 0\" id=\"rtc-sun-look-hint\"></p></div>\n        <div class=\"field\"><label>Sunday morning hours</label>\n          <div class=\"addrow\" style=\"align-items:center;max-width:360px\"><select id=\"rtc-sun-start\"></select><span>to</span><select id=\"rtc-sun-end\"></select></div>\n          <p class=\"hint\" style=\"margin:6px 0 0\">The slideshow runs the rest of Sunday.</p></div>\n        <div class=\"field\" style=\"margin:0\"><label for=\"rtc-sun-title\">Heading on TV 1</label><input type=\"text\" id=\"rtc-sun-title\"></div>\n      </div>\n      <div>\n        <div class=\"field\"><label>Boxes on TV 1</label>\n          <div class=\"seg multi\" id=\"rtc-sun-panels\" style=\"flex-wrap:wrap\"></div>\n          <p class=\"hint\" style=\"margin:6px 0 0\">Tap to turn a box on or off. The others stretch to fill the space.</p></div>\n        <div class=\"field\" style=\"margin:0\"><label>TV 2 shows</label>\n          <div class=\"seg\" id=\"rtc-sun-weeks\"><button data-v=\"2\">2 weeks</button><button data-v=\"3\">3 weeks</button></div></div>\n      </div>\n    </div>\n  </section>\n  <div class=\"grid2\">\n    <section class=\"card\">\n      <h2><i class=\"ti ti-eye-off\"></i>Hidden events</h2>\n      <p class=\"hint\">Routine events you don't need to see. The name has to match exactly, so a special one like \"Recovery at The Rock Thanksgiving Meal\" still shows.</p>\n      <div class=\"chips\" id=\"rtc-hidden-list\"></div>\n      <div class=\"addrow\"><input type=\"text\" id=\"rtc-hidden-new\" placeholder=\"Wednesday Noon Prayer\"><button id=\"rtc-hidden-add\">Add</button></div>\n      <div class=\"field\" style=\"margin:16px 0 0\"><label>Hidden events should</label>\n        <div class=\"seg\" id=\"rtc-hidden-mode\"><button data-v=\"hide\">Disappear</button><button data-v=\"faint\">Show faintly</button></div></div>\n    </section>\n    <section class=\"card\">\n      <h2><i class=\"ti ti-flag\"></i>Heads-up flags</h2>\n      <p class=\"hint\">Events with any of these words in the name get a flag and a yellow outline, so they stand out.</p>\n      <div class=\"chips\" id=\"rtc-flag-list\"></div>\n      <div class=\"addrow\"><input type=\"text\" id=\"rtc-flag-new\" placeholder=\"Wedding\"><button id=\"rtc-flag-add\">Add</button></div>\n    </section>\n    <section class=\"card\">\n      <h2><i class=\"ti ti-palette\"></i>Event colors</h2>\n      <p class=\"hint\">If an event's name contains the word, it gets that color. The first match wins.</p>\n      <div id=\"rtc-rules\"></div>\n      <button id=\"rtc-rule-add\" style=\"margin-top:4px\"><i class=\"ti ti-plus\"></i> Add a color rule</button>\n      <div class=\"field\" style=\"margin:16px 0 0\"><label>Everything else</label><div class=\"swatches\" id=\"rtc-default-color\"></div></div>\n    </section>\n    <section class=\"card\">\n      <h2><i class=\"ti ti-adjustments\"></i>Display</h2>\n      <p class=\"hint\">&nbsp;</p>\n      <div class=\"field\"><label>Text size</label>\n        <div class=\"range\"><input type=\"range\" id=\"rtc-text-size\" min=\"70\" max=\"150\" step=\"5\"><span id=\"rtc-text-size-out\" style=\"min-width:48px\"></span></div></div>\n      <div class=\"field\"><label>Packed days scroll</label>\n        <div class=\"seg\" id=\"rtc-scroll-speed\"><button data-v=\"slow\">Slow</button><button data-v=\"normal\">Normal</button><button data-v=\"fast\">Fast</button></div></div>\n      <div class=\"field\"><label>TV 2 shows</label>\n        <div class=\"seg\" id=\"rtc-tv2-weeks\"><button data-v=\"3\">3 weeks</button><button data-v=\"4\">4 weeks</button><button data-v=\"5\">5 weeks</button></div></div>\n      <div class=\"field\" style=\"margin:0\"><label>Move long events to the \"Ongoing\" strip when they last</label>\n        <div class=\"seg\" id=\"rtc-strip-days\"><button data-v=\"7\">1 week+</button><button data-v=\"14\">2 weeks+</button><button data-v=\"21\">3 weeks+</button><button data-v=\"0\">Never</button></div></div>\n    </section>\n    <section class=\"card\">\n      <h2><i class=\"ti ti-photo\"></i>Banner</h2>\n      <p class=\"hint\">Shows at the top left of TV 1. Best size: 1800 &times; 300 pixels, PNG with a see-through background. Make it in Canva and upload it here.</p>\n      <div class=\"banner-box\" id=\"rtc-banner-box\"></div>\n      <div class=\"addrow\" style=\"flex-wrap:wrap\">\n        <button id=\"rtc-banner-upload\"><i class=\"ti ti-upload\"></i> Upload image</button>\n        <button id=\"rtc-banner-remove\"><i class=\"ti ti-trash\"></i> Use text instead</button>\n        <input type=\"file\" id=\"rtc-banner-file\" accept=\"image/*\" hidden>\n      </div>\n      <div class=\"field\" style=\"margin:16px 0 0\"><label for=\"rtc-banner-title\">Text title (used when there's no image)</label><input type=\"text\" id=\"rtc-banner-title\"></div>\n    </section>\n  </div>\n  <section class=\"card\">\n    <h2><i class=\"ti ti-slideshow\"></i>Photo slideshow</h2>\n    <p class=\"hint\">Outside calendar hours, the TVs show church photos. Add photos by dropping them in the photo folder in Google Drive. If the folder is empty, the calendar stays up.</p>\n    <div class=\"grid2\" style=\"gap:8px 28px\">\n      <div>\n        <div class=\"field\"><label>Slideshow</label>\n          <div class=\"seg\" id=\"rtc-slide-on\"><button data-v=\"true\">On</button><button data-v=\"false\">Off (calendar all the time)</button></div></div>\n        <div class=\"field\"><label>Show the calendar on these days</label>\n          <div class=\"seg\" id=\"rtc-cal-days\"></div></div>\n        <div class=\"field\"><label>Calendar hours</label>\n          <div class=\"addrow\" style=\"align-items:center;max-width:360px\"><select id=\"rtc-cal-start\"></select><span>to</span><select id=\"rtc-cal-end\"></select></div>\n          <p class=\"hint\" style=\"margin:6px 0 0\">The slideshow runs the rest of the time.</p></div>\n        <p class=\"hint\" style=\"margin:0\">Sunday hours are in the Sundays section.</p>\n      </div>\n      <div>\n        <div class=\"field\"><label>Each photo shows for</label>\n          <div class=\"seg\" id=\"rtc-slide-secs\"><button data-v=\"6\">6 sec</button><button data-v=\"10\">10 sec</button><button data-v=\"15\">15 sec</button><button data-v=\"20\">20 sec</button></div></div>\n        <div class=\"field\"><label>Corner clock and name</label>\n          <div class=\"seg\" id=\"rtc-slide-clock\"><button data-v=\"true\">Show</button><button data-v=\"false\">Hide</button></div></div>\n        <div class=\"field\"><label for=\"rtc-slide-caption\">Name under the clock</label><input type=\"text\" id=\"rtc-slide-caption\"></div>\n        <div class=\"field\"><label for=\"rtc-photo-folder-link\">Photo folder (Google Drive link)</label><input type=\"text\" id=\"rtc-photo-folder-link\" placeholder=\"https://drive.google.com/drive/folders/...\"></div>\n        <div class=\"field\" style=\"margin:0\" id=\"rtc-photo-folder\"></div>\n      </div>\n    </div>\n  </section>\n  <section class=\"card\">\n    <h2><i class=\"ti ti-heart-handshake\"></i>Core values</h2>\n    <p class=\"hint\">Shown one at a time at the bottom of TV 2.</p>\n    <div id=\"rtc-values\"></div>\n    <div class=\"value-row\"><input type=\"text\" id=\"rtc-value-new\" placeholder=\"We Are Real\"><button id=\"rtc-value-add\">Add</button></div>\n    <div class=\"field\" style=\"margin:16px 0 0\"><label>Change the value shown</label>\n      <div class=\"seg\" id=\"rtc-value-rotation\"><button data-v=\"daily\">Every day</button><button data-v=\"weekly\">Every week</button></div></div>\n  </section>\n  <div class=\"grid2\">\n    <section class=\"card\">\n      <h2><i class=\"ti ti-calendar\"></i>Calendar feeds</h2>\n      <p class=\"hint\">Planning Center subscription links (they start with webcal://). Keep these private.</p>\n      <div id=\"rtc-feeds\"></div>\n      <div class=\"value-row\"><input type=\"text\" id=\"rtc-feed-new\" placeholder=\"webcal://calendar.planningcenteronline.com/icals/...\"><button id=\"rtc-feed-add\">Add</button></div>\n    </section>\n    <section class=\"card links\">\n      <h2><i class=\"ti ti-device-tv\"></i>TV links</h2>\n      <p class=\"hint\">Each Fire Stick opens one of these. Keep them private, since anyone with the link can see the calendar.</p>\n      <div id=\"rtc-tv-status\" style=\"margin-bottom:12px\"></div>\n      <div style=\"display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px\"><button id=\"rtc-refresh-tvs\"><i class=\"ti ti-refresh\"></i> Refresh TVs now</button><span class=\"hint\" id=\"rtc-refresh-msg\" style=\"margin:0\">Both TVs reload within 5 minutes.</span></div>\n      <div id=\"rtc-links\"></div>\n    </section>\n  </div>\n</div>\n";
  const app = document.getElementById('rtc-app');
  if (!app) return;
  app.innerHTML = MARKUP;
  document.getElementById('rtc-main').style.display = 'none'; // shown once the settings load
  const feedRow = document.getElementById('rtc-feed-new'); // feed links stay on the settings page
  if (feedRow && feedRow.closest('.value-row')) feedRow.closest('.value-row').style.display = 'none';
  document.getElementById('rtc-pulse').textContent = 'Loading the TV settings from Google Drive…';
  const el = (id) => document.getElementById('rtc-' + id);
  let state = null;

  // ---------- Google Drive (the dashboard's connector) ----------
  const mcpP = () => claude.use('mcp').then((m) => { if (!m) throw new Error('The Google Drive connection is turned off for this dashboard.'); return m; });
  const call = async (tool, args) => (await mcpP()).callTool('Google Drive', tool, args, { cache: false });
  const pick = (v, ok, depth) => { // find the JSON object we want, whatever shape the connector answers in
    if (v == null || depth > 8) return null;
    if (typeof v === 'string') {
      let t = v.trim().replace(/\\([\[\]_*#~`>|+.!(){}-])/g, '$1');
      if (t[0] !== '{' && /^[A-Za-z0-9+/=\s]+$/.test(t) && t.length > 16) { try { t = new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s+/g, '')), (c) => c.charCodeAt(0))).trim(); } catch (e) { return null; } }
      if (t[0] !== '{' && t[0] !== '[') return null;
      try { return pick(JSON.parse(t), ok, depth + 1); } catch (e) { return null; }
    }
    if (Array.isArray(v)) { for (const x of v) { const f = pick(x, ok, depth + 1); if (f) return f; } return null; }
    if (typeof v === 'object') {
      if (ok(v)) return v;
      for (const k of Object.keys(v)) { const f = pick(v[k], ok, depth + 1); if (f) return f; }
    }
    return null;
  };
  const isState = (v) => v && typeof v === 'object' && v.settings && typeof v.settings === 'object' && Array.isArray(v.done);

  async function readState() {
    const r = await call('search_files', { query: "title = 'rtc-state.json' and parentId = '" + FOLDER + "' and trashed = false", excludeContentSnippets: true, pageSize: 5, orderBy: 'modifiedTime desc' });
    const files = (r && r.payload && Array.isArray(r.payload.files)) ? r.payload.files.filter((f) => f && f.title === 'rtc-state.json') : [];
    if (!files.length) throw new Error("The TV script hasn't written its first update yet. Run setup() in the Rock Traffic Control script once (see the README).");
    let st = null;
    try { st = pick(await call('download_file_content', { fileId: files[0].id }), isState, 0); } catch (e) { /* try the other way */ }
    if (!st) st = pick(await call('read_file_content', { fileId: files[0].id }), isState, 0);
    if (!st) throw new Error("Couldn't read the TV script's update file.");
    state = st;
    showPulse();
    return st;
  }

  async function send(body) {
    const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2));
    await call('create_file', {
      title: 'rtc-req-' + id + '.json', parentId: FOLDER, contentMimeType: 'application/json', disableConversionToGoogleType: true,
      textContent: JSON.stringify(Object.assign({}, body, { id, at: Date.now(), source: 'dashboard' }))
    });
    // Wait for the script's every-minute check to pick it up (usually under a minute).
    const until = Date.now() + 150000;
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, 8000));
      let st; try { st = await readState(); } catch (e) { continue; }
      const d = (st.done || []).find((x) => x.id === id);
      if (d && d.ok) return { ok: true, settings: st.settings };
      if (d) throw new Error(d.error || 'The TV script could not make that change.');
    }
    throw new Error("Sent, but the TV script hasn't picked it up yet. It will apply within a few minutes if the script's every-minute timer is on.");
  }

  const BANNER_NOTE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="80"><text x="0" y="50" fill="#cbd5e1" font-family="sans-serif" font-size="22">Banner image uploaded (it shows on the TVs)</text></svg>');

  // ---------- the hooks settings.js uses ----------
  window.RTC_CONFIG = { apiUrl: 'dashboard' };
  window.RTC_HOST = {
    prefix: 'rtc-',
    savingText: 'Saving… (takes about a minute)',
    sendingText: 'Sending… (takes about a minute)',
    api: {
      async get(action) {
        if (action === 'admin') {
          const st = await readState();
          return { settings: st.settings, viewKey: '', shortKey: '', photoFolderUrl: st.photoFolderUrl || '', photoCount: st.photoCount || 0, seen: st.seen || {} };
        }
        if (action === 'banner') return { dataUrl: state && state.settings && state.settings.bannerVersion ? BANNER_NOTE : null };
        return {};
      },
      post: send
    },
    thumbs(s, mode) {
      const sunday = mode === 'sunday' || (!mode && new Date().getDay() === 0 && s.sundayWeekday !== RTC.ymd(new Date()));
      const slides = mode === 'slides';
      const theme = (window.RTC_THEMES && RTC_THEMES.find(s.theme).id) || 'original';
      [1, 2].forEach((n) => {
        const box = app.querySelectorAll('.pv')[n - 1];
        if (!box) return;
        let img = box.querySelector('img');
        if (!img) { box.innerHTML = '<img alt="">'; img = box.querySelector('img'); }
        const key = slides ? 'slides-' + n : sunday ? 'sunday-' + n : theme + '-' + n;
        img.src = '/_blob/' + (THUMBS[key] || THUMBS['original-' + n]);
        img.alt = 'TV ' + n + ': ' + (slides ? 'slideshow' : sunday ? 'Sunday screen' : RTC_THEMES.find(s.theme).name + ' theme');
      });
    },
    feedsHtml() {
      const n = state ? state.feedCount || 0 : 0;
      return '<p class="hint" style="margin:0">' + n + ' Planning Center calendar feed' + (n === 1 ? '' : 's') + ' connected. The feed links are private, so they stay on the settings page and never pass through Google Drive. Add or change them there.</p>';
    },
    linksHtml() {
      return '<p class="hint" style="margin:0">The TV links hold private keys, so they only show on the Rock Traffic Control settings page.</p>';
    },
    onFail(e) {
      const f = el('fatal');
      if (f) f.innerHTML = '<h2>Couldn’t load the TV settings</h2><p class="hint">' + RTC.esc(String(e && e.message || e)) + '</p><button type="button" id="rtc-retry">Try again</button>';
      const b = el('retry'); if (b) b.onclick = () => window.tvOpen();
    },
    start(ctl) {
      let started = false;
      // The dashboard calls this each time the Office TVs tab opens. Reload unless there are unsaved edits.
      window.tvOpen = () => { if (!started || !ctl.dirty()) { started = true; ctl.init(); } };
    }
  };

  function showPulse() {
    const p = el('pulse');
    if (!p || !state) return;
    const m = state.checkedAt ? Math.round((Date.now() - state.checkedAt) / 60000) : null;
    p.textContent = m == null ? '' : m > 20 ? "The TV script hasn't checked in for " + m + ' minutes. Is its every-minute timer on?' : 'Connected to the TV script.';
    p.className = 'hint' + (m != null && m > 20 ? ' warn' : '');
  }
})();
