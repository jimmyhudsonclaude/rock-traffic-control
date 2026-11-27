/**
 * Rock Traffic Control: the Google side.
 * Reads Jimmy's Google Calendar, stores the settings, and hands both to the TV pages.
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
  // These two lines make Google ask for calendar and Drive permission now.
  CalendarApp.getAllCalendars();
  DriveApp.getRootFolder();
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
  return null;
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
    if (p.action === 'display') return json_(getDisplay_());
    if (p.action === 'banner') return json_({ dataUrl: getBanner_() });
    if (p.action === 'admin') {
      if (role !== 'admin') return json_({ error: 'not-authorized' });
      return json_({ settings: getSettings_(), calendars: listCalendars_(), viewKey: SP.getProperty('VIEW_KEY') });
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
  if (raw.length > 8500) throw new Error('Settings are too large. Try removing a few verses.');
  SP.setProperty('SETTINGS', raw);
  CacheService.getScriptCache().remove('display');
  return s;
}

function saveSettings_(incoming) {
  const current = getSettings_();
  const s = incoming || {};
  s.bannerVersion = current.bannerVersion || 0; // only the banner buttons change this
  return putSettings_(s);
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

// ---------- calendar ----------
function listCalendars_() {
  return CalendarApp.getAllCalendars().map(function (c) {
    return { id: c.getId(), name: c.getName(), color: c.getColor(), visible: c.isSelected() && !c.isHidden() };
  });
}

function getDisplay_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('display');
  if (hit) return JSON.parse(hit);

  const settings = getSettings_();
  const tz = Session.getScriptTimeZone();

  // From the Sunday before this week through about 9 weeks out.
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay() - 7);
  const end = new Date(start.getTime());
  end.setDate(end.getDate() + 7 * 10);

  let cals;
  if (settings.calendarIds && settings.calendarIds.length) {
    cals = settings.calendarIds.map(function (id) { return CalendarApp.getCalendarById(id); }).filter(Boolean);
  } else {
    cals = CalendarApp.getAllCalendars().filter(function (c) { return c.isSelected() && !c.isHidden(); });
  }

  const seen = {};
  const events = [];
  cals.forEach(function (cal) {
    cal.getEvents(start, end).forEach(function (ev) {
      const allDay = ev.isAllDayEvent();
      const item = allDay
        ? { title: ev.getTitle(), allDay: true,
            start: Utilities.formatDate(ev.getAllDayStartDate(), tz, 'yyyy-MM-dd'),
            end: Utilities.formatDate(ev.getAllDayEndDate(), tz, 'yyyy-MM-dd') }
        : { title: ev.getTitle(), allDay: false,
            start: ev.getStartTime().toISOString(), end: ev.getEndTime().toISOString() };
      const id = item.title + '|' + item.start;
      if (seen[id]) return; // same event on two calendars
      seen[id] = true;
      events.push(item);
    });
  });

  const out = { settings: settings, events: events, generated: new Date().toISOString() };
  const str = JSON.stringify(out);
  if (str.length < 95000) cache.put('display', str, CACHE_SECONDS);
  return out;
}
