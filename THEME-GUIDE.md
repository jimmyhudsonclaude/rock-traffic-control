# TV Themes: Quick Guide

Rock Traffic Control has twenty looks: **Original** (the dark navy calendar) plus seventeen pixel-art scenes with Samwise: **Pixel Shire**, **Platform World**, **Orbital Hangar**, **Forest Village**, **Retro Airfield**, **Midnight Arcade**, **Lazy Beach**, **Deep Sea Station**, **Rainy Bookshop**, **Dinosaur Dig**, **Firefly Camp**, **Christmas Village**, **The Grand Railway**, **The Great Aquarium**, **The Clockmaker’s Workshop**, **Saturday Morning Cartoons**, and **The Wild West**. There are also two bright looks without Samwise: **Frosted Glass** (sky blue and aqua) and **Modern Airport** (white with grid lines and a yellow Today column). Your events, weather, and settings stay the same in every theme. Only the look changes.

## Switching themes

1. Open your settings link (the one with `#key=` at the end).
2. Find **TV theme**, just below the two previews.
3. Click the theme you want, then click **Save** at the top right.
4. Both TVs switch on their own within 5 minutes. No reloading, no new links.
   - In a hurry? Click **Refresh TVs now** under TV links.
5. Your pick is saved with your other settings, so it sticks through refreshes, restarts, and power outages.

Notes:
- **Sundays:** the pixel themes use the Original look all day Sunday, so What's Happening Today keeps its layout and both TVs match. It comes back Monday.
- **Photo slideshow:** looks the same in every theme.
- **Banner image:** Pixel Shire, Platform World, Orbital Hangar, and Forest Village always show the text title ("Rock Traffic **Control**"). Every other theme uses your uploaded banner if you have one.
- **The previews on the settings page show "right now."** On a Sunday or during slideshow hours they won't show the pixel themes. Use the test page below instead.

## Testing both TVs together (on the Mac)

1. Ask Sam to "open the Rock Traffic Control preview" (or run `python3 -m http.server 8790` in the project folder).
2. Open **http://localhost:8790/tv-pair.html**
3. You'll see TV 1 stacked on TV 2, like the office wall. Use the menus at the top:
   - **Theme:** switch between any of the themes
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
- **Landscape missing on a pixel theme:** the TV couldn't load the picture. It'll show a plain background until the next refresh.
- **Want to go back:** pick Original and Save. That's it.
