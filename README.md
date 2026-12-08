# Odds

<!-- badges:begin -->
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Top language](https://img.shields.io/github/languages/top/TheShadowNinjaGMD/odds)
[![Stars](https://img.shields.io/github/stars/TheShadowNinjaGMD/odds?style=flat)](https://github.com/TheShadowNinjaGMD/odds/stargazers)
[![Live demo](https://img.shields.io/badge/demo-live-brightgreen)](https://theshadowninjagmd.github.io/odds/)
<!-- badges:end -->

A small, fast collection of probability tools: a **dice roller**, a **coin flipper** and a **wheel spinner** with your own text. Minimal Apple-style design, no tracking, no sign-up.

**Live site:** https://TheShadowNinjaGMD.github.io/odds/

![Odds home page](docs/screenshot.png)

## Features

**Dice roller**
- d4, d6, d8, d10, d12 and d20
- Roll 1 to 6 dice at once, with a total and the individual results
- Pip faces on the d6

**Coin flip**
- 3D flip animation
- Running tally of heads and tails, plus the last 12 results

**Wheel spinner**
- Add your own choices (up to 24) and remove any of them
- Optional "remove the winner after each spin"
- List is saved in your browser, with Reset and Clear buttons

**Feedback, all switchable in Settings**
- Sound
- Toast notifications
- Result popup with a "go again" button
- Confetti

**Also**
- Fair results: every outcome uses `crypto.getRandomValues` with rejection sampling, so there is no modulo bias
- Light and dark mode that follow your system setting
- Keyboard accessible, with visible focus and reduced-motion support
- Responsive down to phone widths
- Works offline once loaded, apart from the optional sound kit

## Tech

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies to install.

The only external resource is the optional UI sound kit from [Snd](https://snd.dev) (`snd-lib`, kit SND01), loaded from jsDelivr. If it can't be loaded, Odds falls back to sounds synthesized with the Web Audio API.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Publish to GitHub Pages

Requirements: `git` and the [GitHub CLI](https://cli.github.com), signed in with `gh auth login`.

```bash
./publish.sh                                   # publishes to <you>.github.io/odds/
./publish.sh my-repo                           # use a different repo name
./publish.sh odds --domain odds.example.com    # custom domain (writes CNAME)
```

The script:
1. Builds a clean copy with your final URL filled into the canonical tag, Open Graph tags, JSON-LD, `sitemap.xml` and `robots.txt`
2. Creates the repository if it doesn't exist
3. Force-pushes the build to `main`
4. Turns on GitHub Pages

Your working folder keeps the `__SITE_URL__` placeholders, so you can publish again to any address. Pages can take a minute or two to go live. After that, submit `<site-url>/sitemap.xml` in Google Search Console.

## Project structure

```
index.html            page, metadata and structured data
styles.css            all styles
app.js                dice, coin, wheel, sound, toasts, popup, confetti
favicon.svg           favicon (plus .ico, 32px PNG and Apple touch icon)
og-image.png          social sharing image (1200x630)
site.webmanifest      web app manifest
sitemap.xml           sitemap template
robots.txt            crawler rules template
publish.sh            publish to GitHub Pages
docs/screenshot.png   image used in this README
LICENSE               MIT license
.gitignore            files kept out of git
```

## Privacy

Everything runs in your browser. Nothing is sent to a server, and there are no analytics or cookies. The only data stored is your wheel list and your settings, kept in your browser's local storage.

## License

Odds is released under the [MIT License](LICENSE).

The Snd sound kit is not part of this repository. It is loaded from a CDN and has its own terms, see [snd.dev](https://snd.dev).

## Credits

- UI sounds: [Snd](https://snd.dev), a free sound library for the web
- Typeface: your system's own font (SF Pro on Apple devices)

<!-- more-projects:begin -->
## Check Out My Other Projects

| Project | Type |
|---|---|
| [SwiftNote](https://github.com/TheShadowNinjaGMD/SwiftNote) | macOS app |
| [Timely.app](https://github.com/TheShadowNinjaGMD/Timely.app) | Web app |
| [cobra-chess](https://github.com/TheShadowNinjaGMD/cobra-chess) | Chess tool |
| [Focus-Shade](https://github.com/TheShadowNinjaGMD/Focus-Shade) | macOS app |
| [remindersmenubar](https://github.com/TheShadowNinjaGMD/remindersmenubar) | macOS app |
| [All projects](https://theshadowninjagmd.github.io/) | Portfolio |
<!-- more-projects:end -->
