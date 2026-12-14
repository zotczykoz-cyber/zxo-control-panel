// ZXO Control Panel: main process. A local control centre for any project on this Mac: starts and stops dev servers,
// checks live sites, opens files, runs guide commands, keeps notes and tasks, follows Git and AI tools.
// Projects are listed in <home>/projekty.json. Each project keeps its own data folder (servers.json, sites.json,
// map.json, …) and guide folder inside its repo, so they can be edited by hand.
const { app, BrowserWindow, ipcMain, shell, dialog, clipboard, Tray, Notification, nativeImage } = require("electron");
const { spawn, execFile } = require("node:child_process");
const net = require("node:net");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { T, setLanguage, LANGUAGES } = require("./i18n.cjs");

const APP_NAME = "ZXO Control Panel";

/** The user's own folder of the app: project list, settings, notes and tasks. Outside any repo. The folder of the app's first name is kept, so nothing is lost. */
const OLD_HOME = path.join(os.homedir(), "Documents", "Centrum Jazdy");
const HOME = process.env.CENTRUM_HOME || (fs.existsSync(OLD_HOME) ? OLD_HOME : path.join(os.homedir(), "Documents", APP_NAME));
const PROJECTS = path.join(HOME, "projekty.json");
const SETTINGS = path.join(HOME, "settings.json");

/** The folder of this app's own source: written by scripts/pack.mjs for the packaged app, one folder up in dev. */
function builtFrom() {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, "root.json"), "utf8")).root;
  } catch {
    return path.resolve(__dirname, "..");
  }
}

const readFile = (file, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
};
const writeFile = (file, value) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
};

/** { aktywny, projekty: [{ id, nazwa, sciezka, dane, instrukcje }] }; the first start registers this app's own folder. */
function store() {
  let s = readFile(PROJECTS, null);
  if (!s || !Array.isArray(s.projekty) || !s.projekty.length) {
    // First start: the made-up demo project from the source folder, so a new person sees every tab filled in.
    const demo = path.join(builtFrom(), "examples", "demo-project");
    s = fs.existsSync(path.join(demo, ".zxo"))
      ? { aktywny: "demo", projekty: [{ id: "demo", nazwa: "Demo project", sciezka: demo, dane: ".zxo/data", instrukcje: ".zxo/guides" }] }
      : { aktywny: "zxo-control-panel", projekty: [{ id: "zxo-control-panel", nazwa: APP_NAME, sciezka: builtFrom(), dane: ".zxo/data", instrukcje: ".zxo/guides" }] };
    writeFile(PROJECTS, s);
  }
  if (!s.projekty.some((p) => p.id === s.aktywny)) s.aktywny = s.projekty[0].id;
  return s;
}
const current = () => {
  const s = store();
  return s.projekty.find((p) => p.id === s.aktywny);
};
const root = () => current().sciezka;
const dataDir = () => path.join(root(), current().dane);
const guidesDir = () => path.join(root(), current().instrukcje);

// ---- Settings ---------------------------------------------------------------------------------------------------
/** { language: "en" | "pl" | "es" | "fr" } in <home>/settings.json. English is the default. */
const CHATGPT_PLANS = ["", "free", "plus", "pro", "business", "enterprise", "edu"];
const settings = () => {
  const s = readFile(SETTINGS, {});
  return { language: LANGUAGES.includes(s.language) ? s.language : "en", chatgptPlan: CHATGPT_PLANS.includes(s.chatgptPlan) ? s.chatgptPlan : "" };
};
setLanguage(settings().language);

// ---- Data files: English names and keys, the first (Polish) format still read ---------------------------------------
// The code works on one internal shape. Files are written in English (servers.json with "name", "description", …);
// projects made before that keep their Polish files (serwery.json with "nazwa", "opis", …) and both are read.
const FILE_NAMES = { "calendar.json": "calendar.json", "serwery.json": "servers.json", "strony.json": "sites.json", "mapa.json": "map.json", "sprawdzenia.json": "checks.json", "baza.json": "database.json", "linki.json": "links.json", "skroty.json": "shortcuts.json", "marketing.json": "marketing.json", "szukaj.json": "search.json" };
const KEYS = {
  _about: "_opis", servers: "serwery", sites: "strony", links: "linki", name: "nazwa", description: "opis", files: "pliki", brand: "marka", build: "zbuduj", deploy: "wdroz", note: "uwaga",
  previewOnly: "tylkoPodglad", areas: "obszary", topics: "tematy", checks: "sprawdzenia", group: "grupa", command: "polecenie", migrations: "migracje", backups: "kopie", actions: "akcje",
  dangerous: "grozne", groups: "grupy", accounts: "konta", file: "plik", text: "tekst", funnel: "lejek", calendar: "kalendarz", logs: "dzienniki", documents: "dokumenty", column: "kolumna",
  contains: "zawiera", lines: "linie", hide: "ukryj",
};
const KEYS_BACK = Object.fromEntries(Object.entries(KEYS).map(([en, pl]) => [pl, en]));
const rekey = (value, map) => {
  if (Array.isArray(value)) return value.map((v) => rekey(v, map));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [map[k] ?? k, rekey(v, map)]));
  return value;
};
/** The path of a data file: the English name if that file exists, else the first-format name if it exists, else English. */
const dataPath = (name) => {
  const english = path.join(dataDir(), FILE_NAMES[name] ?? name);
  const first = path.join(dataDir(), name);
  return fs.existsSync(english) || !fs.existsSync(first) ? english : first;
};
const dataRel = (name) => path.relative(root(), dataPath(name));
const readJson = (name, fallback) => {
  const file = dataPath(name);
  return fs.existsSync(file) ? rekey(readFile(file, fallback), KEYS) : fallback;
};
/** Writes a data file with English keys. */
/** Writes a data file. A file that already uses the first (Polish) keys keeps them; everything else is written with English keys. */
const writeData = (name, value) => {
  const file = dataPath(name);
  const before = readFile(file, null);
  const first = before && typeof before === "object" && Object.keys(before).some((k) => k in KEYS_BACK);
  writeFile(file, first ? value : rekey(value, KEYS_BACK));
};
const servers = () => readJson("serwery.json", { serwery: [] }).serwery ?? [];
const sitesFile = () => ({ strony: [], linki: [], ...readJson("strony.json", {}) });

let win = null;
/** Processes and logs are kept per project ("<project>|<id>"), so switching projects never mixes them up. */
const procs = new Map();
const logs = new Map();
const scoped = (id) => `${current().id}|${id}`;
const unscoped = (key) => key.slice(key.indexOf("|") + 1);
const mine = (key) => key.startsWith(`${current().id}|`);

const send = (channel, payload) => win && !win.isDestroyed() && win.webContents.send(channel, payload);

function pushLog(key, text) {
  const lines = logs.get(key) ?? [];
  for (const line of String(text).split(/\r?\n/)) if (line.trim()) lines.push(line.replace(/\x1b\[[0-9;]*m/g, ""));
  if (lines.length > 400) lines.splice(0, lines.length - 400);
  logs.set(key, lines);
  if (mine(key)) send("log", { id: unscoped(key) });
}

/** A login shell, so npm, node, npx and supabase are found when the app starts from the Dock. */
function run(id, command, cwd) {
  const key = scoped(id);
  const child = spawn("/bin/zsh", ["-lc", command], { cwd, detached: true, env: { ...process.env, FORCE_COLOR: "0" } });
  procs.set(key, child);
  pushLog(key, `$ ${command}`);
  child.stdout.on("data", (d) => pushLog(key, d));
  child.stderr.on("data", (d) => pushLog(key, d));
  child.on("exit", (code) => {
    procs.delete(key);
    pushLog(key, T("— finished (code {code})", { code: code ?? "?" }));
    if (mine(key)) send("changed", { id, code });
  });
  return child;
}

function stopChild(key) {
  const child = procs.get(key);
  if (!child) return false;
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
  return true;
}

const portOpen = (port) =>
  new Promise((resolve) => {
    const s = net.connect({ port, host: "127.0.0.1" });
    const done = (v) => {
      s.destroy();
      resolve(v);
    };
    s.setTimeout(700, () => done(false));
    s.on("connect", () => done(true));
    s.on("error", () => done(false));
  });

const sh = (command, cwd = root()) =>
  new Promise((resolve) => execFile("/bin/zsh", ["-lc", command], { cwd, maxBuffer: 4e6 }, (err, out) => resolve(err ? "" : String(out))));

const inside = (rel) => {
  const base = root();
  const full = path.resolve(base, rel);
  if (full !== base && !full.startsWith(base + path.sep)) throw new Error(T("This path is outside the project folder."));
  return full;
};
const serverBy = (id) => servers().find((s) => s.id === id);

/** The project map, with every path marked as present or missing on disk. */
function projectMap() {
  const areas = readJson("mapa.json", { obszary: [] }).obszary ?? [];
  for (const area of areas) for (const topic of area.tematy) topic.brak = topic.pliki.filter((f) => !fs.existsSync(path.resolve(root(), f)));
  return areas;
}

// The lines of the project map: which mapped file uses which. Read from import / require lines of the mapped files
// (and of the files inside mapped folders). Only links between things that are on the map are returned.
const CODE_EXT = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css", ".scss", ".vue", ".svelte", ".py"];
const IMPORTS = /(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)|import\(\s*['"]([^'"]+)['"]\s*\)|@import\s+(?:url\()?['"]([^'"]+)['"]|^\s*from\s+(\.[\w.]*)\s+import/gm;
function mapGraph() {
  const base = root();
  const mapped = new Set();
  for (const area of readJson("mapa.json", { obszary: [] }).obszary ?? []) for (const topic of area.tematy ?? []) for (const f of topic.pliki ?? []) mapped.add(path.normalize(f));
  const kind = new Map();
  for (const f of mapped) {
    try {
      kind.set(f, fs.statSync(path.join(base, f)).isDirectory() ? "dir" : "file");
    } catch {}
  }
  const dirs = [...kind].filter(([, k]) => k === "dir").map(([f]) => f).sort((a, b) => b.length - a.length);
  /** The mapped thing a path belongs to: the file itself, or the deepest mapped folder around it. */
  const owner = (rel) => (kind.get(rel) === "file" ? rel : dirs.find((d) => rel === d || rel.startsWith(d + path.sep)) ?? null);
  const exists = (rel) => {
    try {
      return fs.statSync(path.join(base, rel)).isFile();
    } catch {
      return false;
    }
  };
  const tryFile = (rel) => {
    for (const end of ["", ...CODE_EXT, ".json", "/index.ts", "/index.tsx", "/index.js", "/index.jsx", "/__init__.py"]) if (exists(rel + end)) return rel + end;
    // "./file.js" written for a TypeScript file.
    const bare = rel.replace(/\.(m|c)?js$/, "");
    if (bare !== rel) for (const end of [".ts", ".tsx"]) if (exists(bare + end)) return bare + end;
    return null;
  };
  const packageDir = (rel) => {
    for (let d = path.dirname(rel); ; d = path.dirname(d)) {
      if (fs.existsSync(path.join(base, d, "package.json"))) return d;
      if (d === "." || d === path.dirname(d)) return ".";
    }
  };
  const resolve = (from, spec) => {
    if (/^\.+$/.test(spec) || /^\.[\w.]+$/.test(spec)) {
      // Python: from .module import x
      const up = spec.match(/^\.+/)[0].length - 1;
      return tryFile(path.join(path.dirname(from), "../".repeat(up), spec.replace(/^\.+/, "").replace(/\./g, "/")));
    }
    if (spec.startsWith(".")) return tryFile(path.normalize(path.join(path.dirname(from), spec)));
    if (/^[@~]\//.test(spec)) {
      const pkg = packageDir(from);
      return tryFile(path.normalize(path.join(pkg, "src", spec.slice(2)))) ?? tryFile(path.normalize(path.join(pkg, spec.slice(2))));
    }
    return null;
  };
  const edges = new Map();
  let budget = 1500;
  const scan = (rel, as) => {
    if (budget-- <= 0 || !CODE_EXT.includes(path.extname(rel))) return;
    let text = "";
    try {
      if (fs.statSync(path.join(base, rel)).size > 400000) return;
      text = fs.readFileSync(path.join(base, rel), "utf8");
    } catch {
      return;
    }
    for (const m of text.matchAll(IMPORTS)) {
      const target = resolve(rel, m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6]);
      const to = target && owner(target);
      if (to && to !== as) edges.set(`${as}\n${to}`, { from: as, to });
    }
  };
  const walk = (dir, as, depth) => {
    let entries = [];
    try {
      entries = fs.readdirSync(path.join(base, dir), { withFileTypes: true });
    } catch {}
    for (const e of entries) {
      if (e.name.startsWith(".") || e.name === "node_modules") continue;
      const rel = path.join(dir, e.name);
      if (e.isDirectory()) depth < 4 && walk(rel, owner(rel) ?? as, depth + 1);
      else if (kind.get(rel) !== "file") scan(rel, as);
    }
  };
  for (const [f, k] of kind) k === "file" ? scan(f, f) : walk(f, f, 0);
  return { edges: [...edges.values()], folders: dirs };
}
ipcMain.handle("map:graph", () => {
  try {
    return mapGraph();
  } catch {
    return { edges: [], folders: [] };
  }
});

/**
 * One instruction file: a header between --- lines (tytul, grupa, opis) and a body of "## " steps, paragraphs,
 * "- " list items and fenced blocks. A block opened with ```polecenie cwd=<folder> gets a Run button.
 */
function parseGuide(file) {
  const raw = fs.readFileSync(path.join(guidesDir(), file), "utf8");
  const head = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  const meta = {};
  const names = { title: "tytul", group: "grupa", description: "opis" };
  if (head) for (const line of head[1].split("\n")) { const i = line.indexOf(":"); if (i > 0) { const key = line.slice(0, i).trim(); meta[names[key] ?? key] = line.slice(i + 1).trim(); } }
  const blocks = [];
  const lines = raw.slice(head ? head[0].length : 0).split("\n");
  let para = [];
  const flush = () => { if (para.length) blocks.push({ type: "p", text: para.join(" ") }); para = []; };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = line.match(/^```(\w*)\s*(.*)$/);
    if (fence) {
      flush();
      const code = [];
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) code.push(lines[i]);
      const cwd = (fence[2].match(/cwd=(\S+)/) || [])[1] || ".";
      blocks.push({ type: "cmd", run: fence[1] === "polecenie" || fence[1] === "command", cwd, code: code.join("\n").trim(), index: blocks.length });
    } else if (line.startsWith("## ")) { flush(); blocks.push({ type: "h", text: line.slice(3).trim() }); }
    else if (line.startsWith("- ")) { flush(); blocks.push({ type: "li", text: line.slice(2).trim() }); }
    else if (!line.trim()) flush();
    else para.push(line.trim());
  }
  flush();
  // Paths written in backticks that exist on disk become "open file" buttons in the window.
  const files = new Set();
  for (const b of blocks) if (b.text) for (const m of b.text.matchAll(/`([^`]+)`/g)) { try { if (/[\/.]/.test(m[1]) && fs.existsSync(inside(m[1]))) files.add(m[1]); } catch {} }
  return { file, tytul: meta.tytul || file, grupa: meta.grupa || T("Other"), opis: meta.opis || "", blocks, files: [...files] };
}

const guides = () => {
  try {
    return fs.readdirSync(guidesDir()).filter((f) => f.endsWith(".md")).sort().map(parseGuide);
  } catch {
    return [];
  }
};

// ---- Project logo -------------------------------------------------------------------------------------------------
// A picture chosen by the user, copied to <home>/logos. The window gets it as a data: address.
const LOGOS = path.join(HOME, "logos");
const LOGO_TYPES = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".gif": "image/gif" };
function logoUrl(project) {
  if (!project.logo || !/^[\w.-]+$/.test(project.logo)) return "";
  try {
    const file = path.join(LOGOS, project.logo);
    if (fs.statSync(file).size > 2e6) return "";
    return `data:${LOGO_TYPES[path.extname(file).toLowerCase()]};base64,${fs.readFileSync(file).toString("base64")}`;
  } catch {
    return "";
  }
}
ipcMain.handle("projects:logo", async (_e, id, action) => {
  const s = store();
  const p = s.projekty.find((x) => x.id === id);
  if (!p) return false;
  const drop = () => p.logo && /^[\w.-]+$/.test(p.logo) && fs.rmSync(path.join(LOGOS, p.logo), { force: true });
  if (action === "clear") {
    drop();
    delete p.logo;
    writeFile(PROJECTS, s);
    return true;
  }
  const pick = await dialog.showOpenDialog(win, { title: T("Choose a logo"), properties: ["openFile"], filters: [{ name: T("Pictures"), extensions: Object.keys(LOGO_TYPES).map((x) => x.slice(1)) }] });
  if (pick.canceled || !pick.filePaths[0]) return false;
  const ext = path.extname(pick.filePaths[0]).toLowerCase();
  if (!LOGO_TYPES[ext]) return false;
  if (fs.statSync(pick.filePaths[0]).size > 2e6) {
    dialog.showMessageBox(win, { type: "info", message: T("This picture is too big."), detail: T("Choose a file smaller than 2 MB.") });
    return false;
  }
  drop();
  fs.mkdirSync(LOGOS, { recursive: true });
  p.logo = `${p.id}-${Date.now().toString(36)}${ext}`;
  fs.copyFileSync(pick.filePaths[0], path.join(LOGOS, p.logo));
  writeFile(PROJECTS, s);
  return true;
});

ipcMain.handle("settings:get", () => settings());
ipcMain.handle("settings:set", (_e, patch) => {
  const next = { ...settings() };
  if (patch && LANGUAGES.includes(patch.language)) next.language = patch.language;
  if (patch && CHATGPT_PLANS.includes(patch.chatgptPlan)) next.chatgptPlan = patch.chatgptPlan;
  writeFile(SETTINGS, next);
  setLanguage(next.language);
  if (panel && !panel.isDestroyed()) panel.webContents.reload();
  return next;
});

ipcMain.handle("config", () => {
  const s = store();
  const p = current();
  return {
    root: p.sciezka,
    projekt: { ...p, logoUrl: logoUrl(p), pliki: Object.fromEntries(Object.keys(FILE_NAMES).map((name) => [name.replace(".json", ""), dataRel(name)])) },
    projekty: s.projekty.map((x) => ({ ...x, logoUrl: logoUrl(x), brak: !fs.existsSync(x.sciezka) })),
    jezyk: settings().language,
    app: APP_NAME,
    serwery: servers(),
    ...sitesFile(),
    mapa: projectMap(),
    instrukcje: guides(),
    plan: fs.existsSync(path.join(p.sciezka, "docs/notatki/centrum-jazdy-plan.md")) ? "docs/notatki/centrum-jazdy-plan.md" : "",
  };
});

// ---- Projects ---------------------------------------------------------------------------------------------------

ipcMain.handle("projects:switch", (_e, id) => {
  const s = store();
  if (!s.projekty.some((p) => p.id === id)) return false;
  s.aktywny = id;
  writeFile(PROJECTS, s);
  return true;
});

const GUIDE_HELP = `---
title: How to write your own guide
group: ZXO Control Panel
description: Guides are plain text files in the project's guide folder. You can write them without programming.
---
## 1. Create a file

Copy this file and name it, for example, \`10-my-guide.md\`. The number at the start sets its place on the list.

## 2. Fill in the header

At the top of the file, between the \`---\` lines, write \`title\`, \`group\` and \`description\` (one sentence).

## 3. Write the steps

Every step starts with a line beginning with \`## \`. A file path in backticks becomes a button that opens the file.

A command with a "Run" button is a block that starts with three backticks and the word \`command\`, with the folder after \`cwd=\`. A block without the word \`command\` only gets a "Copy" button.

## 4. Refresh

Press "Refresh" in the top right corner of the app.
`;

/** The project data format (electron/data-format.md) with the project's own folder names filled in. Also the body of the "Connect your project" prompt. */
const dataFormat = (data, guides) => fs.readFileSync(path.join(__dirname, "data-format.md"), "utf8").replaceAll("{data}", data).replaceAll("{guides}", guides);
ipcMain.handle("format:get", () => dataFormat(current().dane, current().instrukcje));

/** What can be guessed from a folder: dev servers from package.json files (root, apps/*, packages/*) and main files. */
function detect(dir) {
  const found = [];
  const look = (rel) => {
    const pkg = readFile(path.join(dir, rel, "package.json"), null);
    const dev = pkg?.scripts?.dev;
    if (!dev) return;
    const port = Number((dev.match(/(?:--port|-p)[ =](\d+)/) || [])[1]) || 3000 + found.length;
    const name = rel === "." ? pkg.name || path.basename(dir) : path.basename(rel);
    const flag = /next|vite/.test(dev) && !/(--port|-p)[ =]\d+/.test(dev) ? ` -- --port ${port}` : "";
    found.push({ id: name.replace(/[^\w-]+/g, "-"), nazwa: name, port, cwd: rel, start: `npm run dev${flag}`, url: `http://localhost:${port}`, opis: `Development server (${dev}).`, pliki: [path.join(rel, "package.json")] });
  };
  look(".");
  for (const group of ["apps", "packages"]) {
    let dirs = [];
    try {
      dirs = fs.readdirSync(path.join(dir, group), { withFileTypes: true }).filter((d) => d.isDirectory());
    } catch {}
    for (const d of dirs) look(path.join(group, d.name));
  }
  const checks = [];
  const scan = (rel) => {
    const scripts = readFile(path.join(dir, rel, "package.json"), null)?.scripts ?? {};
    for (const name of ["typecheck", "lint", "test"]) if (scripts[name]) checks.push({ id: `${rel === "." ? "root" : path.basename(rel)}-${name}`, nazwa: `${rel === "." ? "Project" : path.basename(rel)}: ${name}`, grupa: name, cwd: rel, polecenie: `npm run ${name}` });
  };
  scan(".");
  for (const group of ["apps", "packages"]) {
    try {
      for (const d of fs.readdirSync(path.join(dir, group), { withFileTypes: true })) if (d.isDirectory()) scan(path.join(group, d.name));
    } catch {}
  }
  const main = ["README.md", "CLAUDE.md", "package.json", "pyproject.toml", "Cargo.toml", "docker-compose.yml", ".env.example"].filter((f) => fs.existsSync(path.join(dir, f)));
  return { found, main, checks };
}

ipcMain.handle("projects:add", async () => {
  const pick = await dialog.showOpenDialog(win, { title: T("Choose the project folder"), properties: ["openDirectory", "createDirectory"] });
  if (pick.canceled || !pick.filePaths[0]) return false;
  const dir = pick.filePaths[0];
  const s = store();
  const known = s.projekty.find((p) => p.sciezka === dir);
  if (known) {
    s.aktywny = known.id;
    writeFile(PROJECTS, s);
    return known.id;
  }
  let id = path.basename(dir).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "projekt";
  while (s.projekty.some((p) => p.id === id)) id += "-2";
  // Starter files go to <project>/.zxo (English names and keys); files that already exist there are kept.
  // A project that already has the first-format folder (.centrum) keeps using it.
  const old = fs.existsSync(path.join(dir, ".centrum"));
  const base = path.join(dir, old ? ".centrum" : ".zxo");
  const folders = old ? { dane: ".centrum/dane", instrukcje: ".centrum/instrukcje" } : { dane: ".zxo/data", instrukcje: ".zxo/guides" };
  if (!old) {
    const { found, main, checks } = detect(dir);
    const seed = (file, value) => !fs.existsSync(path.join(base, file)) && writeFile(path.join(base, file), rekey(value, KEYS_BACK));
    seed("data/servers.json", { _opis: "Servers of the project. cwd is counted from the project folder. Press Refresh after a change.", serwery: found });
    seed("data/checks.json", { _opis: "Checks: id, name, group, cwd, command. They run without asking, so list only commands that change nothing.", sprawdzenia: checks });
    seed("data/search.json", { _opis: "Documents whose text the search (⌘K) looks through, from 3 letters on: glossaries, notes, descriptions.", pliki: main.filter((f) => f.endsWith(".md")) });
    seed("data/sites.json", { _opis: "Live sites (id, name, url, cwd, build, deploy, files) and links to dashboards.", strony: [], linki: [] });
    seed("data/map.json", { _opis: "Project map: areas, topics, a description and files.", obszary: main.length ? [{ nazwa: "Project", tematy: [{ nazwa: "Main files", opis: "A starting point. Add your own topics here.", pliki: main }] }] : [] });
    if (!fs.existsSync(path.join(base, "README.md"))) fs.writeFileSync(path.join(base, "README.md"), dataFormat(folders.dane, folders.instrukcje));
    const help = path.join(base, "guides/00-how-to-write-a-guide.md");
    if (!fs.existsSync(help)) {
      fs.mkdirSync(path.dirname(help), { recursive: true });
      fs.writeFileSync(help, GUIDE_HELP);
    }
  }
  s.projekty.push({ id, nazwa: path.basename(dir), sciezka: dir, ...folders });
  s.aktywny = id;
  writeFile(PROJECTS, s);
  return id;
});

ipcMain.handle("projects:rename", (_e, id, name) => {
  const s = store();
  const p = s.projekty.find((x) => x.id === id);
  if (!p || !String(name).trim()) return false;
  p.nazwa = String(name).trim().slice(0, 60);
  writeFile(PROJECTS, s);
  return true;
});

/** Takes a project off the list. Its folder, its data files and its notes stay on disk. */
ipcMain.handle("projects:remove", async (_e, id) => {
  const s = store();
  const p = s.projekty.find((x) => x.id === id);
  if (!p || s.projekty.length < 2) return false;
  const { response } = await dialog.showMessageBox(win, {
    type: "question",
    buttons: [T("Remove from the list"), T("Cancel")],
    cancelId: 1,
    message: T("Remove the project “{name}” from {app}?", { name: p.nazwa, app: APP_NAME }),
    detail: T("It only disappears from the list. The project folder, its files and its notes stay on disk."),
  });
  if (response !== 0) return false;
  s.projekty = s.projekty.filter((x) => x.id !== id);
  writeFile(PROJECTS, s);
  return true;
});

// ---- Servers, sites, instruction commands -----------------------------------------------------------------------

ipcMain.handle("servers:status", async () => {
  const out = {};
  for (const s of servers()) out[s.id] = { up: await portOpen(s.port), ours: procs.has(scoped(s.id)) };
  return out;
});

ipcMain.handle("servers:start", (_e, id) => {
  const s = serverBy(id);
  if (!s || !s.start || procs.has(scoped(id))) return false;
  run(id, s.start, inside(s.cwd || "."));
  return true;
});

ipcMain.handle("servers:stop", async (_e, id) => {
  const s = serverBy(id);
  if (!s) return false;
  if (s.stop) {
    stopChild(scoped(id));
    run(`${id}:stop`, s.stop, inside(s.cwd || ".")).on("exit", () => send("changed", { id }));
    return true;
  }
  if (stopChild(scoped(id))) return true;
  // Started outside the app (a terminal, Claude): ask before closing someone else's process.
  const { response } = await dialog.showMessageBox(win, {
    type: "question",
    buttons: [T("Stop"), T("Cancel")],
    cancelId: 1,
    message: T("Stop “{name}”?", { name: s.nazwa }),
    detail: T("This server was started outside {app}. The process listening on port {port} will be closed.", { app: APP_NAME, port: s.port }),
  });
  if (response !== 0) return false;
  await sh(`lsof -ti tcp:${Number(s.port)} -sTCP:LISTEN | xargs kill`);
  return true;
});

ipcMain.handle("logs", (_e, id) => logs.get(scoped(id)) ?? []);

ipcMain.handle("sites:check", async (_e, url) => {
  const t = Date.now();
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(8000) });
    return { ok: res.ok, status: res.status, ms: Date.now() - t };
  } catch (err) {
    return { ok: false, status: 0, ms: Date.now() - t, error: String(err.cause?.code ?? err.message) };
  }
});

/** Build or deploy a site. A deploy always asks first: it changes what customers see. */
ipcMain.handle("sites:action", async (_e, id, kind) => {
  const site = sitesFile().strony.find((s) => s.id === id);
  const command = site && (kind === "wdroz" ? site.wdroz : site.zbuduj);
  if (!command) return false;
  const key = `${kind}:${id}`;
  if (procs.has(scoped(key))) return false;
  if (kind === "wdroz") {
    const { response } = await dialog.showMessageBox(win, {
      type: "warning",
      buttons: [T("Deploy to production"), T("Cancel")],
      cancelId: 1,
      defaultId: 1,
      message: T("Deploy “{name}” to production?", { name: site.nazwa }),
      detail: T("The current code from {folder} will go live at {url}.\n\n{command}", { folder: site.cwd, url: site.url, command }),
    });
    if (response !== 0) return false;
  }
  logs.set(scoped(key), []);
  run(key, command, inside(site.cwd || "."));
  return key;
});

/** Runs a command block of an instruction. The command is read from the file again, never taken from the window. */
ipcMain.handle("guides:run", async (_e, file, index) => {
  if (!/^[\w.-]+\.md$/.test(file)) return false;
  const block = parseGuide(file).blocks.find((b) => b.type === "cmd" && b.run && b.index === index);
  if (!block) return false;
  const key = `guide:${file}:${index}`;
  if (procs.has(scoped(key))) return key;
  const { response } = await dialog.showMessageBox(win, {
    type: "question",
    buttons: [T("Run"), T("Cancel")],
    cancelId: 1,
    message: T("Run this command?"),
    detail: T("Folder: {folder}\n\n{command}", { folder: block.cwd, command: block.code }),
  });
  if (response !== 0) return false;
  logs.set(scoped(key), []);
  run(key, block.code, inside(block.cwd));
  return key;
});

ipcMain.handle("git", async () => {
  const branch = (await sh("git rev-parse --abbrev-ref HEAD")).trim();
  if (!branch) return null;
  const [status, last] = await Promise.all([sh("git status --porcelain"), sh("git log -5 --format='%h|%ad|%s' --date=format:'%d.%m %H:%M'")]);
  return {
    branch,
    changed: status.split("\n").filter(Boolean).length,
    commits: last.split("\n").filter(Boolean).map((l) => { const [hash, date, ...rest] = l.split("|"); return { hash, date, subject: rest.join("|") }; }),
  };
});

// ---- Notebook: notes and tasks, general ("ogolne") or of the current project -------------------------------------
// Plain files in <home>/notatki/<scope>/: one .md per note (first line = title), zadania.json.

const noteDir = (scope) => path.join(HOME, "notatki", scope === "ogolne" ? "ogolne" : current().id);
const noteFile = (scope, id) => {
  if (!/^[\w-]+$/.test(id)) throw new Error(T("This is not a valid note name."));
  return path.join(noteDir(scope), `${id}.md`);
};

ipcMain.handle("notes:list", (_e, scope) => {
  const dir = noteDir(scope);
  let files = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
  } catch {}
  return files
    .map((f) => {
      const text = fs.readFileSync(path.join(dir, f), "utf8");
      const lines = text.split("\n");
      return { id: f.slice(0, -3), title: (lines[0] || "").replace(/^#+\s*/, "").trim() || T("Untitled"), preview: lines.slice(1).join(" ").trim().slice(0, 90), at: fs.statSync(path.join(dir, f)).mtimeMs };
    })
    .sort((a, b) => b.at - a.at);
});
ipcMain.handle("notes:read", (_e, scope, id) => fs.readFileSync(noteFile(scope, id), "utf8"));
ipcMain.handle("notes:write", (_e, scope, id, text) => {
  fs.mkdirSync(noteDir(scope), { recursive: true });
  fs.writeFileSync(noteFile(scope, id), String(text));
  return true;
});
ipcMain.handle("notes:create", (_e, scope) => {
  const id = `n${Date.now().toString(36)}`;
  fs.mkdirSync(noteDir(scope), { recursive: true });
  fs.writeFileSync(noteFile(scope, id), "");
  return id;
});
/** A deleted note goes to the macOS Trash, so it can be put back. */
ipcMain.handle("notes:trash", async (_e, scope, id) => {
  await shell.trashItem(noteFile(scope, id));
  return true;
});
ipcMain.handle("notes:folder", (_e, scope) => {
  fs.mkdirSync(noteDir(scope), { recursive: true });
  return shell.openPath(noteDir(scope));
});
ipcMain.handle("tasks:get", (_e, scope) => readFile(path.join(noteDir(scope), "zadania.json"), []));
ipcMain.handle("tasks:set", (_e, scope, tasks) => {
  if (!Array.isArray(tasks)) return false;
  writeFile(path.join(noteDir(scope), "zadania.json"), tasks.map((t) => ({ id: String(t.id), text: String(t.text).slice(0, 500), done: !!t.done })));
  return true;
});

// ---- Claude and ChatGPT: shortcuts, usage meter, scheduled tasks -------------------------------------------------
// Shortcuts are ready prompts: { id, nazwa, opis, tekst }. Project ones live in <dane>/skroty.json, general ones in
// <home>/skroty.json; both hold { claude: [], codex: [], gemini: [], chatgpt: [] }.
// The starter lists below are written once into the user's own file, in plain English; they are not translated.

const CLAUDE_DIR = path.join(os.homedir(), ".claude");
const shortcutFile = (scope) => (scope === "ogolne" ? path.join(HOME, "skroty.json") : dataPath("skroty.json"));
const AI_KINDS = ["claude", "codex", "gemini", "chatgpt"];
const GENERAL_SHORTCUTS = {
  claude: [
    { id: "g1", nazwa: "Explain this project to me", opis: "A short overview: what is where and how to run it.", tekst: "Look through this project and explain it to me in plain language: what it is for, what parts it is made of, which files matter most and how to run it locally. Do not change anything." },
    { id: "g2", nazwa: "Tidy up and commit", opis: "Checks the changes and splits them into commits, without pushing.", tekst: "Show me the uncommitted changes in this repository, suggest how to split them into commits with clear messages and, once I agree, make the commits. Do not push anything without asking." },
    { id: "g3", nazwa: "Fill in ZXO Control Panel for this project", opis: "Project map, servers and guides in the .zxo folder.", tekst: "This project is added to my ZXO Control Panel app. Fill in the files in the project's .zxo/data folder: servers.json (development servers with their ports), sites.json (live sites, if there are any), map.json (areas, topics, a plain description and the paths of the files responsible for each topic). Then add to the .zxo/guides folder a few step-by-step guides for the most common changes. Look at the existing files for the format. Check that every path exists." },
  ],
  codex: [],
  gemini: [],
  chatgpt: [
    { id: "c1", nazwa: "Fix my text", opis: "Proofreading without changing the meaning.", tekst: "Fix the text below: mistakes, punctuation, clumsy sentences. Do not change the meaning or the tone. Show the corrected version and briefly list the most important changes.\n\nText:\n" },
    { id: "c2", nazwa: "Translate into English", opis: "Natural business English.", tekst: "Translate the text below into natural business English (British). Keep the meaning and the length.\n\nText:\n" },
    { id: "c3", nazwa: "Brainstorm: names", opis: "20 name ideas, each with a short reason.", tekst: "Suggest 20 names for the product below. Short and easy to say in several languages. Add one sentence of reasoning to each.\n\nProduct:\n" },
    { id: "c4", nazwa: "Summarise and list decisions", opis: "A summary of a long text or conversation.", tekst: "Summarise the text below in 5 points, then list separately the decisions to make and the things to do.\n\nText:\n" },
  ],
};
function shortcuts(scope) {
  const file = shortcutFile(scope);
  if (scope === "ogolne" && !fs.existsSync(file)) writeFile(file, GENERAL_SHORTCUTS);
  const data = rekey(readFile(file, {}), KEYS);
  return Object.fromEntries(AI_KINDS.map((kind) => [kind, data[kind] ?? []]));
}
ipcMain.handle("shortcuts:get", (_e, kind) => ({ projekt: shortcuts("projekt")[kind] ?? [], ogolne: shortcuts("ogolne")[kind] ?? [] }));
ipcMain.handle("shortcuts:save", (_e, kind, scope, list) => {
  if (!AI_KINDS.includes(kind) || !Array.isArray(list)) return false;
  const all = { ...rekey(readFile(shortcutFile(scope), {}), KEYS), ...shortcuts(scope) };
  all[kind] = list.map((x) => ({ id: String(x.id), nazwa: String(x.nazwa).slice(0, 80), opis: String(x.opis ?? "").slice(0, 200), tekst: String(x.tekst) }));
  // A project file is written in the format it already has; the general one stays as it is.
  if (scope !== "ogolne" && path.basename(shortcutFile(scope)) === "shortcuts.json") writeData("skroty.json", all);
  else writeFile(shortcutFile(scope), all);
  return true;
});

// ---- AI tools: Claude Code, Codex, Gemini ---------------------------------------------------------------------------
// Each tool is a command-line program that keeps its own session files on this Mac. The app reads those files
// (tokens, session titles), starts the tool in Terminal in the project folder, and never sends anything out.
const CODEX_DIR = path.join(os.homedir(), ".codex", "sessions");
const GEMINI_DIR = path.join(os.homedir(), ".gemini", "tmp");
const AI_TOOLS = {
  claude: { nazwa: "Claude Code", bin: "claude", dir: path.join(os.homedir(), ".claude", "projects"), start: (file) => `exec claude "$(cat ${file})"`, resume: (id) => `exec claude --resume ${id}` },
  codex: { nazwa: "Codex", bin: "codex", dir: CODEX_DIR, start: (file) => `exec codex "$(cat ${file})"`, resume: (id) => `exec codex resume ${id}` },
  gemini: { nazwa: "Gemini CLI", bin: "gemini", dir: GEMINI_DIR, start: (file) => `exec gemini -i "$(cat ${file})"`, resume: null },
};
const quote = (v) => `'${v.replace(/'/g, `'\\''`)}'`;
/** Opens Terminal in the project folder and runs one line there. Done with a .command file, so macOS needs no extra permission to control Terminal. */
async function inTerminal(label, line) {
  const dir = path.join(HOME, ".uruchom");
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".command")) fs.rmSync(path.join(dir, f), { force: true });
  const script = path.join(dir, `run-${Date.now().toString(36)}.command`);
  fs.writeFileSync(script, `#!/bin/zsh -l\ncd ${quote(root())} || exit 1\nclear\necho ${quote(`${APP_NAME} → ${label} · ${current().nazwa}`)}\n${line}\n`, { mode: 0o755 });
  const err = await shell.openPath(script);
  return err ? { ok: false, error: err } : { ok: true };
}
async function aiRun(tool, text) {
  const t = AI_TOOLS[tool];
  if (!t) return { ok: false, error: "?" };
  const dir = path.join(HOME, ".uruchom");
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".txt")) fs.rmSync(path.join(dir, f), { force: true });
  const prompt = path.join(dir, `prompt-${Date.now().toString(36)}.txt`);
  fs.writeFileSync(prompt, String(text));
  return inTerminal(t.nazwa, t.start(quote(prompt)));
}
ipcMain.handle("claude:run", (_e, text) => aiRun("claude", text));
ipcMain.handle("ai:run", (_e, tool, text) => aiRun(tool, text));
ipcMain.handle("ai:resume", (_e, tool, id) => {
  const t = AI_TOOLS[tool];
  if (!t || !t.resume || !/^[\w-]+$/.test(String(id))) return { ok: false, error: "?" };
  return inTerminal(t.nazwa, t.resume(String(id)));
});
// ChatGPT keeps no files on this Mac, so its numbers come from the person's own data export (Settings → Data controls
// → Export data on chatgpt.com): a zip with conversations.json. It is read here once and summed up in <home>/.cache/chatgpt.json.
const CHATGPT_CACHE = path.join(HOME, ".cache", "chatgpt.json");
function summariseChatGpt(list) {
  const days = {};
  const models = {};
  const recent = [];
  let sent = 0;
  for (const c of Array.isArray(list) ? list : []) {
    const at = (c.update_time || c.create_time || 0) * 1000;
    recent.push({ id: String(c.conversation_id || c.id || ""), tytul: firstLine(c.title || ""), at });
    const started = dayOf((c.create_time || 0) * 1000);
    if (started) (days[started] ??= { sent: 0, convs: 0 }).convs += 1;
    for (const node of Object.values(c.mapping ?? {})) {
      const m = node?.message;
      if (!m || !m.create_time) continue;
      const role = m.author?.role;
      if (role === "user") {
        const day = dayOf(m.create_time * 1000);
        if (day) (days[day] ??= { sent: 0, convs: 0 }).sent += 1;
        sent += 1;
      } else if (role === "assistant") {
        const model = m.metadata?.model_slug || "?";
        models[model] = (models[model] ?? 0) + 1;
      }
    }
  }
  recent.sort((a, b) => b.at - a.at);
  const all = Object.keys(days).sort();
  return { importedAt: Date.now(), conversations: recent.length, sent, first: all[0] ?? "", last: all[all.length - 1] ?? "", days, models, recent: recent.slice(0, 40).filter((x) => /^[\w-]+$/.test(x.id)) };
}
ipcMain.handle("chatgpt:usage", () => readFile(CHATGPT_CACHE, null));
ipcMain.handle("chatgpt:import", async () => {
  const pick = await dialog.showOpenDialog(win, { title: T("Choose your ChatGPT data export"), properties: ["openFile"], filters: [{ name: T("ChatGPT data export"), extensions: ["zip", "json"] }] });
  if (pick.canceled || !pick.filePaths[0]) return null;
  const file = pick.filePaths[0];
  try {
    const text = file.toLowerCase().endsWith(".zip")
      ? await new Promise((resolve, reject) => execFile("unzip", ["-p", file, "conversations.json"], { maxBuffer: 1.5e9, encoding: "utf8" }, (err, out) => (err ? reject(err) : resolve(out))))
      : fs.readFileSync(file, "utf8");
    const summary = summariseChatGpt(JSON.parse(text));
    writeFile(CHATGPT_CACHE, summary);
    return summary;
  } catch {
    dialog.showMessageBox(win, { type: "warning", message: T("This file could not be read."), detail: T("Choose the zip file from the ChatGPT data export, or the conversations.json file inside it.") });
    return null;
  }
});

/** Which tools are installed (found by a login shell) and which have session files on this Mac. */
let toolsAt = 0;
let toolsFound = {};
ipcMain.handle("ai:tools", async () => {
  if (Date.now() - toolsAt > 60000) {
    const res = await sh(Object.values(AI_TOOLS).map((t) => `command -v ${t.bin} >/dev/null 2>&1 && echo ${t.bin}`).join("; ") + "; true");
    toolsFound = Object.fromEntries(Object.entries(AI_TOOLS).map(([id, t]) => [id, String(res).split("\n").includes(t.bin)]));
    toolsAt = Date.now();
  }
  return Object.fromEntries(Object.entries(AI_TOOLS).map(([id, t]) => [id, { nazwa: t.nazwa, jest: !!toolsFound[id], zapisy: fs.existsSync(t.dir), wznawianie: !!t.resume }]));
});

const firstLine = (text) => String(text ?? "").replace(/\s+/g, " ").trim().slice(0, 110);
/** The newest sessions of one tool that belong to the current project: id, first sentence, time. Read on this Mac only. */
/** The sessions of one tool that belong to the current project and changed since `since`: id, first sentence, time. Read on this Mac only. */
async function sessionsOf(tool, since, limit) {
  const out = [];
  try {
    if (tool === "claude") {
      const dir = path.join(AI_TOOLS.claude.dir, root().replace(/[^A-Za-z0-9]/g, "-"));
      const files = fs.readdirSync(dir).filter((f) => f.endsWith(".jsonl")).map((f) => ({ f, at: fs.statSync(path.join(dir, f)).mtimeMs })).filter((x) => x.at >= since).sort((a, b) => b.at - a.at).slice(0, limit);
      for (const { f, at } of files) {
        // The title is in the first part of the file: a "summary" line, or the first thing the user wrote.
        const fd = fs.openSync(path.join(dir, f), "r");
        const buf = Buffer.alloc(200000);
        const head = buf.toString("utf8", 0, fs.readSync(fd, buf, 0, buf.length, 0));
        fs.closeSync(fd);
        let title = "";
        for (const line of head.split("\n")) {
          if (!line.includes('"summary"') && !line.includes('"user"')) continue;
          try {
            const d = JSON.parse(line);
            if (d.type === "summary" && d.summary) { title = d.summary; break; }
            const c = d.type === "user" && !d.isMeta ? d.message?.content : null;
            const text = typeof c === "string" ? c : Array.isArray(c) ? c.find((x) => x.type === "text")?.text : "";
            if (text && !text.startsWith("<") && !title) title = text;
          } catch {}
        }
        out.push({ id: f.replace(".jsonl", ""), tytul: firstLine(title), at });
      }
    } else if (tool === "codex") {
      const here = root();
      for (const f of logFiles(CODEX_DIR, since).sort((a, b) => b.at - a.at)) {
        if (out.length >= limit) break;
        const { meta } = await parseCodex(f.full);
        if (meta.cwd && (meta.cwd === here || meta.cwd.startsWith(here + path.sep))) out.push({ id: meta.id, tytul: firstLine(meta.title), at: f.at });
      }
    } else if (tool === "gemini") {
      const dir = path.join(GEMINI_DIR, crypto.createHash("sha256").update(root()).digest("hex"), "chats");
      for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
        const at = fs.statSync(path.join(dir, f)).mtimeMs;
        if (at < since) continue;
        const { meta } = parseGemini(path.join(dir, f));
        out.push({ id: meta.id || f, tytul: firstLine(meta.title), at });
      }
      out.sort((a, b) => b.at - a.at);
    }
  } catch {}
  return out.slice(0, limit);
}
ipcMain.handle("ai:sessions", (_e, tool) => sessionsOf(tool, Date.now() - 90 * 864e5, 20));

ipcMain.handle("claude:info", () => {
  const acc = readFile(path.join(os.homedir(), ".claude.json"), {}).oauthAccount ?? {};
  const names = { claude_max: "Claude Max", claude_pro: "Claude Pro", claude_team: "Claude Team", claude_enterprise: "Claude Enterprise" };
  let tasks = [];
  try {
    tasks = fs.readdirSync(path.join(CLAUDE_DIR, "scheduled-tasks"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => {
      let opis = "";
      try {
        opis = (fs.readFileSync(path.join(CLAUDE_DIR, "scheduled-tasks", d.name, "SKILL.md"), "utf8").match(/^description:\s*(.+)$/m) || [])[1] || "";
      } catch {}
      return { id: d.name, opis };
    });
  } catch {}
  const slug = root().replace(/[^A-Za-z0-9]/g, "-");
  return { plan: names[acc.organizationType] ?? acc.organizationType ?? "", tier: String(acc.organizationRateLimitTier ?? acc.userRateLimitTier ?? ""), tasks, memory: fs.existsSync(path.join(CLAUDE_DIR, "projects", slug, "memory", "MEMORY.md")), prices: Object.keys(readFile(path.join(HOME, "cennik.json"), {}).modele ?? {}).length > 0 };
});

/** Files outside the project that the window may open: the app's own folder and Claude's task and memory files. */
ipcMain.handle("open:special", (_e, kind, name = "") => {
  const safe = /^[\w.-]*$/.test(name);
  if (!safe) return null;
  if (kind === "home") {
    const file = path.join(HOME, name);
    if (name === "cennik.json" && !fs.existsSync(file)) writeFile(file, { _opis: "Prices in US dollars per million tokens, used to estimate the cost in the usage meter. The key is the model name shown in the meter. we = input, wy = output, zapis = cache write, odczyt = cache read.", modele: { "example-model-name": { we: 0, wy: 0, zapis: 0, odczyt: 0 } } });
    return shell.openPath(file);
  }
  if (kind === "task") return shell.openPath(path.join(CLAUDE_DIR, "scheduled-tasks", name, "SKILL.md"));
  if (kind === "memory") return shell.openPath(path.join(CLAUDE_DIR, "projects", root().replace(/[^A-Za-z0-9]/g, "-"), "memory"));
  return null;
});

// Usage meter: reads Claude Code's own session logs (~/.claude/projects/**/*.jsonl) of the last 30 days and adds up
// tokens per day, model and project. Each file is parsed once and cached by size and date in .cache/zuzycie.json.
const USAGE_CACHE = path.join(HOME, ".cache", "zuzycie.json");
let usageRun = null;

function logFiles(dir, since, out = []) {
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {}
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) logFiles(full, since, out);
    else if (e.name.endsWith(".jsonl")) {
      const st = fs.statSync(full);
      if (st.mtimeMs >= since) out.push({ full, at: st.mtimeMs, sig: `${st.size}:${Math.round(st.mtimeMs)}` });
    }
  }
  return out;
}

/** One log file → rows "day|model" → [input, output, cache write, cache read, messages]. A message is counted once. */
function parseLog(file) {
  return new Promise((resolve) => {
    const seen = new Map();
    const rl = require("node:readline").createInterface({ input: fs.createReadStream(file, { encoding: "utf8" }), crlfDelay: Infinity });
    rl.on("line", (line) => {
      if (!line.includes('"usage"') || !line.includes('"assistant"')) return;
      try {
        const d = JSON.parse(line);
        const m = d.message;
        const u = m?.usage;
        if (!u || !d.timestamp || m.model === "<synthetic>") return;
        const t = new Date(d.timestamp);
        const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
        seen.set(m.id || d.uuid, [day, m.model || "?", u.input_tokens || 0, u.output_tokens || 0, u.cache_creation_input_tokens || 0, u.cache_read_input_tokens || 0]);
      } catch {}
    });
    rl.on("close", () => {
      const rows = {};
      for (const [day, model, a, b, c, d] of seen.values()) {
        const r = (rows[`${day}|${model}`] ??= [0, 0, 0, 0, 0]);
        r[0] += a; r[1] += b; r[2] += c; r[3] += d; r[4] += 1;
      }
      resolve(rows);
    });
    rl.on("error", () => resolve({}));
  });
}

const dayOf = (stamp) => {
  const t = new Date(stamp);
  return Number.isNaN(t.getTime()) ? "" : `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
};
/** One Codex session file → rows like parseLog, plus where it ran and how it began. Codex writes a running total, so the last total is the session's use. */
function parseCodex(file) {
  return new Promise((resolve) => {
    const meta = { cwd: "", id: "", title: "" };
    let day = "";
    let model = "codex";
    let total = null;
    let turns = 0;
    const rl = require("node:readline").createInterface({ input: fs.createReadStream(file, { encoding: "utf8" }), crlfDelay: Infinity });
    rl.on("line", (line) => {
      const head = line.slice(0, 160);
      try {
        if (head.includes('"session_meta"')) {
          const p = JSON.parse(line).payload ?? {};
          meta.cwd = p.cwd || "";
          meta.id = p.session_id || p.id || "";
          day = dayOf(p.timestamp);
        } else if (head.includes('"turn_context"')) {
          model = JSON.parse(line).payload?.model || model;
        } else if (head.includes('"token_count"')) {
          total = JSON.parse(line).payload?.info?.total_token_usage ?? total;
        } else if (head.includes('"task_complete"')) {
          turns += 1;
        } else if (!meta.title && head.includes('"user_message"')) {
          // Skip machine-written openings (context notes, scheduled-task wrappers): the title is what a person typed.
          const text = String(JSON.parse(line).payload?.message || "").trim();
          if (text && !text.startsWith("<") && !text.startsWith("This session is being continued")) meta.title = text;
        }
      } catch {}
    });
    const done = () => {
      const rows = {};
      if (total && day) {
        const cached = total.cached_input_tokens || 0;
        rows[`${day}|${model}`] = [Math.max(0, (total.input_tokens || 0) - cached), total.output_tokens || 0, total.cache_write_input_tokens || 0, cached, turns || 1];
      }
      resolve({ rows, meta });
    };
    rl.on("close", done);
    rl.on("error", done);
  });
}
/** One Gemini CLI chat file (a JSON document with messages; the assistant's messages carry token counts). */
function parseGemini(file) {
  const rows = {};
  const meta = { hash: "", id: "", title: "" };
  try {
    if (fs.statSync(file).size > 2e7) return { rows, meta };
    const d = JSON.parse(fs.readFileSync(file, "utf8"));
    meta.hash = d.projectHash || path.basename(path.dirname(path.dirname(file)));
    meta.id = d.sessionId || "";
    for (const m of d.messages ?? []) {
      const text = typeof m.content === "string" ? m.content : Array.isArray(m.content) ? m.content.map((x) => x.text ?? "").join(" ") : "";
      if (m.type === "user" && !meta.title) meta.title = text;
      const k = m.tokens;
      const day = dayOf(m.timestamp || d.startTime);
      if (!k || !day) continue;
      const r = (rows[`${day}|${m.model || "gemini"}`] ??= [0, 0, 0, 0, 0]);
      const cached = k.cached || 0;
      r[0] += Math.max(0, (k.input || 0) - cached); r[1] += (k.output || 0) + (k.thoughts || 0); r[3] += cached; r[4] += 1;
    }
  } catch {}
  return { rows, meta };
}

async function usage() {
  const base = path.join(CLAUDE_DIR, "projects");
  const since = Date.now() - 31 * 864e5;
  const files = logFiles(base, since);
  const codex = logFiles(CODEX_DIR, since);
  const gemini = [];
  try {
    for (const hash of fs.readdirSync(GEMINI_DIR)) {
      const chats = path.join(GEMINI_DIR, hash, "chats");
      if (!fs.existsSync(chats)) continue;
      for (const name of fs.readdirSync(chats)) {
        const st = fs.statSync(path.join(chats, name));
        if (name.endsWith(".json") && st.mtimeMs >= since) gemini.push({ full: path.join(chats, name), sig: `${st.size}:${Math.round(st.mtimeMs)}` });
      }
    }
  } catch {}
  const cache = readFile(USAGE_CACHE, {});
  const next = {};
  let done = 0;
  const all = files.length + codex.length + gemini.length;
  const step = async (f, parse) => {
    const hit = cache[f.full];
    next[f.full] = hit && hit.sig === f.sig && hit.v === 3 ? hit : { v: 3, sig: f.sig, ...(await parse(f.full)) };
    send("usage:progress", { done: ++done, all });
  };
  for (const f of files) await step(f, async (file) => ({ tool: "claude", rows: await parseLog(file) }));
  for (const f of codex) await step(f, async (file) => ({ tool: "codex", ...(await parseCodex(file)) }));
  for (const f of gemini) await step(f, async (file) => ({ tool: "gemini", ...parseGemini(file) }));
  writeFile(USAGE_CACHE, next);
  const list = store().projekty;
  const byHash = Object.fromEntries(list.map((p) => [crypto.createHash("sha256").update(p.sciezka).digest("hex"), p.nazwa]));
  const byFolder = (cwd) => (cwd ? list.find((p) => cwd === p.sciezka || cwd.startsWith(p.sciezka + path.sep))?.nazwa ?? path.basename(cwd) : "?");
  // Project = the first folder under ~/.claude/projects; its name is the project path with dashes.
  const names = Object.fromEntries(store().projekty.map((p) => [p.sciezka.replace(/[^A-Za-z0-9]/g, "-"), p.nazwa]));
  const out = [];
  for (const [full, { rows, tool, meta }] of Object.entries(next)) {
    const slug = path.relative(base, full).split(path.sep)[0];
    const project = tool === "codex" ? byFolder(meta?.cwd) : tool === "gemini" ? byHash[meta?.hash] ?? "?" : names[slug] ?? slug.split("-").filter(Boolean).slice(-2).join(" ");
    for (const [key, v] of Object.entries(rows ?? {})) {
      const [day, model] = key.split("|");
      out.push({ tool, day, model, project, we: v[0], wy: v[1], zapis: v[2], odczyt: v[3], n: v[4] });
    }
  }
  return { rows: out, prices: readFile(path.join(HOME, "cennik.json"), {}).modele ?? {}, at: Date.now() };
}
ipcMain.handle("usage", () => (usageRun ??= usage().finally(() => (usageRun = null))));

// Links: groups of links and places where account files live. Project file <dane>/linki.json, general HOME/linki.json.
const GENERAL_LINKS = { _opis: "Links shared by all projects. grupy (groups): [{ nazwa (name), linki (links): [{ nazwa (name), url, opis (description) }] }].", grupy: [{ nazwa: "AI", linki: [{ nazwa: "Claude: usage and limit", url: "https://claude.ai/settings/usage", opis: "The official meter of the plan's limit." }, { nazwa: "Claude", url: "https://claude.ai", opis: "" }, { nazwa: "ChatGPT", url: "https://chatgpt.com", opis: "" }] }, { nazwa: "Code and hosting", linki: [{ nazwa: "GitHub", url: "https://github.com", opis: "" }, { nazwa: "Vercel", url: "https://vercel.com/dashboard", opis: "" }, { nazwa: "Supabase", url: "https://supabase.com/dashboard", opis: "" }] }] };
ipcMain.handle("links", () => {
  const general = path.join(HOME, "linki.json");
  if (!fs.existsSync(general)) writeFile(general, GENERAL_LINKS);
  const project = readJson("linki.json", {});
  const konta = (project.konta ?? []).map((k) => ({ ...k, jest: !!k.plik && fs.existsSync(path.resolve(root(), k.plik)) }));
  return { projekt: project.grupy ?? [], konta, ogolne: readFile(general, {}).grupy ?? [] };
});

// ---- Checks, database actions, Git ------------------------------------------------------------------------------
// Checks (<dane>/sprawdzenia.json) run without asking: they only read. Database actions (<dane>/baza.json) always
// ask first, because some of them change data. Both are plain commands kept in the project's data files.

const checksFile = () => readJson("sprawdzenia.json", { sprawdzenia: [] }).sprawdzenia ?? [];
const dbFile = () => ({ opis: "", akcje: [], migracje: "", kopie: "", ...readJson("baza.json", {}) });
/** The newest files of a folder inside the project, for the lists of migrations and backups. */
function newest(rel, count) {
  if (!rel) return [];
  try {
    const dir = inside(rel);
    return fs.readdirSync(dir).filter((f) => !f.startsWith(".")).map((f) => ({ nazwa: f, plik: path.join(rel, f), at: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a, b) => (a.nazwa < b.nazwa ? 1 : -1)).slice(0, count);
  } catch {
    return [];
  }
}
ipcMain.handle("dev", () => {
  const db = dbFile();
  let all = 0;
  try {
    all = db.migracje ? fs.readdirSync(inside(db.migracje)).length : 0;
  } catch {}
  return { sprawdzenia: checksFile(), baza: { ...db, has: fs.existsSync(dataPath("baza.json")), migracjeLista: newest(db.migracje, 12), migracjeRazem: all, kopieLista: newest(db.kopie, 8) } };
});
ipcMain.handle("checks:run", (_e, id) => {
  const c = checksFile().find((x) => x.id === id);
  const key = `check:${id}`;
  if (!c || procs.has(scoped(key))) return false;
  logs.set(scoped(key), []);
  run(key, c.polecenie, inside(c.cwd || "."));
  return key;
});
ipcMain.handle("db:run", async (_e, id) => {
  const a = dbFile().akcje.find((x) => x.id === id);
  const key = `db:${id}`;
  if (!a || procs.has(scoped(key))) return false;
  const { response } = await dialog.showMessageBox(win, {
    type: a.grozne ? "warning" : "question",
    buttons: [a.grozne ? T("Yes, run it") : T("Run"), T("Cancel")],
    cancelId: 1,
    defaultId: a.grozne ? 1 : 0,
    message: `${a.nazwa}?`,
    detail: `${a.opis || ""}${a.grozne ? "\n\n" + T("This action changes or deletes data.") : ""}\n\n` + T("Folder: {folder}\n{command}", { folder: a.cwd || ".", command: a.polecenie }),
  });
  if (response !== 0) return false;
  logs.set(scoped(key), []);
  run(key, a.polecenie, inside(a.cwd || "."));
  return key;
});

/** git with plain arguments (no shell), so file names and commit messages cannot be read as commands. */
const git = (args, opts = {}) =>
  new Promise((resolve) => execFile("git", args, { cwd: root(), maxBuffer: 8e6, ...opts }, (err, out, errOut) => resolve({ ok: !err, out: String(out), err: String(errOut || err?.message || "") })));

/** The address of a remote for the browser: git@github.com:user/repo.git → https://github.com/user/repo. */
const webUrl = (remote) => {
  const ssh = remote.match(/^(?:ssh:\/\/)?git@([\w.-]+)[:/]([\w./~-]+?)(?:\.git)?$/);
  if (ssh) return `https://${ssh[1]}/${ssh[2]}`;
  const web = remote.match(/^https:\/\/(?:[^@/]+@)?([\w.-]+\/[\w./~-]+?)(?:\.git)?$/);
  return web ? `https://${web[1]}` : "";
};
/** Makes the project folder a Git repository. Asks first. */
ipcMain.handle("git:init", async () => {
  const { response } = await dialog.showMessageBox(win, { type: "question", buttons: [T("Start Git"), T("Cancel")], cancelId: 1, message: T("Start Git in this project?"), detail: T("This creates a .git folder in {folder}. Your files are not changed and nothing is sent anywhere.", { folder: root() }) });
  if (response !== 0) return { ok: false, err: "" };
  return git(["init", "-b", "main"]);
});
/** Connects the repository to a remote one (GitHub, GitLab, your own server). Asks first; nothing is pushed here. */
ipcMain.handle("git:remote", async (_e, url) => {
  const address = String(url).trim();
  if (!/^(https:\/\/[\w.-]+\/[\w./~-]+|git@[\w.-]+:[\w./~-]+|ssh:\/\/[\w.@-]+[:/][\w./~-]+)$/.test(address)) return { ok: false, err: T("This does not look like a repository address. Example: https://github.com/name/project.git") };
  const has = (await git(["remote", "get-url", "origin"])).ok;
  const { response } = await dialog.showMessageBox(win, { type: "question", buttons: [T("Connect"), T("Cancel")], cancelId: 1, message: has ? T("Change the remote repository of this project?") : T("Connect this project to a remote repository?"), detail: T("Address: {address}\n\nNothing is sent yet. Sending happens only when you press Push and confirm.", { address }) });
  if (response !== 0) return { ok: false, err: "" };
  return git(["remote", has ? "set-url" : "add", "origin", address]);
});

ipcMain.handle("git:status", async () => {
  if ((await git(["rev-parse", "--is-inside-work-tree"])).out.trim() !== "true") return null;
  // symbolic-ref also answers in a repository that has no commit yet.
  const branch = (await git(["symbolic-ref", "--short", "HEAD"])).out.trim() || (await git(["rev-parse", "--abbrev-ref", "HEAD"])).out.trim() || "main";
  const [st, log, ab, remote] = await Promise.all([
    git(["-c", "core.quotePath=false", "status", "--porcelain", "-uall"]),
    git(["log", "-15", "--format=%h|%ad|%an|%s", "--date=format:%d.%m %H:%M"]),
    git(["rev-list", "--left-right", "--count", "@{upstream}...HEAD"]),
    git(["remote", "get-url", "origin"]),
  ]);
  const files = st.out.split("\n").filter(Boolean).map((l) => {
    const code = l.slice(0, 2);
    const file = l.slice(3).replace(/^"|"$/g, "");
    return { code, plik: file.includes(" -> ") ? file.split(" -> ")[1] : file, stan: code.includes("?") ? "nowy" : code.includes("D") ? "usunięty" : code.includes("R") ? "przeniesiony" : code.includes("A") ? "dodany" : "zmieniony" };
  });
  const [behind, ahead] = ab.ok ? ab.out.trim().split(/\s+/).map(Number) : [0, 0];
  return {
    branch, files, ahead: ahead || 0, behind: behind || 0, upstream: ab.ok, remote: remote.out.trim().replace(/\/\/[^@/]+@/, "//"), web: webUrl(remote.out.trim()), empty: !log.out.trim(),
    commits: log.out.split("\n").filter(Boolean).map((l) => { const [hash, date, author, ...rest] = l.split("|"); return { hash, date, author, subject: rest.join("|") }; }),
  };
});
ipcMain.handle("git:diff", async (_e, file, fresh) => {
  inside(file);
  if (fresh) {
    try {
      const st = fs.statSync(inside(file));
      if (st.isDirectory() || st.size > 200000) return T("(new file, too big to preview)");
      const text = fs.readFileSync(inside(file), "utf8");
      return text.includes("\u0000") ? T("(new binary file)") : text.split("\n").map((l) => `+${l}`).join("\n");
    } catch {
      return "";
    }
  }
  const d = await git(["diff", "HEAD", "--", file]);
  return d.out.length > 300000 ? d.out.slice(0, 300000) + "\n" + T("… (cut off)") : d.out || T("(no text differences)");
});
/** Commits the chosen files only. Nothing is pushed here. */
ipcMain.handle("git:commit", async (_e, message, files) => {
  if (!String(message).trim() || !Array.isArray(files) || !files.length) return { ok: false, err: T("Write a description and choose files.") };
  for (const f of files) inside(f);
  const add = await git(["add", "-A", "--", ...files]);
  if (!add.ok) return add;
  return git(["commit", "-m", String(message).trim(), "--", ...files]);
});
ipcMain.handle("git:push", async () => {
  const branch = (await git(["rev-parse", "--abbrev-ref", "HEAD"])).out.trim();
  const { response } = await dialog.showMessageBox(win, {
    type: "question",
    buttons: [T("Push"), T("Cancel")],
    cancelId: 1,
    message: T("Push the branch “{branch}” to the server (git push)?", { branch }),
    detail: T("The commits from this Mac will go to the remote repository."),
  });
  if (response !== 0) return false;
  logs.set(scoped("git:push"), []);
  // The first push of a branch also tells Git where the branch lives on the server.
  const tracked = (await git(["rev-parse", "--abbrev-ref", "@{upstream}"])).ok;
  run("git:push", tracked || !/^[\w./-]+$/.test(branch) ? "git push" : `git push -u origin ${branch}`, root());
  return "git:push";
});
ipcMain.handle("git:pull", () => {
  if (procs.has(scoped("git:pull"))) return false;
  logs.set(scoped("git:pull"), []);
  run("git:pull", "git pull --ff-only", root());
  return "git:pull";
});

// ---- Marketing and sales: logs (CSV), funnel, publication calendar ----------------------------------------------
// <dane>/marketing.json: dzienniki (CSV files with a date in the first column), lejek (counts of rows or of lines),
// kalendarz (folders whose subfolders start with a date, e.g. 2026-12-13-new-post), dokumenty (plans to open).

function parseCsv(text) {
  const first = text.slice(0, text.indexOf("\n") >>> 0);
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return { head: rows[0] ?? [], rows: rows.slice(1) };
}
const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const readText = (rel) => {
  try {
    return fs.readFileSync(inside(rel), "utf8");
  } catch {
    return null;
  }
};

/** Dated folders of the marketing "calendar" entries: posts and other material, newest first. */
function postFolders(list) {
  const out = [];
  for (const k of list ?? []) {
    let dirs = [];
    try {
      dirs = fs.readdirSync(inside(k.folder), { withFileTypes: true }).filter((d) => d.isDirectory());
    } catch {}
    for (const d of dirs) {
      const m = d.name.match(/^(\d{4}-\d{2}-\d{2})[-_ ]?(.*)$/);
      if (!m) continue;
      let n = 0;
      try {
        n = fs.readdirSync(path.join(inside(k.folder), d.name)).filter((f) => !f.startsWith(".")).length;
      } catch {}
      out.push({ zrodlo: k.nazwa, data: m[1], nazwa: m[2].replace(/[-_]/g, " ") || d.name, folder: path.join(k.folder, d.name), pliki: n });
    }
  }
  return out.sort((a, b) => (a.data < b.data ? 1 : -1));
}

// Social accounts of the project (marketing.json "accounts"): public profiles only, never a login.
const PLATFORMS = ["instagram", "youtube", "tiktok", "linkedin", "github", "x"];
const cleanHandle = (h) => String(h ?? "").trim().replace(/^@/, "").slice(0, 200);
const accountsOf = (cfg) =>
  (Array.isArray(cfg.konta) ? cfg.konta : [])
    .filter((a) => a && PLATFORMS.includes(a.platform) && cleanHandle(a.handle))
    .map((a) => ({ id: String(a.id || a.platform), platform: a.platform, handle: cleanHandle(a.handle), history: (Array.isArray(a.history) ? a.history : []).filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h?.date) && Number.isFinite(Number(h.followers))).map((h) => ({ date: h.date, followers: Number(h.followers) })).slice(-120) }));
ipcMain.handle("marketing:accounts", (_e, list) => {
  const file = dataPath("marketing.json");
  const cfg = fs.existsSync(file) ? rekey(readFile(file, {}), KEYS) : { _opis: "Marketing and sales: social accounts, funnel, posts calendar, logs and documents. The format is described in the README.md of this folder." };
  cfg.konta = accountsOf({ konta: list });
  writeData("marketing.json", cfg);
  return cfg.konta;
});
/** Public numbers of a GitHub account (followers, public repositories, stars). Only when the person presses the button; no token is used. */
ipcMain.handle("marketing:github", async (_e, handle) => {
  const name = cleanHandle(handle).replace(/^https:\/\/github\.com\//, "").replace(/\/.*$/, "");
  if (!/^[A-Za-z0-9-]{1,39}$/.test(name)) return { ok: false, error: T("This is not a GitHub user name.") };
  try {
    const headers = { "user-agent": "zxo-control-panel", accept: "application/vnd.github+json" };
    const user = await fetch(`https://api.github.com/users/${name}`, { headers });
    if (!user.ok) return { ok: false, error: T("GitHub answered with code {code}.", { code: user.status }) };
    const u = await user.json();
    const repos = await fetch(`https://api.github.com/users/${name}/repos?per_page=100&sort=updated`, { headers });
    const list = repos.ok ? await repos.json() : [];
    return { ok: true, followers: u.followers ?? 0, repos: u.public_repos ?? 0, stars: Array.isArray(list) ? list.reduce((n, r) => n + (r.stargazers_count || 0), 0) : 0 };
  } catch {
    return { ok: false, error: T("GitHub could not be reached.") };
  }
});

ipcMain.handle("marketing", () => {
  const file = dataPath("marketing.json");
  if (!fs.existsSync(file)) return { has: false, dzienniki: [], lejek: [], kalendarz: [], dokumenty: [], konta: [] };
  const cfg = { dzienniki: [], lejek: [], kalendarz: [], dokumenty: [], ...rekey(readFile(file, {}), KEYS) };
  const now = new Date();
  const days = Array.from({ length: 30 }, (_, i) => localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (29 - i))));
  const cache = new Map();
  const csv = (rel) => {
    if (!cache.has(rel)) { const t = readText(rel); cache.set(rel, t === null ? null : parseCsv(t)); }
    return cache.get(rel);
  };
  const dzienniki = cfg.dzienniki.map((d) => {
    const t = csv(d.plik);
    if (!t) return { ...d, brak: true, razem: 0, d7: 0, d30: 0, dni: days.map(() => 0), kolumny: [], ostatnie: [] };
    const perDay = Object.fromEntries(days.map((x) => [x, 0]));
    for (const r of t.rows) if (r[0] in perDay) perDay[r[0]]++;
    const dni = days.map((x) => perDay[x]);
    const hide = new Set(d.ukryj ?? []);
    const keep = t.head.map((h, i) => (hide.has(h) ? -1 : i)).filter((i) => i >= 0);
    return { ...d, razem: t.rows.length, d7: dni.slice(-7).reduce((a, b) => a + b, 0), d30: dni.reduce((a, b) => a + b, 0), dni, kolumny: keep.map((i) => t.head[i]), ostatnie: t.rows.slice(-12).reverse().map((r) => keep.map((i) => (r[i] ?? "").slice(0, 120))) };
  });
  const lejek = cfg.lejek.map((l) => {
    if (l.linie) return { nazwa: l.nazwa, liczba: (readText(l.plik) ?? "").split("\n").filter((x) => x.startsWith(l.linie)).length };
    const t = csv(l.plik);
    if (!t) return { nazwa: l.nazwa, liczba: 0 };
    const col = l.kolumna ? t.head.indexOf(l.kolumna) : -1;
    const any = [].concat(l.zawiera ?? []).map((x) => String(x).toLowerCase());
    return { nazwa: l.nazwa, liczba: col < 0 || !any.length ? t.rows.length : t.rows.filter((r) => any.some((x) => (r[col] ?? "").toLowerCase().includes(x))).length };
  });
  const kalendarz = postFolders(cfg.kalendarz);
  kalendarz.sort((a, b) => (a.data < b.data ? 1 : -1));
  return { has: true, konta: accountsOf(cfg), dzienniki, lejek, kalendarz, dzis: localDay(now), dokumenty: cfg.dokumenty.map((d) => ({ ...d, jest: fs.existsSync(path.resolve(root(), d.plik)) })) };
});

// ---- Extras: text search in chosen documents, disk space, menu bar icon, alert when a live site stops answering ----

/** ⌘K also looks inside the documents listed in <dane>/szukaj.json (dictionaries, notes). */
// ---- Calendar -----------------------------------------------------------------------------------------------------
// One list of dated things from everywhere the app already knows about, between two days (YYYY-MM-DD, inclusive):
// events (calendar.json), posts and log entries (marketing.json), Git commits and AI sessions of this project.
const EVENT_KINDS = ["meeting", "plan", "deadline", "other"];
const cleanEvent = (e) => ({
  id: /^[\w-]{1,60}$/.test(e?.id) ? e.id : `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  date: /^\d{4}-\d{2}-\d{2}$/.test(e?.date) ? e.date : localDay(new Date()),
  time: /^\d{2}:\d{2}$/.test(e?.time) ? e.time : "",
  title: String(e?.title ?? "").trim().slice(0, 160),
  kind: EVENT_KINDS.includes(e?.kind) ? e.kind : "other",
  details: String(e?.details ?? "").slice(0, 2000),
});
const eventsOf = () => (readJson("calendar.json", { events: [] }).events ?? []).map(cleanEvent).filter((e) => e.title);
/** One change to the project's events: { upsert: event } adds or replaces by id, { remove: id } deletes. */
ipcMain.handle("calendar:save", (_e, op) => {
  const before = readJson("calendar.json", {});
  let list = eventsOf();
  if (op?.remove) list = list.filter((e) => e.id !== op.remove);
  if (op?.upsert) {
    const e = cleanEvent(op.upsert);
    if (e.title) list = list.some((x) => x.id === e.id) ? list.map((x) => (x.id === e.id ? e : x)) : [...list, e];
  }
  list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  writeData("calendar.json", { _opis: before._opis ?? "Calendar of the project: meetings, plans and deadlines. kind: meeting, plan, deadline or other. The app also shows posts, log entries, commits and AI sessions without this file.", events: list });
  return list;
});
ipcMain.handle("calendar:get", async (_e, from, to) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return [];
  const within = (day) => day >= from && day <= to;
  const items = [];
  for (const e of eventsOf()) if (within(e.date)) items.push({ id: `ev:${e.id}`, layer: e.kind === "meeting" ? "meetings" : "plans", date: e.date, time: e.time, title: e.title, sub: e.details, event: e });
  const mk = rekey(readFile(dataPath("marketing.json"), {}), KEYS);
  for (const p of postFolders(mk.kalendarz)) if (within(p.data)) items.push({ id: `post:${p.folder}`, layer: "posts", date: p.data, title: p.nazwa, sub: p.zrodlo, path: p.folder });
  for (const d of mk.dzienniki ?? []) {
    const text = readText(d.plik);
    if (text === null) continue;
    const count = {};
    for (const r of parseCsv(text).rows) if (within(r[0])) count[r[0]] = (count[r[0]] ?? 0) + 1;
    for (const [day, n] of Object.entries(count)) items.push({ id: `log:${d.id}:${day}`, layer: "logs", date: day, title: d.nazwa, count: n, path: d.plik });
  }
  const log = await git(["log", `--since=${from} 00:00`, `--until=${to} 23:59`, "--format=%h|%ad|%s", "--date=format:%Y-%m-%d|%H:%M", "-400"]);
  if (log.ok) for (const line of log.out.split("\n").filter(Boolean)) {
    const [hash, day, time, ...rest] = line.split("|");
    if (within(day)) items.push({ id: `git:${hash}`, layer: "commits", date: day, time, title: rest.join("|"), sub: hash });
  }
  const since = new Date(`${from}T00:00:00`).getTime();
  for (const tool of ["claude", "codex", "gemini"]) for (const x of await sessionsOf(tool, since, 300)) {
    const day = dayOf(x.at);
    if (within(day)) items.push({ id: `ai:${tool}:${x.id}`, layer: "sessions", date: day, time: new Date(x.at).toTimeString().slice(0, 5), title: x.tytul, sub: AI_TOOLS[tool].nazwa, tool, session: x.id });
  }
  return items.sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
});

ipcMain.handle("search:text", (_e, query) => {
  const q = String(query).toLowerCase().trim();
  if (q.length < 3) return [];
  const hits = [];
  for (const rel of readJson("szukaj.json", { pliki: [] }).pliki ?? []) {
    const text = readText(rel);
    if (!text) continue;
    const lines = text.split("\n");
    for (let i = 0; i < lines.length && hits.length < 40; i++) {
      const at = lines[i].toLowerCase().indexOf(q);
      if (at < 0) continue;
      const from = Math.max(0, at - 60);
      hits.push({ plik: rel, linia: i + 1, tekst: (from ? "…" : "") + lines[i].slice(from, at + 160).trim() });
    }
  }
  return hits;
});

/** Size of every top folder of the project (du), biggest first. */
ipcMain.handle("disk", async () => {
  const out = await new Promise((resolve) => execFile("/bin/zsh", ["-c", "du -sk -- *(/N) .[^.]*(/N) 2>/dev/null"], { cwd: root(), maxBuffer: 4e6, timeout: 180000 }, (_err, o) => resolve(String(o || ""))));
  const rows = out.split("\n").filter(Boolean).map((l) => { const [kb, ...name] = l.split("\t"); return { nazwa: name.join("\t"), mb: Math.round(Number(kb) / 1024) }; }).filter((r) => r.mb > 0).sort((a, b) => b.mb - a.mb);
  return { razem: rows.reduce((a, r) => a + r.mb, 0), foldery: rows.slice(0, 12) };
});

// ---- Menu bar icon: a glass panel instead of a plain menu ---------------------------------------------------------
let tray = null;
let panel = null;
let panelFade = null;
const PANEL_W = 340;

const showMain = () => {
  if (win && !win.isDestroyed()) {
    win.show();
    win.focus();
  } else createWindow();
};

async function trayData() {
  const s = store();
  const serwery = [];
  for (const srv of servers()) serwery.push({ id: srv.id, nazwa: srv.nazwa, port: srv.port, url: srv.url, up: await portOpen(srv.port), ours: procs.has(scoped(srv.id)), mozna: !!srv.start && !srv.tylkoPodglad });
  // The number next to the icon: how many servers answer right now.
  const up = serwery.filter((x) => x.up).length;
  if (tray && !tray.isDestroyed()) tray.setTitle(up ? ` ${up}` : "");
  return { projekt: current().nazwa, logoUrl: logoUrl(current()), aktywny: s.aktywny, projekty: s.projekty.map((p) => ({ id: p.id, nazwa: p.nazwa })), serwery };
}

function hidePanel() {
  clearInterval(panelFade);
  if (panel && !panel.isDestroyed() && panel.isVisible()) panel.hide();
}

function placePanel(height) {
  if (!panel || panel.isDestroyed() || !tray) return;
  const b = tray.getBounds();
  const area = require("electron").screen.getDisplayMatching(b).workArea;
  const x = Math.round(Math.min(Math.max(b.x + b.width / 2 - PANEL_W / 2, area.x + 8), area.x + area.width - PANEL_W - 8));
  panel.setBounds({ x, y: Math.round(b.y + b.height + 6), width: PANEL_W, height: Math.round(height || panel.getBounds().height) });
}

function togglePanel() {
  if (panel && !panel.isDestroyed() && panel.isVisible()) return hidePanel();
  if (!panel || panel.isDestroyed()) {
    panel = new BrowserWindow({
      width: PANEL_W,
      height: 420,
      show: false,
      frame: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      hasShadow: true,
      transparent: true,
      // The native macOS glass: it blurs whatever is behind the panel.
      vibrancy: "popover",
      visualEffectState: "active",
      roundedCorners: true,
      webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    panel.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    panel.loadFile(path.join(__dirname, "../dist/tray.html"));
    panel.on("blur", hidePanel);
    panel.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  }
  placePanel();
  // Fade the window in while the content inside plays its own entrance.
  panel.setOpacity(0);
  panel.show();
  panel.focus();
  panel.webContents.send("tray:open", {});
  let step = 0;
  clearInterval(panelFade);
  panelFade = setInterval(() => {
    step += 1;
    if (!panel || panel.isDestroyed()) return clearInterval(panelFade);
    panel.setOpacity(Math.min(1, step / 8));
    if (step >= 8) clearInterval(panelFade);
  }, 16);
}

ipcMain.handle("tray:data", () => trayData());
ipcMain.handle("tray:switch", (_e, id) => {
  const s = store();
  if (!s.projekty.some((p) => p.id === id)) return false;
  s.aktywny = id;
  writeFile(PROJECTS, s);
  send("project", {});
  return true;
});
ipcMain.handle("tray:main", () => {
  hidePanel();
  showMain();
});
ipcMain.handle("tray:hide", () => hidePanel());
ipcMain.handle("tray:quit", () => app.quit());
ipcMain.handle("tray:resize", (_e, h) => placePanel(Math.min(Math.max(Number(h) || 0, 120), 640)));

function startTray() {
  if (process.env.CENTRUM_SHOT) return;
  // A template image: macOS colours it to match the menu bar (light, dark, tinted).
  const icon = nativeImage.createFromPath(path.join(__dirname, "trayTemplate.png"));
  icon.setTemplateImage(true);
  tray = new Tray(icon);
  tray.on("click", togglePanel);
  tray.on("right-click", togglePanel);
  trayData();
  setInterval(trayData, 20000);
}

/** Every 5 minutes: a live site of the current project that stopped answering gets one macOS notification. */
const siteDown = new Map();
async function watchSites() {
  for (const site of sitesFile().strony) {
    let ok = false;
    try {
      ok = (await fetch(site.url, { redirect: "follow", signal: AbortSignal.timeout(10000) })).ok;
    } catch {}
    const key = scoped(site.id);
    const was = siteDown.get(key) ?? 0;
    // Two failed checks in a row, so one lost packet does not raise an alarm.
    if (!ok && was === 1 && Notification.isSupported()) new Notification({ title: T("The site is not answering"), body: `${site.nazwa}: ${site.url}` }).show();
    if (ok && was >= 2 && Notification.isSupported()) new Notification({ title: T("The site is working again"), body: `${site.nazwa}: ${site.url}` }).show();
    siteDown.set(key, ok ? 0 : was + 1);
  }
}

// ---- Opening things ---------------------------------------------------------------------------------------------

ipcMain.handle("copy", (_e, text) => clipboard.writeText(String(text)));
ipcMain.handle("open:url", (_e, url) => (/^https?:\/\//.test(url) ? shell.openExternal(url) : null));
ipcMain.handle("open:path", (_e, rel) => shell.openPath(inside(rel)));
ipcMain.handle("open:finder", (_e, rel) => shell.showItemInFolder(inside(rel)));

function createWindow() {
  win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: process.env.CENTRUM_VIEW === "tray" ? 300 : 1020,
    minHeight: process.env.CENTRUM_VIEW === "tray" ? 200 : 620,
    title: APP_NAME,
    titleBarStyle: "hiddenInset",
    backgroundColor: "#eceef3",
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: !process.env.CENTRUM_SHOT },
  });
  // CENTRUM_VIEW=tray (only with CENTRUM_SHOT): the panel of the menu bar icon in the test window.
  const view = process.env.CENTRUM_SHOT && process.env.CENTRUM_VIEW === "tray" ? "tray" : "index";
  if (view === "tray") win.setBounds({ width: PANEL_W, height: 560 });
  win.loadFile(path.join(__dirname, `../dist/${view}.html`));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(() => {
  createWindow();
  // Check without clicking: CENTRUM_SHOT=/path.png [CENTRUM_TAB=Serwery] [CENTRUM_JS=…] saves a picture of the window and quits.
  if (process.env.CENTRUM_SHOT) {
    win.webContents.on("console-message", (_e, level, message) => level >= 2 && console.error("[window]", message));
    win.webContents.once("did-finish-load", async () => {
      const tab = process.env.CENTRUM_TAB;
      if (tab) await win.webContents.executeJavaScript(`[...document.querySelectorAll(".nav button")].find((b) => (b.dataset.tab + " " + b.title + " " + b.textContent).includes(${JSON.stringify(tab)}))?.click()`);
      if (process.env.CENTRUM_JS) setTimeout(() => win.webContents.executeJavaScript(process.env.CENTRUM_JS).catch((e) => console.error(e)), 800);
      // CENTRUM_TYPE types real text into the focused field 2 s before the picture.
      if (process.env.CENTRUM_TYPE) setTimeout(() => win.webContents.insertText(process.env.CENTRUM_TYPE), Number(process.env.CENTRUM_WAIT || 7000) - 2000);
      setTimeout(async () => {
        try {
          fs.writeFileSync(process.env.CENTRUM_SHOT, (await win.webContents.capturePage()).toPNG());
        } finally {
          app.quit();
        }
      }, Number(process.env.CENTRUM_WAIT || 7000));
    });
  }
  startTray();
  if (!process.env.CENTRUM_SHOT) setInterval(watchSites, 5 * 60 * 1000);
  app.on("activate", () => BrowserWindow.getAllWindows().length === 0 && createWindow());
});

// Servers started here stop with the app, so nothing keeps a port after quitting.
app.on("before-quit", () => {
  for (const key of procs.keys()) stopChild(key);
});
app.on("window-all-closed", () => app.quit());
