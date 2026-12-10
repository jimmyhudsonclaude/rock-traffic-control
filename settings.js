// Settings page: edit, preview live, then save.
// The same code also runs inside the Rock Admin Dashboard (Office TVs tab). There, window.RTC_HOST
// supplies: prefix (element ids start with it), api (get/post through Google Drive instead of the
// script link), thumbs (still pictures instead of live previews), and a few dashboard-only notes.
(() => {
  const H = window.RTC_HOST || {};
  const api = H.api || RTC;
  const $ = (id) => document.getElementById((H.prefix || '') + id);
  let s = RTC.withDefaults({});
  let savedJson = '';
  let viewKey = '', shortKey = '';
  let photoFolderUrl = '', photoCount = 0, seen = {};
  let previewMode = '';
  let bannerUrl = null;

  // ---------- load ----------
  async function init() {
    try {
      const d = await api.get('admin');
      s = RTC.withDefaults(d.settings);
      viewKey = d.viewKey || '';
      shortKey = d.shortKey || '';
      photoFolderUrl = d.photoFolderUrl || '';
      photoCount = d.photoCount || 0;
      seen = d.seen || {};
      if (s.bannerVersion) { try { bannerUrl = (await api.get('banner')).dataUrl || null; } catch (e) { /* ignore */ } }
    } catch (e) {
      $('main').style.display = 'none';
      $('fatal').style.display = 'block';
      $('save').style.display = 'none';
      if (H.onFail) H.onFail(e);
      return;
    }
    $('main').style.display = '';
    $('fatal').style.display = 'none';
    $('save').style.display = '';
    savedJson = JSON.stringify(s);
    setupPreviews();
    renderAll();
    showLive();
    if (RTC.MOCK && !H.api) setStatus('Preview mode: changes are saved in this browser only', '');
    if (H.onLoad) H.onLoad(d);
  }

  // ---------- previews ----------
  function setupPreviews() {
    if (H.thumbs) { H.thumbs(s, previewMode); return; }
    const k = RTC.key() || 'preview';
    ['pv1', 'pv2'].forEach((id, i) => {
      const f = $(id);
      f.src = `tv.html?screen=${i + 1}&preview=1${RTC.MOCK ? '&mock' : ''}#key=${k}`;
      f.addEventListener('load', () => setTimeout(pushPreview, 150));
    });
    const fit = () => document.querySelectorAll('.pv iframe').forEach((f) => {
      f.style.transform = `scale(${f.parentElement.clientWidth / 1920})`;
    });
    window.addEventListener('resize', fit);
    fit();
  }

  let pt;
  function pushPreview() {
    if (H.thumbs) { H.thumbs(s, previewMode); return; }
    clearTimeout(pt);
    pt = setTimeout(() => {
      ['pv1', 'pv2'].forEach((id) => {
        const w = $(id).contentWindow;
        if (w) w.postMessage({ type: 'rtc-preview', settings: s, bannerUrl, forceMode: previewMode || null }, '*');
      });
    }, 120);
  }

  function changed() {
    const dirty = JSON.stringify(s) !== savedJson;
    $('save').disabled = !dirty;
    if (dirty) setStatus('Unsaved changes', 'dirty');
    pushPreview();
  }

  function setStatus(msg, cls) { const el = $('save-status'); el.textContent = msg; el.className = cls || ''; }

  // ---------- drawing each section ----------
  function renderAll() {
    renderTheme(); renderSunday(); renderHidden(); renderRules(); renderDisplay(); renderBanner(); renderValues(); renderFeeds(); renderSlides(); renderFlags(); renderStatus(); renderLinks();
  }

  function seg(id, value, onPick) {
    const box = $(id);
    box.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', String(b.dataset.v) === String(value));
      b.onclick = () => { onPick(b.dataset.v); seg(id, b.dataset.v, onPick); changed(); };
    });
  }

  // ---------- Sundays ----------
  const SUN_PANELS = [['order', 'Order of Service'], ['jobs', 'Your jobs'], ['questions', 'Questions'], ['lock', 'Lock Up'], ['calendar', 'Today’s calendar'], ['radar', 'Radar']];
  // The Sunday the weekday-look switch applies to: today if it's Sunday, otherwise the coming Sunday.
  function comingSunday() { const d = new Date(); return RTC.addDays(d, (7 - d.getDay()) % 7); }
  function renderSunday() {
    const sun = RTC.ymd(comingSunday());
    const label = comingSunday().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    const weekday = s.sundayWeekday === sun;
    seg('sun-look', weekday ? 'weekday' : 'sunday', (v) => { s.sundayWeekday = v === 'weekday' ? sun : ''; renderSunday(); });
    $('sun-look-hint').textContent = weekday
      ? `${label} will show the regular weekday screens in your chosen theme. It goes back to the Sunday look on its own after that day.`
      : `${label} shows the Sunday screens. Pick Weekday look to show the regular calendar instead, just for that day.`;
    const box = $('sun-panels');
    const on = s.sundayPanels || [];
    box.innerHTML = SUN_PANELS.map(([k, n]) => `<button data-v="${k}" class="${on.includes(k) ? 'on' : ''}">${n}</button>`).join('');
    box.querySelectorAll('button').forEach((b) => b.onclick = () => {
      const k = b.dataset.v, cur = s.sundayPanels || [];
      s.sundayPanels = cur.includes(k) ? cur.filter((x) => x !== k) : SUN_PANELS.map((p) => p[0]).filter((x) => x === k || cur.includes(x));
      renderSunday(); changed();
    });
    seg('sun-weeks', Number(s.sundayTv2Weeks) === 2 ? 2 : 3, (v) => { s.sundayTv2Weeks = +v; });
    $('sun-title').value = s.sundayTitle || '';
    $('sun-title').oninput = (e) => { s.sundayTitle = e.target.value; changed(); };
  }

  function renderTheme() {
    const cur = RTC_THEMES.find(s.theme);
    const box = $('tv-theme');
    box.innerHTML = `<select id="${H.prefix || ''}tv-theme-pick" aria-label="TV theme">${RTC_THEMES.list.map((t) =>
      `<option value="${t.id}"${t.id === cur.id ? ' selected' : ''}>${RTC.esc(t.name)}</option>`).join('')}</select>` +
      `<p class="hint" id="${H.prefix || ''}tv-theme-about">${RTC.esc(cur.about || '')}</p>`;
    $('tv-theme-pick').onchange = (e) => { s.theme = e.target.value; renderTheme(); changed(); };
  }

  function renderHidden() {
    $('hidden-list').innerHTML = s.hidden.map((h, i) =>
      `<span class="chip">${RTC.esc(h)}<button data-i="${i}" aria-label="Stop hiding ${RTC.esc(h)}"><i class="ti ti-x"></i></button></span>`).join('') ||
      '<span class="hint" style="margin:0">Nothing hidden yet.</span>';
    $('hidden-list').querySelectorAll('button').forEach((b) => b.onclick = () => { s.hidden.splice(+b.dataset.i, 1); renderHidden(); changed(); });
    seg('hidden-mode', s.hiddenMode, (v) => { s.hiddenMode = v; });
  }

  function addHidden() {
    const v = $('hidden-new').value.trim();
    if (!v) return;
    if (!s.hidden.some((h) => h.toLowerCase() === v.toLowerCase())) s.hidden.push(v);
    $('hidden-new').value = '';
    renderHidden(); changed();
  }

  function swatches(current, onPick) {
    return Object.entries(RTC.COLORS).map(([name, hex]) =>
      `<button class="sw ${name === current ? 'on' : ''}" data-c="${name}" style="background:${hex}" aria-label="${name}" title="${name}"></button>`).join('');
  }

  function renderRules() {
    $('rules').innerHTML = s.colorRules.map((r, i) =>
      `<div class="rule" data-i="${i}"><input type="text" value="${RTC.esc(r.word)}" placeholder="Word in the event name">` +
      `<div class="swatches">${swatches(r.color)}</div><button class="icon" aria-label="Remove rule"><i class="ti ti-trash"></i></button></div>`).join('');
    $('rules').querySelectorAll('.rule').forEach((row) => {
      const i = +row.dataset.i;
      row.querySelector('input').oninput = (e) => { s.colorRules[i].word = e.target.value; changed(); };
      row.querySelectorAll('.sw').forEach((b) => b.onclick = () => { s.colorRules[i].color = b.dataset.c; renderRules(); changed(); });
      row.querySelector('.icon').onclick = () => { s.colorRules.splice(i, 1); renderRules(); changed(); };
    });
    $('default-color').innerHTML = swatches(s.defaultColor);
    $('default-color').querySelectorAll('.sw').forEach((b) => b.onclick = () => { s.defaultColor = b.dataset.c; renderRules(); changed(); });
  }

  function renderDisplay() {
    $('text-size').value = s.textSize;
    $('text-size-out').textContent = s.textSize + '%';
    $('text-size').oninput = (e) => { s.textSize = +e.target.value; $('text-size-out').textContent = s.textSize + '%'; changed(); };
    seg('scroll-speed', s.scrollSpeed, (v) => { s.scrollSpeed = v; });
    seg('tv2-weeks', s.tv2Weeks, (v) => { s.tv2Weeks = +v; });
    seg('strip-days', s.stripMinDays, (v) => { s.stripMinDays = +v; });
  }

  function renderBanner() {
    $('banner-box').innerHTML = bannerUrl ? `<img src="${bannerUrl}" alt="Current banner">`
      : `<div class="bt"><i class="ti ti-plane"></i>${RTC.esc(s.bannerTitle)}</div>`;
    $('banner-title').value = s.bannerTitle;
    $('banner-remove').style.display = bannerUrl ? '' : 'none';
  }

  function renderFlags() {
    $('flag-list').innerHTML = s.flagWords.map((w, i) =>
      `<span class="chip">${RTC.esc(w)}<button data-i="${i}" aria-label="Stop flagging ${RTC.esc(w)}"><i class="ti ti-x"></i></button></span>`).join('') ||
      '<span class="hint" style="margin:0">No flag words yet.</span>';
    $('flag-list').querySelectorAll('button').forEach((b) => b.onclick = () => { s.flagWords.splice(+b.dataset.i, 1); renderFlags(); changed(); });
  }

  function renderStatus() {
    const ago = (t) => {
      if (!t) return 'hasn\u2019t checked in yet';
      const m = Math.round((Date.now() - t) / 60000);
      if (m < 2) return 'checked in just now';
      if (m < 60) return `checked in ${m} minutes ago`;
      const h = Math.round(m / 60);
      return h < 48 ? `checked in ${h} hour${h === 1 ? '' : 's'} ago` : `last checked in ${new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    };
    $('tv-status').innerHTML = [1, 2].map((n) => {
      const t = seen[n] || seen[String(n)] || 0;
      const ok = t && Date.now() - t < 3600000;
      return `<div style="display:flex;align-items:center;gap:8px;padding:3px 0"><span class="dot" style="width:10px;height:10px;border-radius:50%;background:${ok ? 'var(--ok)' : t ? 'var(--danger)' : 'var(--line)'}"></span>` +
        `<strong>TV ${n}</strong><span class="hint" style="margin:0">${ago(t)}</span></div>`;
    }).join('') + '<p class="hint" style="margin:6px 0 0">If a TV goes quiet for an hour, you get an email (7 AM to 9 PM).</p>';
  }

  function renderSlides() {
    seg('slide-on', String(!!s.slideshowOn), (v) => { s.slideshowOn = v === 'true'; });
    seg('slide-secs', s.slideSeconds, (v) => { s.slideSeconds = +v; });
    seg('slide-clock', String(!!s.slideClock), (v) => { s.slideClock = v === 'true'; });
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const box = $('cal-days');
    box.className = 'seg multi';
    box.innerHTML = days.map((d, i) => `<button data-v="${i}" class="${s.calDays.map(Number).includes(i) ? 'on' : ''}">${d}</button>`).join('');
    box.querySelectorAll('button').forEach((b) => b.onclick = () => {
      const i = +b.dataset.v;
      s.calDays = s.calDays.map(Number).includes(i) ? s.calDays.filter((x) => +x !== i) : s.calDays.concat(i).sort();
      renderSlides(); changed();
    });
    const opts = [];
    for (let m = 0; m < 24 * 60; m += 30) {
      const h = Math.floor(m / 60), mm = m % 60;
      const v = `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
      opts.push(`<option value="${v}">${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}</option>`);
    }
    const keys = { 'cal-start': 'calStart', 'cal-end': 'calEnd', 'sun-start': 'sundayStart', 'sun-end': 'sundayEnd' };
    Object.keys(keys).forEach((id) => {
      const sel = $(id), key = keys[id];
      sel.innerHTML = opts.join('');
      sel.value = s[key];
      sel.onchange = () => { s[key] = sel.value; changed(); };
    });
    $('photo-folder-link').value = s.photoFolder || '';
    $('photo-folder-link').oninput = (e) => { s.photoFolder = e.target.value.trim(); changed(); };
    $('slide-caption').value = s.slideCaption;
    $('slide-caption').oninput = (e) => { s.slideCaption = e.target.value; changed(); };
    $('photo-folder').innerHTML = photoFolderUrl
      ? `<a href="${RTC.esc(photoFolderUrl)}" target="_blank" rel="noopener"><button type="button"><i class="ti ti-folder"></i> Open the photo folder</button></a>` +
        `<p class="hint" style="margin:6px 0 0">${photoCount} photo${photoCount === 1 ? '' : 's'} in the folder. New photos show up within about 15 minutes.</p>`
      : `<p class="hint" style="margin:0">${RTC.MOCK ? 'Preview mode: using sample photos.' : ''}</p>`;
  }

  function renderValues() {
    $('values').innerHTML = s.coreValues.map((v, i) =>
      `<div class="value-row" data-i="${i}"><input type="text" value="${RTC.esc(v)}">` +
      `<button class="icon" aria-label="Remove value"><i class="ti ti-trash"></i></button></div>`).join('');
    $('values').querySelectorAll('.value-row').forEach((row) => {
      const i = +row.dataset.i;
      row.querySelector('input').oninput = (e) => { s.coreValues[i] = e.target.value; changed(); };
      row.querySelector('.icon').onclick = () => { s.coreValues.splice(i, 1); renderValues(); changed(); };
    });
    seg('value-rotation', s.valueRotation, (v) => { s.valueRotation = v; });
  }

  function renderFeeds() {
    $('feeds').innerHTML = s.feeds.map((f, i) =>
      `<div class="value-row" data-i="${i}"><input type="text" value="${RTC.esc(f)}">` +
      `<button class="icon" aria-label="Remove feed"><i class="ti ti-trash"></i></button></div>`).join('') ||
      '<p class="hint">No feeds yet. Paste your Planning Center calendar link below.</p>';
    if (H.feedsHtml) { $('feeds').innerHTML = H.feedsHtml(); return; }
    $('feeds').querySelectorAll('.value-row').forEach((row) => {
      const i = +row.dataset.i;
      row.querySelector('input').oninput = (e) => { s.feeds[i] = e.target.value; changed(); };
      row.querySelector('.icon').onclick = () => { s.feeds.splice(i, 1); renderFeeds(); changed(); };
    });
  }

  function renderLinks() {
    if (H.linksHtml) { $('links').innerHTML = H.linksHtml(); return; }
    const base = location.href.replace(/settings\.html.*$/, '');
    const k = viewKey || 'preview';
    $('links').innerHTML = [1, 2].map((n) => `<strong>TV ${n}</strong><code>${RTC.esc(`${base}tv.html?screen=${n}#key=${k}`)}</code>` +
      (shortKey ? `<span class="hint">Short version for typing on a TV remote:</span><code>jimmyhudsonclaude.github.io/rtc/#${n}${RTC.esc(shortKey)}</code>` : '')).join('');
  }

  // ---------- banner upload ----------
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 2000 / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(file.type === 'image/jpeg' ? c.toDataURL('image/jpeg', 0.9) : c.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('That file could not be read as an image.'));
      img.src = URL.createObjectURL(file);
    });
  }

  async function uploadBanner(file) {
    try {
      setStatus('Uploading banner…', '');
      const dataUrl = await shrinkImage(file);
      const r = await api.post({ action: 'uploadBanner', dataUrl });
      bannerUrl = dataUrl;
      s.bannerVersion = r.settings.bannerVersion;
      const saved = JSON.parse(savedJson); saved.bannerVersion = s.bannerVersion; savedJson = JSON.stringify(saved);
      renderBanner(); changed();
      setStatus('Banner uploaded. The TVs will show it within 5 minutes.', 'ok');
    } catch (e) { setStatus('Banner upload failed: ' + e.message, 'err'); }
  }

  async function removeBanner() {
    try {
      const r = await api.post({ action: 'removeBanner' });
      bannerUrl = null;
      s.bannerVersion = r.settings.bannerVersion;
      const saved = JSON.parse(savedJson); saved.bannerVersion = s.bannerVersion; savedJson = JSON.stringify(saved);
      renderBanner(); changed();
      setStatus('Banner removed. The TVs will show the text title.', 'ok');
    } catch (e) { setStatus('Could not remove the banner: ' + e.message, 'err'); }
  }

  // ---------- save ----------
  async function save() {
    s.colorRules = s.colorRules.filter((r) => r.word.trim());
    s.coreValues = s.coreValues.map((v) => v.trim()).filter(Boolean);
    s.feeds = s.feeds.map((v) => v.trim()).filter(Boolean);
    $('save').disabled = true;
    setStatus(H.savingText || 'Saving…', '');
    try {
      const r = await api.post({ action: 'saveSettings', settings: s });
      s = RTC.withDefaults(r.settings);
      savedJson = JSON.stringify(s);
      renderAll(); pushPreview();
      setStatus('Saved. The TVs will update within 5 minutes.', 'ok');
    } catch (e) {
      $('save').disabled = false;
      setStatus('Save failed: ' + e.message, 'err');
    }
  }

  // ---------- refresh TVs ----------
  async function refreshTvs() {
    const b = $('refresh-tvs');
    b.disabled = true;
    $('refresh-msg').textContent = H.sendingText || 'Sending…';
    try {
      const saved = JSON.parse(savedJson);
      saved.reloadAt = Date.now();
      const r = await api.post({ action: 'saveSettings', settings: saved });
      const fresh = RTC.withDefaults(r.settings);
      savedJson = JSON.stringify(fresh);
      s.reloadAt = fresh.reloadAt; // keep any unsaved edits as they are
      changed();
      $('refresh-msg').textContent = 'Sent. Both TVs will reload within 5 minutes.';
    } catch (e) {
      $('refresh-msg').textContent = 'Could not send: ' + e.message;
    }
    b.disabled = false;
  }

  // ---------- wire up buttons ----------
  $('refresh-tvs').onclick = refreshTvs;

  // ---------- LIVE: put both TVs on the calendar or slideshow for an hour, then back to the normal schedule ----------
  const LIVE_HOURS = 1;
  function liveNow() {
    const saved = savedJson ? JSON.parse(savedJson) : {};
    return Number(saved.liveUntil || 0) > Date.now() ? saved.liveMode || '' : '';
  }
  function showLive(note) {
    if (!savedJson) return;
    const m = liveNow();
    seg('live-mode', m, pickLive);
    const until = Number(JSON.parse(savedJson).liveUntil || 0);
    const t = new Date(until).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    $('live-msg').textContent = (m ? (m === 'calendar' ? 'Calendar' : 'Slideshow') + ' until ' + t + ', then back to the normal schedule.' : 'TVs follow the normal schedule.') + (note ? ' ' + note : '');
  }
  async function pickLive(v) {
    const btns = $('live-mode').querySelectorAll('button');
    btns.forEach((b) => { b.disabled = true; });
    $('live-msg').textContent = H.sendingText || 'Sending…';
    try {
      const saved = JSON.parse(savedJson);
      saved.liveMode = v || '';
      saved.liveUntil = v ? Date.now() + LIVE_HOURS * 3600000 : 0;
      saved.liveSetAt = Date.now();
      delete saved.calendarUntil; // older version of this switch
      const r = await api.post({ action: 'saveSettings', settings: saved });
      const fresh = RTC.withDefaults(r.settings);
      savedJson = JSON.stringify(fresh);
      s.liveMode = fresh.liveMode; s.liveUntil = fresh.liveUntil; s.liveSetAt = fresh.liveSetAt; delete s.calendarUntil; // keep any unsaved edits as they are
      changed();
      showLive('The TVs switch within 5 minutes.');
    } catch (e) {
      showLive();
      $('live-msg').textContent = 'Could not send: ' + e.message;
    }
    btns.forEach((b) => { b.disabled = false; });
  }
  setInterval(() => showLive(), 60000);
  $('hidden-add').onclick = addHidden;
  $('hidden-new').onkeydown = (e) => { if (e.key === 'Enter') addHidden(); };
  $('rule-add').onclick = () => { s.colorRules.push({ word: '', color: 'teal' }); renderRules(); const ins = $('rules').querySelectorAll('input'); ins[ins.length - 1].focus(); };
  $('banner-title').oninput = (e) => { s.bannerTitle = e.target.value; if (!bannerUrl) $('banner-box').querySelector('.bt').lastChild.textContent = e.target.value; changed(); };
  $('banner-upload').onclick = () => $('banner-file').click();
  $('banner-file').onchange = (e) => { if (e.target.files[0]) uploadBanner(e.target.files[0]); e.target.value = ''; };
  $('banner-remove').onclick = removeBanner;
  const addValue = () => {
    const v = $('value-new').value.trim();
    if (!v) return;
    s.coreValues.push(v); $('value-new').value = '';
    renderValues(); changed();
  };
  $('value-add').onclick = addValue;
  $('value-new').onkeydown = (e) => { if (e.key === 'Enter') addValue(); };
  const addFeed = () => {
    const v = $('feed-new').value.trim();
    if (!v) return;
    s.feeds.push(v); $('feed-new').value = '';
    renderFeeds(); changed();
  };
  $('feed-add').onclick = addFeed;
  $('feed-new').onkeydown = (e) => { if (e.key === 'Enter') addFeed(); };
  const addFlag = () => {
    const v = $('flag-new').value.trim();
    if (!v) return;
    if (!s.flagWords.some((w) => w.toLowerCase() === v.toLowerCase())) s.flagWords.push(v);
    $('flag-new').value = '';
    renderFlags(); changed();
  };
  $('flag-add').onclick = addFlag;
  $('flag-new').onkeydown = (e) => { if (e.key === 'Enter') addFlag(); };
  seg('pv-mode', previewMode, (v) => { previewMode = v; pushPreview(); });
  $('save').onclick = save;
  window.addEventListener('beforeunload', (e) => { if (JSON.stringify(s) !== savedJson) { e.preventDefault(); e.returnValue = ''; } });

  if (H.start) H.start({ init, dirty: () => !!savedJson && JSON.stringify(s) !== savedJson });
  else init();
})();
