// Settings page: edit, preview live, then save.
(() => {
  const $ = (id) => document.getElementById(id);
  let s = RTC.withDefaults({});
  let savedJson = '';
  let calendars = [];
  let viewKey = '';
  let bannerUrl = null;

  // ---------- load ----------
  async function init() {
    try {
      const d = await RTC.get('admin');
      s = RTC.withDefaults(d.settings);
      calendars = d.calendars || [];
      viewKey = d.viewKey || '';
      if (s.bannerVersion) { try { bannerUrl = (await RTC.get('banner')).dataUrl || null; } catch (e) { /* ignore */ } }
    } catch (e) {
      $('main').style.display = 'none';
      $('fatal').style.display = 'block';
      $('save').style.display = 'none';
      return;
    }
    savedJson = JSON.stringify(s);
    setupPreviews();
    renderAll();
    if (RTC.MOCK) setStatus('Preview mode: changes are saved in this browser only', '');
  }

  // ---------- previews ----------
  function setupPreviews() {
    const k = RTC.key() || 'preview';
    ['pv1', 'pv2'].forEach((id, i) => {
      const f = $(id);
      f.src = `tv.html?screen=${i + 1}&preview=1#key=${k}`;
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
    clearTimeout(pt);
    pt = setTimeout(() => {
      ['pv1', 'pv2'].forEach((id) => {
        const w = $(id).contentWindow;
        if (w) w.postMessage({ type: 'rtc-preview', settings: s, bannerUrl }, '*');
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
    renderHidden(); renderRules(); renderDisplay(); renderBanner(); renderVerses(); renderCalendars(); renderLinks();
  }

  function seg(id, value, onPick) {
    const box = $(id);
    box.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', String(b.dataset.v) === String(value));
      b.onclick = () => { onPick(b.dataset.v); seg(id, b.dataset.v, onPick); changed(); };
    });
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

  function renderVerses() {
    $('verses').innerHTML = s.verses.map((v, i) =>
      `<div class="verse" data-i="${i}"><textarea>${RTC.esc(v.text)}</textarea><input type="text" value="${RTC.esc(v.ref)}">` +
      `<button class="icon" aria-label="Remove verse"><i class="ti ti-trash"></i></button></div>`).join('');
    $('verses').querySelectorAll('.verse').forEach((row) => {
      const i = +row.dataset.i;
      row.querySelector('textarea').oninput = (e) => { s.verses[i].text = e.target.value; changed(); };
      row.querySelector('input').oninput = (e) => { s.verses[i].ref = e.target.value; changed(); };
      row.querySelector('.icon').onclick = () => { s.verses.splice(i, 1); renderVerses(); changed(); };
    });
    seg('verse-rotation', s.verseRotation, (v) => { s.verseRotation = v; });
  }

  function renderCalendars() {
    const chosen = s.calendarIds || calendars.filter((c) => c.visible).map((c) => c.id);
    $('cals').innerHTML = calendars.map((c) =>
      `<label class="cal"><input type="checkbox" value="${RTC.esc(c.id)}" ${chosen.includes(c.id) ? 'checked' : ''}>` +
      `<span class="dot" style="background:${RTC.esc(c.color || '#888')}"></span>${RTC.esc(c.name)}</label>`).join('') ||
      '<p class="hint">No calendars found.</p>';
    $('cals').querySelectorAll('input').forEach((cb) => cb.onchange = () => {
      s.calendarIds = [...$('cals').querySelectorAll('input:checked')].map((x) => x.value);
      changed();
    });
  }

  function renderLinks() {
    const base = location.href.replace(/settings\.html.*$/, '');
    const k = viewKey || 'preview';
    $('links').innerHTML = [1, 2].map((n) => `<strong>TV ${n}</strong><code>${RTC.esc(`${base}tv.html?screen=${n}#key=${k}`)}</code>`).join('');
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
      const r = await RTC.post({ action: 'uploadBanner', dataUrl });
      bannerUrl = dataUrl;
      s.bannerVersion = r.settings.bannerVersion;
      const saved = JSON.parse(savedJson); saved.bannerVersion = s.bannerVersion; savedJson = JSON.stringify(saved);
      renderBanner(); changed();
      setStatus('Banner uploaded. The TVs will show it within 5 minutes.', 'ok');
    } catch (e) { setStatus('Banner upload failed: ' + e.message, 'err'); }
  }

  async function removeBanner() {
    try {
      const r = await RTC.post({ action: 'removeBanner' });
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
    s.verses = s.verses.filter((v) => v.text.trim());
    $('save').disabled = true;
    setStatus('Saving…', '');
    try {
      const r = await RTC.post({ action: 'saveSettings', settings: s });
      s = RTC.withDefaults(r.settings);
      savedJson = JSON.stringify(s);
      renderAll(); pushPreview();
      setStatus('Saved. The TVs will update within 5 minutes.', 'ok');
    } catch (e) {
      $('save').disabled = false;
      setStatus('Save failed: ' + e.message, 'err');
    }
  }

  // ---------- wire up buttons ----------
  $('hidden-add').onclick = addHidden;
  $('hidden-new').onkeydown = (e) => { if (e.key === 'Enter') addHidden(); };
  $('rule-add').onclick = () => { s.colorRules.push({ word: '', color: 'teal' }); renderRules(); const ins = $('rules').querySelectorAll('input'); ins[ins.length - 1].focus(); };
  $('banner-title').oninput = (e) => { s.bannerTitle = e.target.value; if (!bannerUrl) $('banner-box').querySelector('.bt').lastChild.textContent = e.target.value; changed(); };
  $('banner-upload').onclick = () => $('banner-file').click();
  $('banner-file').onchange = (e) => { if (e.target.files[0]) uploadBanner(e.target.files[0]); e.target.value = ''; };
  $('banner-remove').onclick = removeBanner;
  $('verse-add').onclick = () => {
    const text = $('verse-text').value.trim(), ref = $('verse-ref').value.trim();
    if (!text || !ref) { setStatus('Add both the verse and the reference.', 'err'); return; }
    s.verses.push({ text, ref }); $('verse-text').value = ''; $('verse-ref').value = '';
    renderVerses(); changed();
  };
  $('save').onclick = save;
  window.addEventListener('beforeunload', (e) => { if (JSON.stringify(s) !== savedJson) { e.preventDefault(); e.returnValue = ''; } });

  init();
})();
