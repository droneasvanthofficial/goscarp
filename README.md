# GO SCRAP

The animated GO SCRAP site uses React 19, Vite and a built-in Node.js content editor. It includes its own images, fonts and font licences in `public/assets`. The editor needs no third-party account or database.

## Start locally

Use Node.js 22.12 or later. The project was tested with Node.js 24.

```sh
npm ci
npm run dev
```

Open the local URL that Vite prints. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`. With the default port, visit [the website](http://localhost:5173/) or [the editor](http://localhost:5173/admin/). Use the same browser and hostname to return to a draft.

## Edit the website

1. Open `/admin/` on the running site. With no password configured, only a direct connection from the same computer can edit.
2. Choose a section. You can change the homepage, the three illustrated steps, materials and preparation tips, mission, founder, gallery, partnerships, contact links, company details and search metadata. Expand an item to edit it. The material and photo lists also support adding, removing and reordering entries.
3. Check the desktop and mobile previews. The editor saves draft text and image references in this browser. Undo and redo work during the current editing session. **Discard draft** resets all sections to the published version.
4. Choose **Publish** to save all sections together. Visitors see the new content on their next page load. If another editor has published since you opened the page, copy your changes before reloading to avoid losing them.

Uploaded PNG, JPEG and WebP images can be up to 5 MB each. Each gets a public URL on upload, even before publication. Removing an entry or discarding a draft leaves the file on disk. Only upload images intended for public use.

Local edits update `public/content.json` and `public/uploads/`. Back up both together. Keep the three steps short so they fit the illustrations, and check both preview sizes for long headings. The pickup sequence and its decorative artwork are controlled in code.

## Announce an event

Open [Events in the editor](http://127.0.0.1:5173/admin/#events). Choose **Add event**, or expand a sample and clear **Sample event only**. Enter a name, venue and description, then upload a landscape photo. A 2:1 photo with the subject on the right leaves room for the title. The three starter images are AI-generated illustrations of example events.

Add a date, time and HTTPS registration link if available. The link opens from **Register for event** in the details view. Keep **Show this event** and **Show the Events section on the homepage** checked. Review the mobile and desktop previews, then choose **Publish**.

On page load, visitors see enabled events through the end of their event date in Chennai. Undated entries remain until hidden or removed. Samples only appear when every entry is a sample. With no visible events the section and navigation link disappear. The carousel shows up to two banners on desktop and one on phones. It advances every 10 seconds while visible and respects the site's motion preference. Visitors can swipe, drag with a mouse, use the dots or pause playback.

## Build and test

```sh
npm run build
npm test
npm start
```

The Node API tests and Playwright browser tests use temporary copies of the content. Keep ports 4173 and 4174 free for the browser tests. They use installed Google Chrome by default. To use bundled Chromium instead, run `npx playwright install chromium` and set `PLAYWRIGHT_CHANNEL` to `chromium`. The tests cover publishing, authentication, draft previews, uploads, navigation, dialogs, appointment links, the materials grid, event carousel and the pickup animation. They do not contact the booking service.

## Hosting

**Live editor.** Run `npm run build`, then `npm start` from the project root. The production server uses `cms/`, `dist/` and `package.json`, and listens on `127.0.0.1:4173` by default. `npm run preview` starts the same server. Use one server process per content directory. Set these environment variables on the host or in an untracked `.env.local` file.

| Variable | Purpose |
| --- | --- |
| `CMS_PASSWORD` | Set a long, unique editor password before exposing the site through a proxy or network. Never use a `VITE_` prefix for this value. Sessions expire after eight hours or on server restart. |
| `CMS_DATA_DIR` | Use a writable, persistent directory outside the deployment for hosted content. On first start the server copies the built content and uploads there. Existing content takes priority on later deploys. Defaults to `public`. The Vite development server always edits `public`. |
| `HOST`, `PORT` | Set the listening address and port for your host. |

Serve the Node app at the domain root behind HTTPS, preserve the original Host header, and forward all paths including `/admin/`, `/uploads/` and `/api/cms/`. Keep the data directory across redeploys and back it up. Restart after changing environment variables. Avoid running the Vite development server on a public network.

**Static hosting.** Publish edits locally, rebuild, then upload `dist` to a static host. The HTML includes a snapshot of the published content. Static hosting has no editing API, so each change requires another local build and upload. You may omit `dist/admin` on the static host.

## Booking and partnerships

Pickup bookings open the Android app listing or call the Chennai pickup team. This project does not store booking details. It saves the motion preference locally under `gs-motion`.

On other hosts the community and bulk scrap buttons open the [existing appointment form](https://www.zovial.in/#community). If this project replaces the homepage on `zovial.in` or `www.zovial.in`, those buttons offer phone and email contact instead, to avoid a link back to the same section.

To keep online appointment requests after switching the domain, enter a separate HTTPS form URL under **Contact & links**. An empty appointment link offers phone and email contact. The optional build-time `VITE_PARTNER_URL` takes precedence over the editor value and is visible in the browser.

## Code guide

- `src/App.jsx` assembles the page and handles links to the original site's sections.
- `cms/schema.js` defines editor fields and validation. `cms/api.js` handles publishing, sign-in and uploads. `admin/` contains the editor UI.
- `cms/page.js` renders the published content and metadata into the page. `src/data.js` derives navigation and contact links.
- `src/Hero.jsx` and the `cargo` list in `src/pickup.js` render nine items and set their loading order. All nine float on the first screen, framing the headline on wide screens or in two rows on portrait screens. Each scroll interval loads one item through the truck hatch. Scroll manually or select **Watch pickup** to play the 10-second sequence. Wheel and touch scrolling return control to the visitor. When motion is disabled, the page skips the animation.
- `src/PickupTruck.jsx` displays the supplied [GO SCRAP electric truck](public/assets/go-scrap-ev.jpg) in the pickup animation, walkthrough and booking dialog. The SVG outline and wheel positions use the original photo's coordinates. The `truck` measurements in `src/pickup.js` align the motion and hatch with that outline.
- `src/Materials.jsx` shows every material in an equal-sized grid, with four columns on desktop and two on phones. Extra materials added in the CMS wrap onto new rows.
- `src/Dialogs.jsx` holds the walkthrough, booking choices, gallery, founder and company registration.
- `src/style.css`, `src/responsive.css` and `src/pickup.css` control the original design and responsive layouts.

The design, text and original artwork are from the supplied animated GO SCRAP project. Its image credits include GO SCRAP, Zovial Imperium Private Limited and the original generated illustrations. The three local font licences are in `public/assets/fonts`. The [new pickup sprite](public/assets/pickup-items.png) was made with the built-in image generation tool using [this prompt](artwork-prompt.txt). It is used only in the animation.
