# Rock Traffic Control

The two office TVs that show The Rock's calendar. This replaces Mango Display ($12/month).

- **TV 1:** this week and next, plus a big Today and Tomorrow panel on the right, the banner, the clock, and a 5-day Jonesboro forecast.
- **TV 2:** the weeks after that (3 to 5 weeks, your choice), plus one of The Rock's core values at the bottom, changing daily or weekly.
- **Settings page:** hide routine events, set colors, text size, banner, core values, and which calendars to show. Changes preview live, and the TVs pick them up within 5 minutes.

## How it works (plain English)
- A small free **Google Apps Script** (the code in `apps-script/`) reads the Planning Center calendar feed directly (the webcal:// subscription link) every 5 minutes and stores your settings. Google Calendar isn't involved.
- The TV pages and settings page are a website on **GitHub Pages**. They ask the Google script for events using a private key that's in the link after the `#` sign.
- Weather comes from Open-Meteo (free, no account).
- Multi-day events show as one stretched bar. Events lasting 2+ weeks move to the "Ongoing" strip. Packed days slowly scroll.

## Files
| File | What it is |
|---|---|
| `tv.html`, `tv.js`, `tv.css` | The TV screens. `?screen=1` or `?screen=2` |
| `settings.html`, `settings.js` | The settings page |
| `common.js` | Shared code, default settings, and the fake preview events |
| `config.js` | The Google script's web address. Blank = preview mode with fake events |
| `apps-script/` | The Google side. Lives at script.google.com, copied here as a backup |

## Preview on the Mac
With `config.js` blank, everything runs on fake events. Ask Sam to "open the Rock Traffic Control preview," or run:

```bash
cd ~/Claude/rock-traffic-control && python3 -m http.server 8790
```

Then open http://localhost:8790/settings.html

## Your two private links
- **Settings:** `settings.html#key=` plus the settings key. Bookmark this on your Mac and phone.
- **TVs:** shown at the bottom of the settings page. Anyone with a TV link can see the calendar (not change it). Anyone with the settings link can change the TVs. Keep both private.
- Keys are stored in the Google script (Project Settings, Script Properties). To make new keys, delete `VIEW_KEY` or `ADMIN_KEY` there and run `setup()` again.

## Fixing problems
- **TV says "Can't reach the calendar":** check the Fire Stick's Wi-Fi. If Wi-Fi is fine, open the settings page; if it also fails, the Google script may need re-deploying (ask Sam).
- **An event is missing:** check the "Hidden events" list, and make sure the Planning Center feed link is listed under "Calendar feeds." New events show up within about 5 minutes.
- **Changes don't show on the TV:** wait 5 minutes. The TVs also fully reload every night around 3 AM.
- **Banner looks squished or tiny:** make it 1800 x 300 pixels with a see-through background.
