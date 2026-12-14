// Tests of the pure logic in electron/lib.cjs. Run with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const lib = require("../electron/lib.cjs");

test("rekey turns English data keys into the internal shape and back", () => {
  const english = { _about: "x", servers: [{ id: "site", name: "Site", description: "d", files: ["a.ts"], previewOnly: true }] };
  const internal = lib.rekey(english, lib.KEYS);
  assert.deepEqual(internal, { _opis: "x", serwery: [{ id: "site", nazwa: "Site", opis: "d", pliki: ["a.ts"], tylkoPodglad: true }] });
  assert.deepEqual(lib.rekey(internal, lib.KEYS_BACK), english);
});

test("every first-format file name has an English name", () => {
  for (const [first, english] of Object.entries(lib.FILE_NAMES)) assert.match(english, /^[a-z]+\.json$/, first);
});

test("parseCsv reads quotes, commas inside quotes, semicolons and CRLF", () => {
  assert.deepEqual(lib.parseCsv('date,name\r\n2026-12-01,"Smith, Ann"\r\n2026-12-02,"Say ""hi"""\r\n'), { head: ["date", "name"], rows: [["2026-12-01", "Smith, Ann"], ["2026-12-02", 'Say "hi"']] });
  assert.deepEqual(lib.parseCsv("a;b\n1;2"), { head: ["a", "b"], rows: [["1", "2"]] });
});

test("webUrl turns remote addresses into browser addresses without credentials", () => {
  assert.equal(lib.webUrl("git@github.com:name/project.git"), "https://github.com/name/project");
  assert.equal(lib.webUrl("https://user@example.com/name/project.git"), "https://example.com/name/project");
  assert.equal(lib.webUrl("https://gitlab.com/group/sub/project"), "https://gitlab.com/group/sub/project");
  assert.equal(lib.webUrl("/local/path"), "");
});

test("cleanEvent keeps valid fields and repairs the rest", () => {
  const e = lib.cleanEvent({ id: "call", date: "2026-12-18", time: "14:00", title: "  Call  ", kind: "meeting", details: "x" });
  assert.deepEqual(e, { id: "call", date: "2026-12-18", time: "14:00", title: "Call", kind: "meeting", details: "x" });
  const bad = lib.cleanEvent({ id: "../x", date: "tomorrow", time: "2pm", title: "T", kind: "party" });
  assert.match(bad.id, /^e[\w]+$/);
  assert.match(bad.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(bad.time, "");
  assert.equal(bad.kind, "other");
});

test("accountsOf keeps only known platforms and clean numbers", () => {
  const list = lib.accountsOf({ konta: [
    { platform: "instagram", handle: "@bakery", history: [{ date: "2026-12-01", followers: "120" }, { date: "bad", followers: 3 }] },
    { platform: "myspace", handle: "x" },
    { platform: "github", handle: "  " },
  ] });
  assert.deepEqual(list, [{ id: "instagram", platform: "instagram", handle: "bakery", history: [{ date: "2026-12-01", followers: 120 }] }]);
});

test("summariseChatGpt counts messages, conversations and models from a data export", () => {
  const t = Date.UTC(2026, 11, 10, 12) / 1000;
  const conv = { id: "abc-1", title: "Menu", create_time: t, update_time: t + 60, mapping: {
    a: { message: { author: { role: "user" }, create_time: t } },
    b: { message: { author: { role: "assistant" }, create_time: t + 5, metadata: { model_slug: "gpt-5" } } },
    c: { message: { author: { role: "user" }, create_time: t + 30 } },
    d: { message: null },
  } };
  const s = lib.summariseChatGpt([conv, { id: "bad id!", title: "x", create_time: t, mapping: {} }]);
  assert.equal(s.conversations, 2);
  assert.equal(s.sent, 2);
  assert.deepEqual(s.models, { "gpt-5": 1 });
  assert.equal(Object.values(s.days).reduce((n, d) => n + d.sent, 0), 2);
  assert.deepEqual(s.recent.map((r) => r.id), ["abc-1"]);
});

test("parseGuideText reads the header, steps and runnable commands", () => {
  const raw = "---\ntitle: Deploy\ngroup: Site\ndescription: One line.\n---\n## 1. Check\n\nOpen `site/texts.mjs` first.\n\n```command cwd=apps/site\nnpm run check\n```\n\n```\ncopy only\n```\n";
  const g = lib.parseGuideText(raw, "20-deploy.md", (rel) => rel === "site/texts.mjs");
  assert.equal(g.tytul, "Deploy");
  assert.equal(g.grupa, "Site");
  assert.equal(g.opis, "One line.");
  assert.deepEqual(g.files, ["site/texts.mjs"]);
  const cmds = g.blocks.filter((b) => b.type === "cmd");
  assert.deepEqual(cmds.map((b) => [b.run, b.cwd, b.code]), [[true, "apps/site", "npm run check"], [false, ".", "copy only"]]);
});

test("mapGraphOf draws lines between mapped files that import each other", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "zxo-map-"));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(base, rel)), { recursive: true });
    fs.writeFileSync(path.join(base, rel), text);
  };
  write("site/page.mjs", 'import { prices } from "../shared/prices.mjs";\nimport "./style.css";\n');
  write("site/style.css", '@import "../shared/base.css";\n');
  write("shared/prices.mjs", "export const prices = [];\n");
  write("shared/base.css", "body{}\n");
  write("panel/orders.ts", 'import { prices } from "../shared/prices";\nimport x from "react";\n');
  const areas = [
    { tematy: [{ pliki: ["site/page.mjs", "site/style.css"] }] },
    { tematy: [{ pliki: ["shared/prices.mjs", "shared"] }] },
    { tematy: [{ pliki: ["panel"] }] },
  ];
  const { edges } = lib.mapGraphOf(base, areas);
  const pairs = edges.map((e) => `${e.from} -> ${e.to}`).sort();
  assert.deepEqual(pairs, ["panel -> shared/prices.mjs", "site/page.mjs -> shared/prices.mjs", "site/page.mjs -> site/style.css", "site/style.css -> shared"]);
  fs.rmSync(base, { recursive: true, force: true });
});
