// Pure logic of ZXO Control Panel, kept apart from Electron so it can be tested with plain Node (npm test).
// electron/main.cjs uses all of it; nothing here touches the window, dialogs or the network.
const fs = require("node:fs");
const path = require("node:path");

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

const CODE_EXT = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css", ".scss", ".vue", ".svelte", ".py"];

const IMPORTS = /(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)|import\(\s*['"]([^'"]+)['"]\s*\)|@import\s+(?:url\()?['"]([^'"]+)['"]|^\s*from\s+(\.[\w.]*)\s+import/gm;

/** The lines of the project map between the mapped files and folders of `areas`, read from import lines under `base`. */
function mapGraphOf(base, areas) {
  const mapped = new Set();
  for (const area of areas ?? []) for (const topic of area.tematy ?? []) for (const f of topic.pliki ?? []) mapped.add(path.normalize(f));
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

const firstLine = (text) => String(text ?? "").replace(/\s+/g, " ").trim().slice(0, 110);

const dayOf = (stamp) => {
  const t = new Date(stamp);
  return Number.isNaN(t.getTime()) ? "" : `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
};

const webUrl = (remote) => {
  const ssh = remote.match(/^(?:ssh:\/\/)?git@([\w.-]+)[:/]([\w./~-]+?)(?:\.git)?$/);
  if (ssh) return `https://${ssh[1]}/${ssh[2]}`;
  const web = remote.match(/^https:\/\/(?:[^@/]+@)?([\w.-]+\/[\w./~-]+?)(?:\.git)?$/);
  return web ? `https://${web[1]}` : "";
};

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

const PLATFORMS = ["instagram", "youtube", "tiktok", "linkedin", "github", "x"];

const cleanHandle = (h) => String(h ?? "").trim().replace(/^@/, "").slice(0, 200);

const accountsOf = (cfg) =>
  (Array.isArray(cfg.konta) ? cfg.konta : [])
    .filter((a) => a && PLATFORMS.includes(a.platform) && cleanHandle(a.handle))
    .map((a) => ({ id: String(a.id || a.platform), platform: a.platform, handle: cleanHandle(a.handle), history: (Array.isArray(a.history) ? a.history : []).filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h?.date) && Number.isFinite(Number(h.followers))).map((h) => ({ date: h.date, followers: Number(h.followers) })).slice(-120) }));

const EVENT_KINDS = ["meeting", "plan", "deadline", "other"];

const cleanEvent = (e) => ({
  id: /^[\w-]{1,60}$/.test(e?.id) ? e.id : `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  date: /^\d{4}-\d{2}-\d{2}$/.test(e?.date) ? e.date : localDay(new Date()),
  time: /^\d{2}:\d{2}$/.test(e?.time) ? e.time : "",
  title: String(e?.title ?? "").trim().slice(0, 160),
  kind: EVENT_KINDS.includes(e?.kind) ? e.kind : "other",
  details: String(e?.details ?? "").slice(0, 2000),
});

/** One guide file as text → { file, tytul, grupa, opis, blocks, files }. `exists(rel)` tells which backticked paths are real files. */
function parseGuideText(raw, file, exists, other = "Other") {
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
  for (const b of blocks) if (b.text) for (const m of b.text.matchAll(/`([^`]+)`/g)) { if (/[\/.]/.test(m[1]) && exists(m[1])) files.add(m[1]); }
  return { file, tytul: meta.tytul || file, grupa: meta.grupa || other, opis: meta.opis || "", blocks, files: [...files] };
}

module.exports = { FILE_NAMES, KEYS, KEYS_BACK, rekey, CODE_EXT, IMPORTS, mapGraphOf, summariseChatGpt, firstLine, dayOf, webUrl, parseCsv, localDay, PLATFORMS, cleanHandle, accountsOf, EVENT_KINDS, cleanEvent, parseGuideText };
