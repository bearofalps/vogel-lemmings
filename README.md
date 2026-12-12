# Vogel Lemmings

A clone of the 1991 classic **Lemmings**, rebuilt to run on modern Android
phones (and any browser), with the original look and feel — green-haired,
blue-robed lemmings, the bottom skill bar with `OUT / IN % / TIME`, and
destructible pixel terrain — but with level screens taken from the
[VogelWithBearHug bike park photo folder](https://drive.google.com/drive/folders/1MKiWDVcQtkiG--s9WQUmBBYIzeWtc12i)
instead of the original game screens.

## Run it

- **Play online (GitHub Pages):** the game is live at
  **https://bearofalps.github.io/vogel-lemmings/** — open that URL on the
  Android phone. Add `?retro=1` to the URL for the original 1991
  fixed-resolution pixel look.
- **Modern remaster look (default):** fullscreen hi-DPI rendering, parallax
  photo/artwork backgrounds, smoothed terrain with sunlit edges, particle
  effects (explosions, saves, ambient fireflies), screen shake, glass HUD
  with progress bar, title screen, level select, and procedural WebAudio
  sound effects (no audio files needed; `M` or the speaker icon mutes).
- **On an Android phone offline:** copy this folder to the phone and open
  `index.html` in Chrome/Firefox (works offline, touch controls included).
- **As an APK:** open the `android/` folder in Android Studio and press Run
  (it wraps the game in a fullscreen WebView, landscape, immersive mode).
- **On desktop:** open `index.html` in any browser.

### Enabling the Pages URL

`.github/workflows/pages.yml` already deploys the repo root on every push to
`main`. One manual step is required once: in the repo on GitHub go to
**Settings → Pages → Build and deployment → Source** and choose
**GitHub Actions**. After the first workflow run finishes, the game is live
at the URL above.

## Use your bike park photos as level screens

```bash
tools/fetch_assets.sh     # downloads the chosen photos from the Drive link
```

or download them manually from the folder and drop them into
`assets/levels/` (names are listed in `assets/ASSETS.md`). Without them the
game uses built-in retro backgrounds, so it is playable immediately.

## How to play

Guide the lemmings from the entrance (trapdoor) to the exit door before the
clock runs out. Save at least the required % of the group.

- **Tap a lemming**, then **tap a skill icon** in the bottom bar
  (keys `1-8` on desktop).
- `space` pause, `+`/`-` game speed, `N` nuke (everyone bombs), arrow keys
  pan the camera; the camera also follows the selected lemming.

Skills: climber, floater (umbrella), bomber, blocker, builder, basher,
miner, digger — each level gives you a limited number of each, shown as
counts on the icons.

## Project layout

```
index.html            entry point
css/style.css         fullscreen pixelated canvas styling
js/engine.js          pure game logic (no DOM) — shared by browser and tests
js/levels.js          8 level definitions + Drive photo mapping
js/sprites.js         pixel-art lemming sprites (green hair, blue robe)
js/game.js            modern renderer: menus, HUD, parallax, camera, input
js/fx.js              particles, screen shake, flash
js/audio.js           procedural WebAudio sound effects
assets/levels/        level backgrounds: your Vogel artwork (checked in) +
                      Drive photos (see assets/ASSETS.md)
tools/fetch_assets.sh downloads the photos from the public Drive folder
tools/test_engine.js  headless logic tests: node tools/test_engine.js
android/              Android Studio project (WebView shell) for the APK
```

## Tests

```bash
node tools/test_engine.js
```

Covers spawning, walking, wall turning, lethal falls, floater, exit/win,
blocker, digger, builder, bomber terrain destruction, skill counts, timeout
loss, and validates all 8 shipped levels.
