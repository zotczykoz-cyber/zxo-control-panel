// Draws the README pictures: the wordmark and the promo banner, light and dark.   npm run brand
// Reads the demo-project screenshots in docs/screenshots (dashboard, dashboard-dark, map-area, map-dark; see AGENTS.md
// for taking them) and writes to docs/assets. BRAND_DIR overrides both folders. JOB=<file> draws one picture.
const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");
const dir = process.env.BRAND_DIR || path.join(__dirname, "..", "docs", "assets");
const MARK = fs.readFileSync(path.join(__dirname, "..", "icon-1024.png")).toString("base64");
const shots = process.env.BRAND_DIR || path.join(__dirname, "..", "docs", "screenshots");
const img = (f) => `data:image/png;base64,${fs.readFileSync(path.join(shots, f)).toString("base64")}`;
const font = `-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', sans-serif`;
const wordmark = (dark) => ({
  w: 1240, h: 280,
  html: `<body style="margin:0;background:transparent;font-family:${font}"><div style="display:flex;align-items:center;gap:34px;height:280px;padding:0 20px">
  <img src="data:image/png;base64,${MARK}" style="width:230px;height:230px;margin:-18px -12px">
  <div style="font-size:112px;font-weight:700;letter-spacing:-0.045em;color:${dark ? "#f2f4f8" : "#0f1115"};white-space:nowrap">ZXO <span style="font-weight:500;color:${dark ? "#9aa6b8" : "#5a6270"}">Control Panel</span></div></div></body>`,
});
const promo = (dark) => ({
  w: 2400, h: 1260,
  html: `<body style="margin:0;font-family:${font}"><div style="position:relative;width:2400px;height:1260px;overflow:hidden;background:${dark ? "#07080b" : "#eef0f5"}">
  <div style="position:absolute;inset:-10%;background:radial-gradient(40% 50% at 12% 10%, ${dark ? "rgba(58,104,255,.45)" : "rgba(92,138,255,.5)"}, transparent 70%),radial-gradient(35% 45% at 92% 12%, ${dark ? "rgba(255,122,82,.18)" : "rgba(255,176,128,.45)"}, transparent 70%),radial-gradient(55% 55% at 60% 100%, ${dark ? "rgba(150,92,255,.3)" : "rgba(168,132,255,.35)"}, transparent 70%)"></div>
  <div style="position:absolute;left:150px;top:150px;width:760px">
    <div style="display:inline-flex;align-items:center;gap:14px;padding:12px 24px;border-radius:99px;background:${dark ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.7)"};border:1px solid ${dark ? "rgba(255,255,255,.14)" : "rgba(16,24,40,.08)"};font-size:28px;font-weight:600;color:${dark ? "#c9d2e0" : "#3d4552"}"><span style="width:14px;height:14px;border-radius:99px;background:#3ecf8e"></span>Local · open source · macOS</div>
    <div style="margin-top:44px;font-size:118px;line-height:1.0;font-weight:700;letter-spacing:-0.05em;color:${dark ? "#f4f6fa" : "#0d0f14"}">Your whole project in one window.</div>
    <div style="margin-top:40px;font-size:38px;line-height:1.4;color:${dark ? "#a7b1c2" : "#4b5361"}">Servers, live sites, a real project map, a calendar, Git, guides with runnable steps and every AI tool you use. Filled in by your AI assistant, kept in plain files.</div>
    <div style="margin-top:54px;display:flex;gap:12px;flex-wrap:nowrap">${["Claude Code", "Codex", "Gemini", "ChatGPT", "Git"].map((x) => `<span style="padding:10px 20px;border-radius:99px;font-size:25px;font-weight:600;background:${dark ? "#f4f6fa" : "#0d0f14"};color:${dark ? "#0d0f14" : "#fff"}">${x}</span>`).join("")}</div>
  </div>
  <div style="position:absolute;left:1000px;top:120px;width:1640px;transform:rotate(-2deg);border-radius:44px;padding:18px;background:${dark ? "rgba(255,255,255,.07)" : "rgba(255,255,255,.55)"};border:1px solid ${dark ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.95)"};box-shadow:0 80px 160px -40px rgba(10,20,50,${dark ? ".9" : ".45"})">
    <img src="${img(dark ? "dashboard-dark.png" : "dashboard.png")}" style="display:block;width:100%;border-radius:30px">
  </div>
  <div style="position:absolute;left:1560px;top:700px;width:720px;transform:rotate(3deg);border-radius:34px;padding:12px;background:${dark ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.6)"};border:1px solid ${dark ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.95)"};box-shadow:0 60px 120px -30px rgba(10,20,50,${dark ? ".9" : ".5"})">
    <img src="${img(dark ? "map-dark.png" : "map-area.png")}" style="display:block;width:100%;border-radius:24px">
  </div>
  </div></body>`,
});
const jobs = [["wordmark.png", wordmark(false)], ["wordmark-dark.png", wordmark(true)], ["promo.png", promo(false)], ["promo-dark.png", promo(true)]];
app.on("window-all-closed", () => {});
app.whenReady().then(async () => {
  const only = process.env.JOB;
  for (const [name, { w, h, html }] of jobs.filter(([n]) => !only || n === only)) {
    try {
    const win = new BrowserWindow({ width: w, height: h, show: false, transparent: true, frame: false, useContentSize: true, enableLargerThanScreen: true, webPreferences: { offscreen: true } });
    win.webContents.setZoomFactor(1);
    const file = path.join(require("os").tmpdir(), `zxo-${name}.html`);
    fs.writeFileSync(file, `<!doctype html><meta charset="utf-8">${html}`);
    await win.loadFile(file);
    await new Promise((r) => setTimeout(r, 900));
    const image = await win.webContents.capturePage({ x: 0, y: 0, width: w, height: h });
    fs.writeFileSync(path.join(dir, name), image.resize({ width: w, height: h }).toPNG());
    win.destroy();
    } catch (e) { console.error("FAILED", name, e && e.message); }
  }
  app.quit();
});
