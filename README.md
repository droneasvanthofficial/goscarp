# GO SCRAP

This React 19 and Vite project brings the animated GO SCRAP site into a standalone folder. It includes its own images, fonts and font licences in `public/assets`.

## Start locally

Use Node.js 22.12 or later. The project was tested with Node.js 24.

```sh
npm ci
npm run dev
```

Open the local URL that Vite prints. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

## Build and test

```sh
npm run build
npm test
npm run preview
```

The Playwright tests start a temporary production preview on port 4173. They use installed Google Chrome by default. To use bundled Chromium instead, run `npx playwright install chromium` and set the `PLAYWRIGHT_CHANNEL` environment variable to `chromium`. The tests check navigation, dialogs, appointment links, the materials carousel and the pickup animation. They do not submit requests.

Upload the contents of `dist` to a static web host. Serve it over HTTP or HTTPS so the browser can load JavaScript modules. The build uses relative asset paths.

## Booking and partnerships

Pickup bookings open the Android app listing or call the Chennai pickup team. This project does not store booking details. It saves the motion preference locally under `gs-motion`.

On other hosts the community and bulk scrap buttons open the [existing appointment form](https://www.zovial.in/#community). If this project replaces the homepage on `zovial.in` or `www.zovial.in`, those buttons offer phone and email contact instead, to avoid a link back to the same section.

To keep online appointment requests after switching the domain, keep the original form available at a separate URL. Set `VITE_PARTNER_URL` in `.env.local` or in the build environment to that public form URL, then rebuild. The value is visible in the browser.

## Edit the site

- `src/App.jsx` assembles the page and handles links to the original site's sections.
- `src/data.js` holds the app and contact links, navigation and three pickup steps.
- `src/Hero.jsx` and the `cargo` list in `src/pickup.js` render nine items and set their loading order. All nine float on the first screen, framing the headline on wide screens or in two rows on portrait screens. Each scroll interval loads one item through the truck hatch. Scroll manually or select **Watch pickup** to play the 10-second sequence. Wheel and touch scrolling return control to the visitor. When motion is disabled, the page skips the animation.
- `src/Materials.jsx` contains the eight materials and their preparation tips.
- `src/Dialogs.jsx` holds the walkthrough, booking choices, gallery, founder and company registration.
- `src/style.css`, `src/responsive.css` and `src/pickup.css` control the original design and responsive layouts.

The design, text and original artwork are from the supplied animated GO SCRAP project. Its image credits include GO SCRAP, Zovial Imperium Private Limited and the original generated illustrations. The three local font licences are in `public/assets/fonts`. The [new pickup sprite](public/assets/pickup-items.png) was made with the built-in image generation tool using [this prompt](artwork-prompt.txt). It is used only in the animation.
