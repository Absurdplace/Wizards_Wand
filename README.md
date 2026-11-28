# Wizard's Wand

A candlelit, pixel-art scorekeeper for the card game Wizard. It runs in any phone or tablet browser and installs to the home screen like an app. It works offline, and every game stays on the device.

## Install it

Open the app's web address on your phone, then:

- **iPhone or iPad:** tap Share, then **Add to Home Screen**.
- **Android:** tap **Install the app on this device** on the home screen (or Install app in Chrome's menu).

## What it does

- Scores every official Wizard rule, plus the anniversary special cards (Bomb and Cloud change scoring).
- Out-loud, hidden (pass the phone, reveal together) or secret bids.
- Optional bid restriction and custom point values.
- Count tricks at the end of a round or live, trick by trick; tap any bid to change it.
- Undo, fix any past round, score sheet, end-of-game chart and awards.
- Grandfather clock that tracks play time and chimes every hour.
- Game history, player stats and head-to-head records, backup and restore.

## Working on it

```bash
npm install
npm run dev      # local preview
npm test         # scoring engine tests
npm run build    # builds dist/ (a single index.html plus icons, manifest and offline worker)
```

Pushing to `main` publishes the app to GitHub Pages through `.github/workflows/deploy.yml`. In the repository's **Settings > Pages**, set **Source** to **GitHub Actions** once.

## Credits

Fonts: Pixelify Sans, Jersey 10 and Atkinson Hyperlegible (SIL Open Font License). All art is original pixel art made for this app.

Wizard's Wand is an unofficial scorekeeper. Wizard is a registered trademark of Wizard Cards International.
