# TV Themes: Quick Guide

Rock Traffic Control has two looks: **Original** (the dark navy calendar) and **Pixel Shire** (the pixel landscape with Samwise). Your events, weather, and settings stay the same in every theme. Only the look changes.

## Switching themes

1. Open your settings link (the one with `#key=` at the end).
2. Find **TV theme**, just below the two previews.
3. Click **Original** or **Pixel Shire**, then click **Save** at the top right.
4. Both TVs switch on their own within 5 minutes. No reloading, no new links.
   - In a hurry? Click **Refresh TVs now** under TV links.
5. Your pick is saved with your other settings, so it sticks through refreshes, restarts, and power outages.

Notes:
- **Sundays:** Pixel Shire uses the Original look all day Sunday, so What's Happening Today keeps its layout and both TVs match. It comes back Monday.
- **Photo slideshow:** looks the same in every theme.
- **Banner image:** Pixel Shire shows the text title ("Rock Traffic **Control**") instead of an uploaded banner. Original still uses your banner.
- **The previews on the settings page show "right now."** On a Sunday or during slideshow hours they won't show Pixel Shire. Use the test page below instead.

## Testing both TVs together (on the Mac)

1. Ask Sam to "open the Rock Traffic Control preview" (or run `python3 -m http.server 8790` in the project folder).
2. Open **http://localhost:8790/tv-pair.html**
3. You'll see TV 1 stacked on TV 2, like the office wall. Use the menus at the top:
   - **Theme:** switch between Original and Pixel Shire
   - **Screen size:** 1080p or 4K
   - **Fake events:** uncheck and add your TV key to the address (`tv-pair.html#key=...`) to see the real calendar
   - **Pretend it's a weekday:** test on a Sunday
4. Check that the landscape lines up where the two screens meet, and watch Samwise visit events on both TVs (he takes turns, about every 7 seconds).

You can also test one TV at a time with `tv.html?screen=1&mock&weekday&theme=pixel-shire&mode=calendar&preview=1`.

## Adding another theme later

Ask Sam: "Add a new TV theme called ___." Here's what happens behind the scenes:

1. A new folder: `themes/<name>/` with a `theme.css` file (plus artwork, and a `theme.js` if anything moves).
2. One new line in `themes.js` with the theme's name and files.
3. Every style in `theme.css` starts with `body.theme-<name>`, so it only applies when that theme is picked.

The new theme then shows up on the settings page automatically. Nothing changes in the Google script.

## If something looks wrong

- **TVs didn't switch:** wait 5 minutes, or click Refresh TVs now.
- **Landscape missing on Pixel Shire:** the TV couldn't load the picture. It'll show plain sky blue until the next refresh.
- **Want to go back:** pick Original and Save. That's it.
