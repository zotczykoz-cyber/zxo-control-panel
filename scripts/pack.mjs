// Builds the macOS app.
//   npm run app                         builds "ZXO Control Panel.app" for this Mac and copies it to /Applications.
//                                       electron/root.json keeps the path of this folder, so the first start opens
//                                       examples/demo-project from here.
//   npm run dist [-- --arch=x64|arm64]  builds a .dmg to share (dist-app/ZXO-Control-Panel-<version>-<arch>.dmg).
//                                       The demo project goes inside the app and is copied to the user's folder on the
//                                       first start. The build is not signed: macOS asks once before opening it.
// Run "npm run build" first (both scripts in package.json do).
import { packager } from "@electron/packager";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(here, "..");
const dist = process.argv.includes("--dmg");
const arch = (process.argv.find((a) => a.startsWith("--arch=")) ?? `--arch=${process.arch}`).slice(7);
const { version } = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));

const rootFile = path.join(dir, "electron/root.json");
if (dist) rmSync(rootFile, { force: true });
else writeFileSync(rootFile, JSON.stringify({ root: dir }));

// Icon: icon-1024.png as an .icns set.
const src = path.join(dir, "icon-1024.png");
const set = path.join(dir, "build/icon.iconset");
rmSync(set, { recursive: true, force: true });
mkdirSync(set, { recursive: true });
for (const s of [16, 32, 128, 256, 512]) {
  execFileSync("sips", ["-z", String(s), String(s), src, "--out", path.join(set, `icon_${s}x${s}.png`)], { stdio: "ignore" });
  execFileSync("sips", ["-z", String(s * 2), String(s * 2), src, "--out", path.join(set, `icon_${s}x${s}@2x.png`)], { stdio: "ignore" });
}
execFileSync("iconutil", ["-c", "icns", set, "-o", path.join(dir, "build/icon.icns")]);

// Only the built window (dist/), the main process (electron/), the demo project and package.json go into the app.
const keep = [/^\/dist(\/|$)/, /^\/electron(\/|$)/, /^\/package\.json$/, /^\/node_modules(\/|$)/, ...(dist ? [/^\/examples(\/|$)/] : [])];
const [out] = await packager({
  dir,
  name: "ZXO Control Panel",
  out: path.join(dir, "dist-app"),
  overwrite: true,
  platform: "darwin",
  arch,
  appVersion: version,
  icon: path.join(dir, "build/icon.icns"),
  appBundleId: "pl.zxo.centrum",
  appCategoryType: "public.app-category.developer-tools",
  prune: true,
  ignore: (file) => file !== "" && !keep.some((re) => re.test(file)),
});
const built = path.join(out, "ZXO Control Panel.app");

if (!dist) {
  const target = "/Applications/ZXO Control Panel.app";
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  cpSync(built, target, { recursive: true, verbatimSymlinks: true });
  console.log(`ok: ${target}`);
} else {
  // A disk image with the app and a shortcut to /Applications, the usual "drag to install" window.
  const stage = path.join(dir, "build", `dmg-${arch}`);
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(stage, { recursive: true });
  cpSync(built, path.join(stage, "ZXO Control Panel.app"), { recursive: true, verbatimSymlinks: true });
  symlinkSync("/Applications", path.join(stage, "Applications"));
  const dmg = path.join(dir, "dist-app", `ZXO-Control-Panel-${version}-${arch}.dmg`);
  rmSync(dmg, { force: true });
  execFileSync("hdiutil", ["create", "-volname", "ZXO Control Panel", "-srcfolder", stage, "-fs", "HFS+", "-format", "UDZO", "-ov", dmg], { stdio: "inherit" });
  console.log(`ok: ${dmg}`);
}
