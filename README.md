# Rock Traffic Control

The two office TVs that show The Rock's calendar. This replaces Mango Display ($12/month).

- **TV 1:** this week and next, plus a big Today and Tomorrow panel on the right, the banner, the clock, and a 5-day Jonesboro forecast.
- **TV 2:** the weeks after that (3 to 5 weeks, your choice), plus one of The Rock's core values at the bottom, changing daily or weekly.
- **Photo slideshow:** outside calendar hours (default: calendar Monday to Thursday, 8 AM to 3 PM), both TVs show church photos from the "TV Slideshow" folder in Google Drive (inside the "Rock Traffic Control" folder). Each TV downloads each photo once and keeps it, so the slideshow barely touches Google's daily limits. Each TV shows a different photo, with a slow fade and zoom and a small clock in the corner. Photos stay private (no public links). If the folder is empty, the calendar stays up.
- **Live switch:** at the top of the settings page, next to Preview. Pick **Calendar** or **Slideshow** and both TVs switch to it (even outside normal hours or on a Sunday) for one hour, then go back to the normal schedule on their own. **Normal schedule** ends it early. The TVs switch within 5 minutes.
- **Heads-up flags:** events whose names contain a flag word (Rental, Meeting, Birthday Party to start) get a flag and a yellow outline. Edit the words on the settings page.
- **Up next:** the Today panel on TV 1 shows the next timed event still to come today, with a countdown in the last hour.
- **TV check-ins:** each Fire Stick checks in every 5 minutes (only when opened by the app, so opening a TV link on a computer doesn't count). If a TV goes quiet for an hour, the script emails Jimmy (7 AM to 9 PM), and again when it's back. The settings page shows when each TV last checked in. The hourly timer is created by running `setup()` in the script editor.
- **Calendar feed alert:** if the Planning Center feed fails for 2 hours (for example, the subscription link was reset), the script emails Jimmy, and again when it's working. The TVs keep showing the last good copy meanwhile.
- **Sunday mornings (6 AM to 1 PM, set on the settings page):** TV 1 becomes "What's Happening Today": the order of service and service times from Planning Center Services (Sunday Services), Jimmy's jobs today (every position he's scheduled for, any service type), who's on Lock Up, today's calendar events, and a live radar map of the area (RainViewer radar on an Esri dark map, both free with no key) with the current temperature. Repeated jobs on one team (Announcement Team at 8, 9:30, 11) show as one line, the notes on the plan's "Questions or Comments?" item show under Jimmy's Jobs, and the order of service stops at the Worship (Altar) section (lock up, meetings, and the Up Next Sheet show elsewhere or are Thursday-only). TV 2 shows this week and the next two (for example Dec 6 to 26). The slideshow runs outside those hours. TV 1 only switches once the Planning Center key is saved in the script (see below); until then it shows the normal calendar.
- **Sundays section on the settings page:** change the Sunday hours, the heading on TV 1, which boxes TV 1 shows (the rest stretch to fill), and 2 or 3 weeks on TV 2. Sundays always use the Original look. "This Sunday: Weekday look" shows the regular weekday screens (in the chosen theme) for that one Sunday, then switches back on its own. Press **Sundays** in the preview to see the Sunday screens any day (sample data on days other than Sunday).
- **Settings page:** hide routine events, set colors, text size, banner, core values, and which calendars to show. Changes preview live, and the TVs pick them up within 5 minutes.

## How it works (plain English)
- A small free **Google Apps Script** (the code in `apps-script/`) reads the Planning Center calendar feed directly (the webcal:// subscription link) every 5 minutes and stores your settings. Google Calendar isn't involved.
- The TV pages and settings page are a website on **GitHub Pages**. They ask the Google script for events using a private key that's in the link after the `#` sign.
- Weather comes from Open-Meteo (free, no account).
- Multi-day events show as one stretched bar. Events lasting 2+ weeks move to the "Ongoing" strip. Packed days slowly scroll.

## On the Rock Admin Dashboard (Office TVs tab)
The whole settings page also lives in the dashboard's **Office TVs** tab. Differences: the previews are still pictures (one per theme, plus Sunday and slideshow), feed links and TV links stay on this settings page only, and each change takes about a minute.
- How it talks to the TVs: the dashboard drops a small `rtc-req-...json` file in the "Rock Traffic Control" Drive folder. The script checks every minute (`dashboardSync`), makes the change, and writes `rtc-state.json` back.
- One-time setup: paste the newest `apps-script/Code.gs`, Deploy > Manage deployments > edit > New version, then run `setup()` once from the editor and approve.
- After changing `settings.html`, `settings.js`, `common.js` or `themes.js`: run `python3 dashboard/build.py` and have Sam publish `dashboard/out/` to the dashboard. New themes need new thumbnails too.
- If the tab says the script hasn't checked in: open the script, Triggers (clock icon), and make sure `dashboardSync` runs every minute. Running `setup()` again fixes it.

## Files
| File | What it is |
|---|---|
| `tv.html`, `tv.js`, `tv.css` | The TV screens. `?screen=1` or `?screen=2` |
| `settings.html`, `settings.js` | The settings page |
| `common.js` | Shared code, default settings, and the fake preview events |
| `config.js` | The Google script's web address. Blank = preview mode with fake events |
| `apps-script/` | The Google side. Lives at script.google.com, copied here as a backup |
| `themes.js`, `themes/` | TV themes (Original plus 17 pixel-art scenes and 2 bright looks). See THEME-GUIDE.md |
| `tv-pair.html` | Test page: both TVs stacked like the office wall |
| `theme-kit/` | Starter kit for designing new themes in ChatGPT (zip it with `python3 tools/build-theme-kit.py`, preview server running) |

## Preview on the Mac
With `config.js` blank, everything runs on fake events. Ask Sam to "open the Rock Traffic Control preview," or run:

```bash
cd ~/Claude/rock-traffic-control && python3 -m http.server 8790
```

Then open http://localhost:8790/settings.html

## TV themes
Pick the look on the settings page under **TV theme**, then Save. Both TVs switch within 5 minutes without reloading. Every theme uses the Original look on Sundays (see the Sundays section). Full steps, testing, and how to add a theme: **THEME-GUIDE.md**.

To see both TVs stacked with fake events: http://localhost:8790/tv-pair.html (preview server running).

## Your two private links
- **Settings:** `settings.html#key=` plus the settings key. Bookmark this on your Mac and phone.
- **TVs:** shown at the bottom of the settings page. Anyone with a TV link can see the calendar (not change it). Anyone with the settings link can change the TVs. Keep both private.
- Keys are stored in the Google script (Project Settings, Script Properties). To make new keys, delete `VIEW_KEY` or `ADMIN_KEY` there and run `setup()` again.

## Planning Center key (for the Sunday screen)
The script reads Planning Center Services with a Personal Access Token that belongs to Jimmy's Planning Center login.
1. Go to https://api.planningcenteronline.com/oauth/applications, scroll to **Personal Access Tokens**, and click **New Personal Access Token**. Name it "Rock Traffic Control."
2. Copy the **Application ID** and **Secret**.
3. In the script (script.google.com > Rock Traffic Control > Project Settings > Script Properties), add `PCO_APP_ID` and `PCO_SECRET` with those values. Never put them in the code.
4. In the editor, run `testSunday` and check the log shows today's plan.
5. If the token is ever revoked, TV 1 just goes back to the normal calendar on Sundays.

## Fixing problems
- **Sunday screen shows "Can't reach Planning Center":** the token may have been revoked. Make a new one (above) and replace the two Script Properties.
- **Testing the Sunday screens on another day:** add `&sunday&mock` to a TV link on the Mac.
- **Slideshow isn't showing:** check that the TV Slideshow folder has photos and that the slideshow is On in settings. New photos can take about 15 minutes to appear.
- **TV goes dark after a few hours:** on the onn box, Settings > System > Energy (or Power & Energy), set the turn-off-display timer to Never.
- **Testing on the Mac:** add `&mock` to a TV link for fake events and sample photos, or `&mode=slides` / `&mode=calendar` to force one view.
- **TV says "Can't reach the calendar":** check the Fire Stick's Wi-Fi. If Wi-Fi is fine, open the settings page; if it also fails, the Google script may need re-deploying (ask Sam).
- **An event is missing:** check the "Hidden events" list, and make sure the Planning Center feed link is listed under "Calendar feeds." New events show up within about 5 minutes.
- **Changes don't show on the TV:** wait 5 minutes. When new TV code is published, the TVs notice and reload themselves within about 5 minutes. To force it, tap **Refresh TVs now** on the settings page (TV links card); both TVs reload within 5 minutes. They also fully reload every night around 3 AM.
- **Banner looks squished or tiny:** make it 1800 x 300 pixels with a see-through background.

## Fire Stick app
**Devices (Nov 30, 2026):** both office TVs use onn 4K Pro (Google TV, Android 14) boxes running this app. Install over Wi-Fi with wireless debugging: on the box, Settings > System > Developer options > Wireless debugging > Pair device with pairing code, then `adb pair IP:PORT CODE`, `adb connect` to the connect port, `adb install -r`, grant `appops set org.therock.trafficcontrol SYSTEM_ALERT_WINDOW allow`, and run `appops write-settings` (or a restart can wipe the grant). After a restart, Google TV's home screen can cover the app, so it reopens itself at 15, 40, and 90 seconds. Tested with a real unplug. (The old Fire TV Stick 4K Select sticks run Vega OS and can't install apps; the short Silk links at jimmyhudsonclaude.github.io/rtc still work as a backup.)

`android/` holds a tiny app that shows one screen full screen, keeps the TV awake, retries if Wi-Fi drops, and reopens after a power outage.
- **First launch** asks "Which TV is this?" Press the **Menu** button (three lines) on the remote anytime to change it. Back does nothing, so it can't be closed by accident. Press Home to leave it.
- **Build:** `./android/build.sh` (needs Java 17 and the Android tools, already installed on Jimmy's Mac). The TV key comes from `android/tv.key`, which is kept out of GitHub, along with the signing file `android/release.keystore`. The signing password in `build.sh` only protects this app's signature, nothing else.
- **Install on a stick:** turn on ADB debugging on the stick (Settings, My Fire TV, Developer options), find its IP address (Settings, My Fire TV, About, Network), then run `./android/install.sh <IP>` and choose Allow on the TV.
- **If the TV link ever changes** (new keys), update `android/tv.key`, rebuild, and reinstall on both sticks.
- **Fixing problems:** if the calendar doesn't come back after a power outage, open Rock Traffic Control from Your Apps once. If it still won't reopen by itself, rerun the install script.


## Faster switching (Dec 14, 2026)
The TVs now check for changes every minute (they only redraw when something changed). A Live switch from the dashboard, the settings page, or a text to Sam ("show me the calendars on the TVs") shows up within a minute or two.
