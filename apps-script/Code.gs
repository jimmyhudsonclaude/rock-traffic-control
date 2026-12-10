/**
 * Rock Traffic Control: the Google side.
 * Reads the Planning Center calendar feed, stores the settings, and hands both to the TV pages.
 *
 * First time: run setup() once from the editor, then deploy as a web app
 * (Execute as: Me, Who has access: Anyone). See the README.
 */

const SP = PropertiesService.getScriptProperties();
const CACHE_SECONDS = 300; // calendar is re-read at most every 5 minutes

// ---------- one-time setup ----------
function setup() {
  if (!SP.getProperty('VIEW_KEY')) SP.setProperty('VIEW_KEY', newKey_());
  if (!SP.getProperty('ADMIN_KEY')) SP.setProperty('ADMIN_KEY', newKey_());
  // These lines make Google ask for Drive, web-fetch, and email permission now.
  DriveApp.getRootFolder();
  MailApp.getRemainingDailyQuota();
  // Hourly "is each TV still working?" check (replaces any older copy of the timer).
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'checkScreens') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('checkScreens').timeBased().everyHours(1).create();
  // Every-minute mailbox check for the Rock Admin Dashboard (see dashboardSync below).
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'dashboardSync') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dashboardSync').timeBased().everyMinutes(1).create();
  dashboardSync();
  UrlFetchApp.fetch('https://calendar.planningcenteronline.com', { muteHttpExceptions: true });
  UrlFetchApp.fetch('https://api.planningcenteronline.com', { muteHttpExceptions: true });
  Logger.log('TV key: ' + SP.getProperty('VIEW_KEY'));
  Logger.log('Settings key: ' + SP.getProperty('ADMIN_KEY'));
}

function newKey_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40);
}

function role_(key) {
  if (!key) return null;
  if (key === SP.getProperty('ADMIN_KEY')) return 'admin';
  if (key === SP.getProperty('VIEW_KEY')) return 'view';
  if (key === shortKey_()) return 'view';
  return null;
}

// A short, easy-to-type TV key for typing a link with a TV remote (no look-alike letters).
function shortKey_() {
  let k = SP.getProperty('SHORT_KEY');
  if (!k) {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    k = '';
    for (let i = 0; i < 8; i++) k += chars.charAt(Math.floor(Math.random() * chars.length));
    SP.setProperty('SHORT_KEY', k);
  }
  return k;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- web requests ----------
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    const role = role_(p.key);
    if (!role) return json_({ error: 'not-authorized' });
    if (p.action === 'display') {
      if (p.screen === '1' || p.screen === '2') SP.setProperty('SEEN_' + p.screen, String(Date.now()));
      const d = getDisplay_();
      d.settings = withLive_(d.settings || {});
      return json_(d);
    }
    if (p.action === 'banner') return json_({ dataUrl: getBanner_() });
    if (p.action === 'photos') return json_({ photos: listPhotos_() });
    if (p.action === 'photo') return json_({ dataUrl: getPhoto_(p.id) });
    if (p.action === 'admin') {
      if (role !== 'admin') return json_({ error: 'not-authorized' });
      const folder = slideshowFolder_();
      return json_({ settings: withLive_(getSettings_()), viewKey: SP.getProperty('VIEW_KEY'), shortKey: shortKey_(),
        photoFolderUrl: folder.getUrl(), photoCount: listPhotos_().length,
        seen: { '1': Number(SP.getProperty('SEEN_1')) || 0, '2': Number(SP.getProperty('SEEN_2')) || 0 } });
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (role_(body.key) !== 'admin') return json_({ error: 'not-authorized' });
    if (body.action === 'saveSettings') return json_({ ok: true, settings: saveSettings_(body.settings) });
    if (body.action === 'uploadBanner') return json_({ ok: true, settings: saveBanner_(body.dataUrl) });
    if (body.action === 'removeBanner') return json_({ ok: true, settings: removeBanner_() });
    return json_({ error: 'unknown-action' });
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  }
}

// ---------- settings ----------
function getSettings_() {
  const raw = SP.getProperty('SETTINGS');
  return raw ? JSON.parse(raw) : {};
}

function putSettings_(s) {
  const raw = JSON.stringify(s);
  if (raw.length > 8500) throw new Error('Settings are too large. Try removing a few hidden events or color rules.');
  SP.setProperty('SETTINGS', raw);
  CacheService.getScriptCache().removeAll(['display', 'display-last', 'photos', 'sunday']);
  return s;
}

function saveSettings_(incoming) {
  const current = getSettings_();
  const s = incoming || {};
  s.bannerVersion = current.bannerVersion || 0; // only the banner buttons change this
  if (Number(s.liveSetAt || 0) > Number(current.liveSetAt || 0)) writeLiveNote_(s); // LIVE switch used on the settings page
  return withLive_(putSettings_(s));
}

// ---------- LIVE switch from the Rock Admin Dashboard ----------
// The dashboard can't call this script, so it saves a small Drive file named rtc-live.json:
// {"mode": "calendar" | "slides" | "", "until": <ms>, "setAt": <ms>}.
// Whichever was picked last (dashboard or settings page) wins.
const LIVE_FILE = 'rtc-live.json';

function liveFile_() {
  const files = bannerFolder_().searchFiles("title = '" + LIVE_FILE + "' and trashed = false"); // the "Rock Traffic Control" folder
  let newest = null;
  while (files.hasNext()) {
    const f = files.next();
    if (!newest || f.getLastUpdated() > newest.getLastUpdated()) newest = f;
  }
  return newest;
}

function liveNote_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('live-note');
  if (hit) return JSON.parse(hit);
  let note = {};
  try {
    const f = liveFile_();
    if (f) note = JSON.parse(f.getBlob().getDataAsString() || '{}') || {};
  } catch (e) { /* unreadable: ignore it */ }
  cache.put('live-note', JSON.stringify(note), 60);
  return note;
}

function withLive_(s) {
  const n = liveNote_();
  if (Number(n.setAt || 0) > Number(s.liveSetAt || 0)) {
    s.liveMode = n.mode === 'calendar' || n.mode === 'slides' ? n.mode : '';
    s.liveUntil = Number(n.until) || 0;
    s.liveSetAt = Number(n.setAt);
  }
  return s;
}

// Keep the dashboard's file in step when the switch is used on the settings page.
function writeLiveNote_(s) {
  const note = { mode: s.liveMode || '', until: Number(s.liveUntil) || 0, setAt: Number(s.liveSetAt) || 0, source: 'settings' };
  try {
    const f = liveFile_();
    if (f) f.setContent(JSON.stringify(note));
  } catch (e) { /* the dashboard will still show its own last choice */ }
  CacheService.getScriptCache().put('live-note', JSON.stringify(note), 60);
}

// ---------- banner image (kept in a Drive folder) ----------
function bannerFolder_() {
  const id = SP.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* folder was removed */ } }
  const f = DriveApp.createFolder('Rock Traffic Control');
  SP.setProperty('FOLDER_ID', f.getId());
  return f;
}

function saveBanner_(dataUrl) {
  const m = /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(dataUrl || '');
  if (!m) throw new Error('That does not look like an image.');
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'tv-banner');
  const file = bannerFolder_().createFile(blob);
  const old = SP.getProperty('BANNER_FILE_ID');
  if (old) { try { DriveApp.getFileById(old).setTrashed(true); } catch (e) { /* already gone */ } }
  SP.setProperty('BANNER_FILE_ID', file.getId());
  const s = getSettings_();
  s.bannerVersion = Date.now();
  return putSettings_(s);
}

function removeBanner_() {
  const old = SP.getProperty('BANNER_FILE_ID');
  if (old) { try { DriveApp.getFileById(old).setTrashed(true); } catch (e) { /* already gone */ } }
  SP.deleteProperty('BANNER_FILE_ID');
  const s = getSettings_();
  s.bannerVersion = 0;
  return putSettings_(s);
}

function getBanner_() {
  const id = SP.getProperty('BANNER_FILE_ID');
  if (!id) return null;
  const blob = DriveApp.getFileById(id).getBlob();
  return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
}

// ---------- photo slideshow (a "TV Slideshow" folder inside the Rock Traffic Control folder) ----------
function slideshowFolder_() {
  // A folder link pasted on the settings page wins; otherwise use (or make) "TV Slideshow".
  const m = /folders\/([\w-]+)/.exec(getSettings_().photoFolder || '');
  if (m) { try { return DriveApp.getFolderById(m[1]); } catch (e) { /* bad link: fall back */ } }
  const id = SP.getProperty('SLIDES_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* folder was removed */ } }
  const parent = bannerFolder_();
  const found = parent.getFoldersByName('TV Slideshow');
  const f = found.hasNext() ? found.next() : parent.createFolder('TV Slideshow');
  SP.setProperty('SLIDES_FOLDER_ID', f.getId());
  return f;
}

function listPhotos_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('photos');
  if (hit) return JSON.parse(hit);
  const out = [];
  const files = slideshowFolder_().getFiles();
  while (files.hasNext()) {
    const f = files.next();
    if (String(f.getMimeType()).indexOf('image/') === 0 && !f.isTrashed()) out.push(f.getId());
  }
  out.sort();
  cache.put('photos', JSON.stringify(out), 600);
  return out;
}

// Sends one photo at TV size (1920 wide). Only photos in the slideshow folder can be fetched.
function getPhoto_(id) {
  if (!id || listPhotos_().indexOf(id) < 0) throw new Error('not-in-slideshow');
  const token = ScriptApp.getOAuthToken();
  const meta = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?fields=thumbnailLink',
    { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  let blob = null;
  if (meta.getResponseCode() === 200) {
    const link = JSON.parse(meta.getContentText()).thumbnailLink;
    if (link) {
      const big = link.replace(/=s\d+$/, '') + '=s1920';
      const img = UrlFetchApp.fetch(big, { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
      if (img.getResponseCode() === 200) blob = img.getBlob();
    }
  }
  if (!blob) {
    // Fallback: the original file, but only if it's small enough for a TV to handle.
    const file = DriveApp.getFileById(id);
    if (file.getSize() > 6 * 1024 * 1024) throw new Error('photo-too-large');
    blob = file.getBlob();
  }
  return 'data:' + (blob.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(blob.getBytes());
}

// ---------- calendar (read straight from the Planning Center feed) ----------
function getDisplay_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('display');
  if (hit) return JSON.parse(hit);

  const settings = getSettings_();
  const feeds = (settings.feeds || []).map(function (u) { return String(u).trim(); }).filter(Boolean)
    .map(function (u) { return u.replace(/^webcal:\/\//i, 'https://'); });

  // From the Sunday before this week through about 9 weeks out.
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay() - 7);
  const end = new Date(start.getTime());
  end.setDate(end.getDate() + 7 * 10);

  const seen = {};
  const events = [];
  try {
    feeds.forEach(function (url) {
      const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
      if (res.getResponseCode() !== 200) throw new Error('Calendar feed returned ' + res.getResponseCode());
      parseIcs_(res.getContentText(), start, end).forEach(function (item) {
        const id = item.title + '|' + item.start;
        if (seen[id]) return; // same event in two feeds
        seen[id] = true;
        events.push(item);
      });
    });
    if (feeds.length && !events.length) throw new Error('Calendar feed came back empty');
    SP.deleteProperty('FEED_FAIL_SINCE');
  } catch (err) {
    // Remember when the feed started failing, so checkScreens can email if it stays broken.
    if (!SP.getProperty('FEED_FAIL_SINCE')) SP.setProperty('FEED_FAIL_SINCE', String(Date.now()));
    SP.setProperty('FEED_ERROR', String(err && err.message || err));
    // Feed hiccup: show the last good copy if we have one.
    const last = cache.get('display-last');
    if (last) return JSON.parse(last);
    throw err;
  }

  const pub = JSON.parse(JSON.stringify(settings));
  delete pub.feeds; // feed links stay private to the settings page
  delete pub.photoFolder;
  const out = { settings: pub, events: events, generated: new Date().toISOString() };
  // Sunday mornings: today's order of service, Jimmy's jobs, and who's on lock, from Planning Center Services.
  if (new Date().getDay() === 0) out.sunday = sundaySafe_();
  const str = JSON.stringify(out);
  if (str.length < 95000) {
    cache.put('display', str, CACHE_SECONDS);
    cache.put('display-last', str, 21600);
  }
  return out;
}

// Turns iCal text into simple events. Planning Center lists each event separately (no repeat rules).
function parseIcs_(text, rangeStart, rangeEnd) {
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const out = [];
  let ev = null;
  lines.forEach(function (line) {
    if (line === 'BEGIN:VEVENT') { ev = {}; return; }
    if (line === 'END:VEVENT') {
      const item = ev && icsEvent_(ev);
      if (item && item._s < rangeEnd && item._e > rangeStart) {
        delete item._s; delete item._e;
        out.push(item);
      }
      ev = null;
      return;
    }
    if (!ev) return;
    const i = line.indexOf(':');
    if (i < 0) return;
    const parts = line.slice(0, i).split(';');
    const name = parts[0].toUpperCase();
    const params = {};
    parts.slice(1).forEach(function (p) { const kv = p.split('='); params[kv[0].toUpperCase()] = kv[1]; });
    if (!(name in ev)) ev[name] = { val: line.slice(i + 1), params: params };
  });
  return out;
}

function icsEvent_(ev) {
  if (!ev.DTSTART) return null;
  if (ev.STATUS && ev.STATUS.val.toUpperCase() === 'CANCELLED') return null;
  const title = icsText_(ev.SUMMARY ? ev.SUMMARY.val : '');
  const s = icsDate_(ev.DTSTART);
  if (isNaN(s.date)) return null;
  const e = ev.DTEND ? icsDate_(ev.DTEND) : null;
  if (s.allDay) {
    let endDate = e && !isNaN(e.date) ? e.date : new Date(s.date.getFullYear(), s.date.getMonth(), s.date.getDate() + 1);
    if (endDate <= s.date) endDate = new Date(s.date.getFullYear(), s.date.getMonth(), s.date.getDate() + 1);
    return { title: title, allDay: true, start: ymd_(s.date), end: ymd_(endDate), _s: s.date, _e: endDate };
  }
  const endDate = e && !isNaN(e.date) && e.date > s.date ? e.date : s.date;
  return { title: title, allDay: false, start: s.date.toISOString(), end: endDate.toISOString(),
    _s: s.date, _e: new Date(Math.max(endDate.getTime(), s.date.getTime() + 1)) };
}

function icsDate_(prop) {
  const v = prop.val.trim();
  let m = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if (m) return { allDay: true, date: new Date(+m[1], +m[2] - 1, +m[3]) };
  m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(v);
  if (!m) return { allDay: false, date: new Date(NaN) };
  if (m[7]) return { allDay: false, date: new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])) };
  // Times marked America/Chicago (or with no zone) use the script's own time zone, which is Central.
  return { allDay: false, date: new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) };
}

function icsText_(v) {
  return v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();
}

function ymd_(d) {
  const p = function (n) { return (n < 10 ? '0' : '') + n; };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

// ---------- Sunday morning (Planning Center Services) ----------
// Needs a Planning Center Personal Access Token saved in Script Properties as PCO_APP_ID and PCO_SECRET.
// (Make one at https://api.planningcenteronline.com/oauth/applications > Personal Access Tokens.)
const PCO = 'https://api.planningcenteronline.com/services/v2';
const SUNDAY_SERVICE_TYPE = '142234'; // "Sunday Services" in Planning Center

function sundaySafe_() {
  if (!SP.getProperty('PCO_APP_ID') || !SP.getProperty('PCO_SECRET')) return { connected: false };
  const cache = CacheService.getScriptCache();
  const hit = cache.get('sunday');
  if (hit) return JSON.parse(hit);
  try {
    const out = getSunday_();
    out.connected = true;
    cache.put('sunday', JSON.stringify(out), CACHE_SECONDS);
    cache.put('sunday-last', JSON.stringify(out), 21600);
    return out;
  } catch (err) {
    const last = cache.get('sunday-last');
    if (last) return JSON.parse(last);
    return { connected: true, error: String(err && err.message || err) };
  }
}

function pco_(path) {
  const auth = Utilities.base64Encode(SP.getProperty('PCO_APP_ID') + ':' + SP.getProperty('PCO_SECRET'));
  const url = path.indexOf('http') === 0 ? path : PCO + path;
  const res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Basic ' + auth }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Planning Center returned ' + res.getResponseCode());
  return JSON.parse(res.getContentText());
}

// Every page of a list (Planning Center sends 100 at a time at most).
function pcoAll_(path) {
  let out = [], included = [], next = path, guard = 0;
  while (next && guard++ < 10) {
    const j = pco_(next);
    out = out.concat(j.data || []);
    included = included.concat(j.included || []);
    next = j.links && j.links.next;
  }
  return { data: out, included: included };
}

function localYmd_(iso) {
  return Utilities.formatDate(new Date(iso), Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function getSunday_() {
  const tz = Session.getScriptTimeZone();
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const yesterday = Utilities.formatDate(new Date(Date.now() - 86400000), tz, 'yyyy-MM-dd');
  const out = { date: today, times: [], items: [], lockUp: [], jobs: [], me: '' };

  // Today's Sunday Services plan
  const plans = pco_('/service_types/' + SUNDAY_SERVICE_TYPE + '/plans?filter=after&after=' + yesterday +
    '&order=sort_date&per_page=3&include=plan_times');
  const plan = (plans.data || []).filter(function (p) { return p.attributes.sort_date && localYmd_(p.attributes.sort_date) === today; })[0];
  if (plan) {
    const timeIds = ((plan.relationships.plan_times || {}).data || []).map(function (t) { return t.id; });
    out.times = (plans.included || []).filter(function (t) {
      return t.type === 'PlanTime' && timeIds.indexOf(t.id) >= 0 && t.attributes.time_type === 'service' && localYmd_(t.attributes.starts_at) === today;
    }).map(function (t) { return t.attributes.starts_at; }).sort();

    out.items = pcoAll_('/service_types/' + SUNDAY_SERVICE_TYPE + '/plans/' + plan.id + '/items?per_page=100').data
      .sort(function (a, b) { return a.attributes.sequence - b.attributes.sequence; })
      .map(function (it) {
        const a = it.attributes;
        return { title: a.title || '', type: a.item_type, length: a.length || 0, key: a.key_name || '', notes: a.description || '' };
      });

    out.lockUp = pcoAll_('/service_types/' + SUNDAY_SERVICE_TYPE + '/plans/' + plan.id + '/team_members?per_page=100').data
      .filter(function (m) { return /lock/i.test(m.attributes.team_position_name || '') && m.attributes.status !== 'D'; })
      .map(function (m) { return m.attributes.name; });
  }

  // The token owner's own jobs today, in any service type
  const me = pco_('/me');
  out.me = (me.data.attributes.first_name || '').trim();
  out.jobs = pcoAll_('/people/' + me.data.id + '/schedules?per_page=100').data
    .filter(function (sc) { return sc.attributes.sort_date && localYmd_(sc.attributes.sort_date) === today && sc.attributes.status !== 'D'; })
    .map(function (sc) {
      const a = sc.attributes;
      return { team: a.team_name || '', position: a.team_position_name || '', service: a.service_type_name || '' };
    });
  return out;
}

// Run this from the editor after saving the Planning Center keys, to check they work.
function testSunday() {
  CacheService.getScriptCache().removeAll(['sunday', 'sunday-last', 'display']);
  Logger.log(JSON.stringify(getSunday_(), null, 2));
}

// ---------- "Is each TV still working?" (runs every hour) ----------
// Emails Jimmy once when a TV goes quiet for an hour, and once when it's back. Only 7 AM to 9 PM.
function checkScreens() {
  const now = new Date();
  const hour = Number(Utilities.formatDate(now, Session.getScriptTimeZone(), 'H'));
  if (hour < 7 || hour >= 21) return; // overnight problems wait for the 7 AM check
  const me = Session.getEffectiveUser().getEmail();
  ['1', '2'].forEach(function (n) {
    const seen = Number(SP.getProperty('SEEN_' + n)) || 0;
    if (!seen) return; // this TV has never checked in, so there's nothing to watch yet
    const quiet = now.getTime() - seen > 60 * 60 * 1000;
    const alerted = SP.getProperty('ALERTED_' + n) === 'yes';
    const name = n === '1' ? 'TV 1 (top)' : 'TV 2 (bottom)';
    const when = Utilities.formatDate(new Date(seen), Session.getScriptTimeZone(), "EEE, MMM d 'at' h:mm a");
    if (quiet && !alerted) {
      MailApp.sendEmail(me, 'Rock Traffic Control: ' + name + ' is offline',
        name + ' hasn\'t checked in since ' + when + '.\n\n' +
        'Things to check: the onn box has power, the TV is on the right input, and the office Wi-Fi is working. ' +
        'Unplugging the onn box for 10 seconds and plugging it back in usually fixes it.\n\n' +
        'You\'ll get one more email when it\'s back.');
      SP.setProperty('ALERTED_' + n, 'yes');
    } else if (!quiet && alerted) {
      MailApp.sendEmail(me, 'Rock Traffic Control: ' + name + ' is back', name + ' is checking in again. All good.');
      SP.deleteProperty('ALERTED_' + n);
    }
  });

  // Planning Center feed: email if it has been failing for 2 hours (the TVs keep showing the last good copy).
  const failSince = Number(SP.getProperty('FEED_FAIL_SINCE')) || 0;
  const feedAlerted = SP.getProperty('FEED_ALERTED') === 'yes';
  if (failSince && now.getTime() - failSince > 2 * 60 * 60 * 1000 && !feedAlerted) {
    const since = Utilities.formatDate(new Date(failSince), Session.getScriptTimeZone(), "EEE, MMM d 'at' h:mm a");
    MailApp.sendEmail(me, 'Rock Traffic Control: the Planning Center calendar isn\'t updating',
      'The TVs haven\'t been able to read the Planning Center calendar since ' + since + '. ' +
      'They\'re still showing events, but new changes won\'t appear.\n\n' +
      'Error: ' + (SP.getProperty('FEED_ERROR') || 'unknown') + '\n\n' +
      'Most likely cause: the calendar subscription link was reset in Planning Center. ' +
      'Copy the new link (Planning Center Calendar, Subscribe) and paste it under "Calendar feeds" on the settings page.\n\n' +
      'You\'ll get one more email when it\'s working again.');
    SP.setProperty('FEED_ALERTED', 'yes');
  } else if (!failSince && feedAlerted) {
    MailApp.sendEmail(me, 'Rock Traffic Control: calendar is updating again', 'The Planning Center calendar is updating again. All good.');
    SP.deleteProperty('FEED_ALERTED');
  }
}

// ---------- Rock Admin Dashboard mailbox ----------
// The dashboard can't call this script directly, so the two trade small files in the
// "Rock Traffic Control" Drive folder:
//   rtc-state.json      written here: the settings and TV status the dashboard shows.
//   rtc-req-<id>.json   written by the dashboard: a change to make (save, banner, refresh).
// A timer runs dashboardSync every minute (setup() turns it on).
// Private things stay out of these files: the calendar feed links and the TV keys.
const STATE_FILE = 'rtc-state.json';

function dashboardSync() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    const folder = bannerFolder_();
    const done = JSON.parse(SP.getProperty('DASH_DONE') || '[]');
    const reqs = [];
    const it = folder.searchFiles("title contains 'rtc-req-' and trashed = false");
    while (it.hasNext()) reqs.push(it.next());
    reqs.sort(function (a, b) { return a.getDateCreated() - b.getDateCreated(); });
    reqs.forEach(function (f) {
      let id = f.getName();
      try {
        const body = JSON.parse(f.getBlob().getDataAsString());
        id = body.id || id;
        if (!done.some(function (d) { return d.id === id; })) {
          dashboardRequest_(body);
          done.unshift({ id: id, ok: true, at: Date.now() });
        }
      } catch (err) {
        done.unshift({ id: id, ok: false, error: String(err && err.message || err), at: Date.now() });
      }
      try { f.setTrashed(true); } catch (e) { /* the next run tries again; done[] stops a repeat */ }
    });
    SP.setProperty('DASH_DONE', JSON.stringify(done.slice(0, 25)));
    writeState_(folder, done.slice(0, 25), reqs.length > 0);
  } finally {
    lock.releaseLock();
  }
}

function dashboardRequest_(body) {
  if (body.action === 'saveSettings') {
    const s = body.settings || {};
    s.feeds = getSettings_().feeds || []; // feed links never travel through Drive; change them on the settings page
    saveSettings_(s);
  } else if (body.action === 'uploadBanner') saveBanner_(body.dataUrl);
  else if (body.action === 'removeBanner') removeBanner_();
  else throw new Error('Unknown request: ' + body.action);
}

function writeState_(folder, done, changed) {
  const s = withLive_(getSettings_());
  const feedCount = (s.feeds || []).filter(function (u) { return String(u).trim(); }).length;
  delete s.feeds;
  let photoCount = 0, photoFolderUrl = '';
  try { photoCount = listPhotos_().length; photoFolderUrl = slideshowFolder_().getUrl(); } catch (e) { /* leave blank */ }
  const state = {
    settings: s, feedCount: feedCount, photoCount: photoCount, photoFolderUrl: photoFolderUrl, done: done,
    seen: { '1': Number(SP.getProperty('SEEN_1')) || 0, '2': Number(SP.getProperty('SEEN_2')) || 0 }
  };
  // Only rewrite the file when something changed, or every 10 minutes so the dashboard knows this timer is running.
  const body = JSON.stringify(state);
  const hash = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, body));
  const last = Number(SP.getProperty('DASH_STATE_AT')) || 0;
  if (!changed && hash === SP.getProperty('DASH_STATE_HASH') && Date.now() - last < 10 * 60000) return;
  state.checkedAt = Date.now();
  const text = JSON.stringify(state);
  const found = folder.searchFiles("title = '" + STATE_FILE + "' and trashed = false");
  if (found.hasNext()) found.next().setContent(text);
  else folder.createFile(STATE_FILE, text, 'application/json');
  SP.setProperty('DASH_STATE_HASH', hash);
  SP.setProperty('DASH_STATE_AT', String(Date.now()));
}

