import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Copy, FileText, Play } from "lucide-react";
import { api, type Area, type Block, type Config, type Guide, type MapGraphData } from "./api";
import { MapGraph } from "./MapGraph";
import { t } from "./i18n";
import { BrandTag, Files, Log } from "./App";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");

/** Project map: areas → topics → files. The filter matches topic names, descriptions and file paths. */
export function ProjectMap({ areas, focus, file }: { areas: Area[]; focus: string; file: string }) {
  const [q, setQ] = useState(focus);
  // The map is the default view; the list is for filtering by a word. A search hit (focus) opens the list.
  const [view, setView] = useState<"map" | "list">(focus ? "list" : "map");
  const [graph, setGraph] = useState<MapGraphData | null>(null);
  useEffect(() => {
    setQ(focus);
    if (focus) setView("list");
  }, [focus]);
  useEffect(() => {
    api.mapGraph().then(setGraph);
  }, [areas]);
  const needle = norm(q.trim());
  const shown = areas
    .map((a) => ({ ...a, tematy: a.tematy.filter((t) => !needle || norm(`${a.nazwa} ${t.nazwa} ${t.opis} ${t.pliki.join(" ")}`).includes(needle)) }))
    .filter((a) => a.tematy.length);
  const missing = areas.reduce((n, a) => n + a.tematy.reduce((m, t) => m + t.brak.length, 0), 0);
  return (
    <>
      <div className="seg map-switch">
        <button aria-pressed={view === "map"} onClick={() => setView("map")}>{t("Map")}</button>
        <button aria-pressed={view === "list"} onClick={() => setView("list")}>{t("List")}</button>
      </div>
      {view === "map" && <MapGraph areas={areas} graph={graph} />}
      {view === "list" && <input className="field" placeholder={t("Filter: topic, description or file name (e.g. colours, site.ts)")} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />}
      <p className="note" style={{ marginTop: 10 }}>
        {t("Clicking a file opens it in its default app. Alt + click shows it in Finder. The map comes from")} <button className="file mono" onClick={() => api.openPath(file)}>{file}</button>
        {missing > 0 && <span style={{ color: "var(--bad)" }}> · {t("Missing paths: {n} (marked in red)", { n: missing })}</span>}
      </p>
      {view === "list" && shown.map((a) => (
        <section key={a.nazwa}>
          <div className="area-head"><h2>{a.nazwa}</h2><BrandTag brand={a.marka} /></div>
          <div className="grid cols-2">
            {a.tematy.map((t) => (
              <div key={t.nazwa} className="card topic">
                <h4>{t.nazwa}</h4>
                <p>{t.opis}</p>
                <Files files={t.pliki} missing={t.brak} />
              </div>
            ))}
          </div>
        </section>
      ))}
      {(view === "list" || !areas.length) && !shown.length && <div className="empty">{areas.length ? t("Nothing matches “{query}”.", { query: q }) : t("The map of this project is empty. Add areas and topics in the file above.")}</div>}
    </>
  );
}

/** Text with `code`: a path that exists on disk becomes a button opening the file. */
function Inline({ text, files }: { text: string; files: string[] }) {
  const parts = text.split(/`([^`]+)`/);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return <span key={i}>{part}</span>;
        if (files.includes(part)) return <button key={i} className="file mono" title={t("Click: open. Alt + click: show in Finder.")} onClick={(e) => (e.altKey ? api.showInFinder(part) : api.openPath(part))}><FileText size={11} /> {part}</button>;
        return <code key={i}>{part}</code>;
      })}
    </>
  );
}

function Command({ guide, block }: { guide: string; block: Extract<Block, { type: "cmd" }> }) {
  const [job, setJob] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => api.onChanged((p) => p.id === job && setBusy(false)), [job]);
  const start = async () => {
    const key = await api.runGuide(guide, block.index);
    if (!key) return;
    setJob(key);
    setBusy(true);
  };
  const copy = () => {
    api.copy(block.run && block.cwd !== "." ? `cd ${block.cwd} && ${block.code}` : block.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="cmd-box">
      <pre>{block.code}</pre>
      <div className="cmd-bar">
        <span className="sub">{block.run ? t("Folder: {dir}", { dir: block.cwd === "." ? t("repo root") : block.cwd }) : t("To copy (fill in before use)")}</span>
        <button className="btn ghost" onClick={copy}>{copied ? <Check size={13} /> : <Copy size={13} />} {copied ? t("Copied") : t("Copy")}</button>
        {block.run && <button className="btn primary" disabled={busy} onClick={start}><Play size={13} /> {busy ? t("Running…") : t("Run")}</button>}
      </div>
      {job && <Log id={job} />}
    </div>
  );
}

function GuideBody({ guide }: { guide: Guide }) {
  const out: ReactNode[] = [];
  let items: ReactNode[] = [];
  const flush = () => {
    if (items.length) out.push(<ul key={`ul${out.length}`}>{items}</ul>);
    items = [];
  };
  guide.blocks.forEach((b, i) => {
    if (b.type === "li") return void items.push(<li key={i}><Inline text={b.text} files={guide.files} /></li>);
    flush();
    if (b.type === "cmd") out.push(<Command key={`${guide.file}:${i}`} guide={guide.file} block={b} />);
    else if (b.type === "h") out.push(<h3 key={i}>{b.text}</h3>);
    else out.push(<p key={i}><Inline text={b.text} files={guide.files} /></p>);
  });
  flush();
  return <>{out}</>;
}

export function Guides({ guides, focus, dir }: { guides: Guide[]; focus: string; dir: string }) {
  const [file, setFile] = useState(guides.find((g) => g.file === focus)?.file ?? guides[0]?.file ?? "");
  useEffect(() => {
    if (guides.some((g) => g.file === focus)) setFile(focus);
  }, [focus, guides]);
  const groups = useMemo(() => {
    const map = new Map<string, Guide[]>();
    for (const g of guides) map.set(g.grupa, [...(map.get(g.grupa) ?? []), g]);
    return [...map];
  }, [guides]);
  const guide = guides.find((g) => g.file === file);
  if (!guides.length) return <div className="empty">{t("No guides in the folder {dir}.", { dir })}</div>;
  return (
    <div className="split">
      <nav className="guide-list">
        {groups.map(([name, list]) => (
          <div key={name} style={{ display: "contents" }}>
            <h5>{name}</h5>
            {list.map((g) => <button key={g.file} aria-current={g.file === file} onClick={() => setFile(g.file)}>{g.tytul}</button>)}
          </div>
        ))}
      </nav>
      {guide && (
        <article className="guide" key={guide.file}>
          <h2>{guide.tytul}</h2>
          <p className="lead">{guide.opis}</p>
          <button className="file mono" onClick={() => api.openPath(`${dir}/${guide.file}`)}><FileText size={11} /> {t("Edit this guide: {file}", { file: guide.file })}</button>
          <GuideBody guide={guide} />
        </article>
      )}
    </div>
  );
}

export type Hit = { kind: "zakładka" | "serwer" | "strona" | "temat" | "instrukcja" | "plik" | "tekst"; title: string; sub: string; tab: string; key: string };
// The kinds are identifiers used in code; this is the word shown (and searched) for each of them.
const KIND_LABEL: Record<Hit["kind"], string> = { "zakładka": "tab", "serwer": "server", "strona": "site", "temat": "topic", "instrukcja": "guide", "plik": "file", "tekst": "text" };

/** ⌘K: one search over tabs, servers, sites, map topics, instructions and files. */
export function Search({ cfg, tabs, onPick, onClose }: { cfg: Config; tabs: { id: string; label: string }[]; onPick: (h: Hit) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const all = useMemo<Hit[]>(() => {
    const files = new Map<string, string>();
    for (const a of cfg.mapa) for (const t of a.tematy) for (const f of t.pliki) if (!files.has(f)) files.set(f, t.nazwa);
    return [
      ...tabs.map((t): Hit => ({ kind: "zakładka", title: t.label, sub: "", tab: t.id, key: "" })),
      ...cfg.serwery.map((s): Hit => ({ kind: "serwer", title: s.nazwa, sub: `port ${s.port}`, tab: "serwery", key: s.id })),
      ...cfg.strony.map((s): Hit => ({ kind: "strona", title: s.nazwa, sub: s.url.replace("https://", ""), tab: "strony", key: s.id })),
      ...cfg.instrukcje.map((g): Hit => ({ kind: "instrukcja", title: g.tytul, sub: g.opis, tab: "instrukcje", key: g.file })),
      ...cfg.mapa.flatMap((a) => a.tematy.map((t): Hit => ({ kind: "temat", title: t.nazwa, sub: `${a.nazwa} · ${t.opis}`, tab: "mapa", key: t.nazwa }))),
      ...[...files].map(([f, topic]): Hit => ({ kind: "plik", title: f, sub: topic, tab: "", key: f })),
    ];
  }, [cfg, tabs]);
  // From 3 letters on, the documents listed in szukaj.json (dictionaries, notes) are searched line by line too.
  const [texts, setTexts] = useState<Hit[]>([]);
  useEffect(() => {
    if (q.trim().length < 3) return setTexts([]);
    const t = setTimeout(() => api.searchText(q).then((found) => setTexts(found.map((f) => ({ kind: "tekst", title: f.tekst, sub: `${f.plik}:${f.linia}`, tab: "", key: f.plik })))), 180);
    return () => clearTimeout(t);
  }, [q]);
  const words = norm(q).split(/\s+/).filter(Boolean);
  const hits = (words.length ? all.filter((h) => words.every((w) => norm(`${h.title} ${h.sub} ${h.kind} ${t(KIND_LABEL[h.kind])}`).includes(w))) : all.filter((h) => h.kind !== "plik" && h.kind !== "temat")).slice(0, 40).concat(texts.slice(0, 25));
  useEffect(() => setAt(0), [q]);
  useEffect(() => list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" }), [at]);
  return (
    <div className="veil" onMouseDown={onClose}>
      <div className="palette" onMouseDown={(e) => e.stopPropagation()}>
        <input
          autoFocus
          placeholder={t("Search: server, site, topic, guide or file…")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
            else if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, hits.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
            else if (e.key === "Enter" && hits[at]) onPick(hits[at]);
          }}
        />
        <div className="hits" ref={list}>
          {hits.map((h, i) => (
            <button key={`${i}:${h.kind}:${h.key}`} className="hit" aria-selected={i === at} onMouseEnter={() => setAt(i)} onClick={() => onPick(h)}>
              <span className="kind">{t(KIND_LABEL[h.kind])}</span>
              <span className={`t ${h.kind === "plik" ? "mono" : ""}`}>{h.title} {h.sub && <span className="sub" style={{ color: "var(--muted)" }}>· {h.sub}</span>}</span>
            </button>
          ))}
          {!hits.length && <div className="empty" style={{ padding: 24 }}>{t("No results.")}</div>}
        </div>
      </div>
    </div>
  );
}
