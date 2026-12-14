// Checks of the files that ship with the app: translations, the demo project and the data format. Run with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const lib = require("../electron/lib.cjs");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const LANGS = ["pl", "es", "fr"];

/** Every first argument of t("…") / T("…") in the given files. */
function keys(files, fn) {
  const out = new Set();
  const re = new RegExp(`\\b${fn}\\("((?:[^"\\\\]|\\\\.)*)"`, "g");
  for (const f of files) for (const m of read(f).matchAll(re)) out.add(JSON.parse(`"${m[1]}"`));
  return out;
}

test("every window text has a translation in every language, and no key has two translations", () => {
  const sources = fs.readdirSync(path.join(root, "src")).filter((f) => f.endsWith(".tsx")).map((f) => `src/${f}`);
  const used = keys(sources, "t");
  for (const lang of LANGS) {
    const dict = {};
    for (const f of fs.readdirSync(path.join(root, "src/i18n", lang))) {
      for (const [k, v] of Object.entries(JSON.parse(read(`src/i18n/${lang}/${f}`)))) {
        if (k in dict) assert.equal(dict[k], v, `${lang}: "${k}" is translated differently in ${f}`);
        dict[k] = v;
      }
    }
    const missing = [...used].filter((k) => !(k in dict));
    assert.deepEqual(missing, [], `${lang}: missing translations`);
    for (const [k, v] of Object.entries(dict)) {
      const holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
      assert.equal(holes(v), holes(k), `${lang}: placeholders differ in "${k}"`);
    }
  }
});

test("every dialog text has a translation in every language", () => {
  const used = keys(["electron/main.cjs"], "T");
  for (const lang of LANGS) {
    const dict = JSON.parse(read(`electron/i18n/${lang}.json`));
    assert.deepEqual([...used].filter((k) => !(k in dict)), [], `${lang}: missing translations`);
  }
});

test("the demo project is valid: JSON parses and every mapped path exists", () => {
  const demo = path.join(root, "examples/demo-project");
  const data = path.join(demo, ".zxo/data");
  for (const f of fs.readdirSync(data)) {
    const value = JSON.parse(fs.readFileSync(path.join(data, f), "utf8"));
    assert.ok(typeof value._about === "string" && value._about.length > 10, `${f} has an _about`);
  }
  const map = lib.rekey(JSON.parse(fs.readFileSync(path.join(data, "map.json"), "utf8")), lib.KEYS);
  const missing = map.obszary.flatMap((a) => a.tematy.flatMap((t) => t.pliki)).filter((f) => !fs.existsSync(path.join(demo, f)));
  // The demo lists one missing file on purpose, to show how the app marks it.
  assert.deepEqual(missing, ["docs/this-file-is-missing.md"]);
  for (const f of ["servers.json", "sites.json", "checks.json"]) {
    const v = lib.rekey(JSON.parse(fs.readFileSync(path.join(data, f), "utf8")), lib.KEYS);
    for (const x of v.serwery ?? v.strony ?? v.sprawdzenia) if (x.cwd) assert.ok(fs.existsSync(path.join(demo, x.cwd)), `${f}: cwd ${x.cwd}`);
  }
});

test("the data format names every data file the app reads", () => {
  const format = read("electron/data-format.md");
  for (const name of new Set(Object.values(lib.FILE_NAMES))) assert.ok(format.includes(`### ${name}`), `data-format.md describes ${name}`);
  assert.ok(format.includes("{data}") && format.includes("{guides}"));
});
