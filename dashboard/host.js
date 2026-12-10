/* Office TVs tab in the Rock Admin Dashboard: the Rock Traffic Control settings page, run inside the dashboard.
   Built by rock-traffic-control/dashboard/build.py from settings.html + settings.js. Edit those, not the built copy.

   Dashboard pages can't talk to the TV script's web link, so everything goes through two kinds of small files
   in the "Rock Traffic Control" Google Drive folder:
     rtc-state.json     the TV script writes it (settings and TV status; no feed links or TV keys)
     rtc-req-<id>.json  this tab writes one per change (save, banner, refresh, Live switch)
   The script checks the folder every minute, applies the request, and records it in rtc-state.json. */
(() => {
  const FOLDER = '1Mf-NhMsUxB5ibNyuwq2Fp5k4x7RHhlKH';
  const THUMBS = __THUMBS__;
  const MARKUP = __MARKUP__;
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
