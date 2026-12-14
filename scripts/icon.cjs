// Draws the app icon (icon-1024.png) from the same hourglass mark the window shows.   npm run icon
// Runs in Electron, because it only needs something that can turn an SVG into a PNG.
const { app, BrowserWindow } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d414e"/><stop offset="0.45" stop-color="#101116"/><stop offset="1" stop-color="#000"/></linearGradient>
    <linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c4cad6"/></linearGradient>
    <linearGradient id="bot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9dbdff"/><stop offset="1" stop-color="#2b55ee"/></linearGradient>
    <radialGradient id="shine" cx="0.22" cy="0.02" r="0.95"><stop offset="0" stop-color="#fff" stop-opacity="0.36"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="glow" cx="0.5" cy="0.86" r="0.5"><stop offset="0" stop-color="#3f6bff" stop-opacity="0.5"/><stop offset="1" stop-color="#3f6bff" stop-opacity="0"/></radialGradient>
  </defs>
  <g transform="translate(100 100)">
    <rect width="824" height="824" rx="186" fill="url(#bg)"/>
    <rect width="824" height="824" rx="186" fill="url(#glow)"/>
    <rect width="824" height="824" rx="186" fill="url(#shine)"/>
    <rect x="5" y="5" width="814" height="814" rx="181" fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="10"/>
    <g transform="translate(0 0) scale(1.609)">
      <path d="M128 124h256a14 14 0 0 1 10 24L266 250a14 14 0 0 1-20 0L118 148a14 14 0 0 1 10-24z" fill="url(#top)"/>
      <path d="M128 388h256a14 14 0 0 0 10-24L266 262a14 14 0 0 0-20 0L118 364a14 14 0 0 0 10 24z" fill="url(#bot)"/>
    </g>
  </g>
</svg>`;

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1024, height: 1024, show: false, transparent: true, frame: false, useContentSize: true, webPreferences: { offscreen: true } });
  await win.loadURL(`data:text/html,<body style="margin:0;background:transparent">${encodeURIComponent(SVG)}</body>`);
  await new Promise((r) => setTimeout(r, 500));
  const image = await win.webContents.capturePage({ x: 0, y: 0, width: 1024, height: 1024 });
  fs.writeFileSync(path.join(__dirname, "..", "icon-1024.png"), image.resize({ width: 1024, height: 1024 }).toPNG());
  app.quit();
});
