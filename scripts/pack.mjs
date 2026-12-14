// Builds "ZXO Control Panel.app" into dist-app and copies it to /Applications.
//   npm run app
// electron/root.json keeps the path of this folder: the first start registers it as the first project.
import { packager } from "@electron/packager";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(here, "..");
const root = dir;
writeFileSync(path.join(dir, "electron/root.json"), JSON.stringify({ root }));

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

const [out] = await packager({
  dir,
  name: "ZXO Control Panel",
  out: path.join(dir, "dist-app"),
  overwrite: true,
  platform: "darwin",
  arch: process.arch,
  icon: path.join(dir, "build/icon.icns"),
  appBundleId: "pl.zxo.centrum",
  prune: true,
  ignore: [/^\/src/, /^\/przyklad/, /^\/docs/, /^\/\.centrum/, /^\/\.claude/, /^\/scripts/, /^\/build/, /^\/dist-app/, /^\/public-copy/, /^\/examples/, /^\/node_modules/, /\.ts$/, /^\/index\.html/, /^\/tray\.html/, /^\/icon-1024\.png/],
});
const built = path.join(out, "ZXO Control Panel.app");
const target = "/Applications/ZXO Control Panel.app";
if (existsSync(target)) rmSync(target, { recursive: true, force: true });
cpSync(built, target, { recursive: true, verbatimSymlinks: true });
console.log(`ok: ${target}`);
