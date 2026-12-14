import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { api, type Area, type MapGraphData } from "./api";
import { t } from "./i18n";

// The project map drawn as a map. Two levels:
//   overview: every area is a tile; a line joins two areas that share files (solid) or where one uses the other (dashed);
//   one area: topics on the left, their files in the middle, related areas on the right, with the same two kinds of lines
//             plus arcs between files that import each other.
// "Shared" comes from the map file itself (one path listed under two topics). "Uses" comes from import lines read by
// the main process (map:graph). Everything is laid out by plain arithmetic, so the picture is the same every time.

const W = 1000;
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
/** The last two parts of a path: enough to recognise a file without the whole folder chain. */
const short = (file: string, max: number) => {
  const parts = file.split("/");
  const tail = parts.slice(-2).join("/");
  return clip(parts.length > 2 ? `…/${tail}` : tail, max);
};

type Model = {
  /** file → indexes of the areas that list it */
  areasOf: Map<string, Set<number>>;
  /** "i|j" (i < j) → how the two areas are tied */
  pairs: Map<string, { shared: number; uses: number }>;
};

function build(areas: Area[], graph: MapGraphData | null): Model {
  const areasOf = new Map<string, Set<number>>();
  areas.forEach((a, i) => a.tematy.forEach((topic) => topic.pliki.forEach((f) => areasOf.set(f, (areasOf.get(f) ?? new Set()).add(i)))));
  const pairs = new Map<string, { shared: number; uses: number }>();
  const tie = (i: number, j: number, kind: "shared" | "uses") => {
    if (i === j) return;
    const key = i < j ? `${i}|${j}` : `${j}|${i}`;
    const p = pairs.get(key) ?? { shared: 0, uses: 0 };
    p[kind] += 1;
    pairs.set(key, p);
  };
  for (const set of areasOf.values()) {
    const list = [...set];
    for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) tie(list[x], list[y], "shared");
  }
  for (const e of graph?.edges ?? []) for (const i of areasOf.get(e.from) ?? []) for (const j of areasOf.get(e.to) ?? []) if (!areasOf.get(e.from)?.has(j) && !areasOf.get(e.to)?.has(i)) tie(i, j, "uses");
  return { areasOf, pairs };
}

function Legend() {
  return (
    <div className="map-legend">
      <span><i className="line solid" /> {t("share a file")}</span>
      <span><i className="line dashed" /> {t("one uses the other")}</span>
      <span><i className="swatch shared" /> {t("file used in more than one place")}</span>
    </div>
  );
}

/** Level 1: the areas of the project on an oval, tied by what they share and use. */
function Overview({ areas, model, onPick }: { areas: Area[]; model: Model; onPick: (i: number) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = areas.length;
  const bw = 196;
  const bh = 66;
  const H = n <= 2 ? 260 : Math.max(420, Math.min(680, 300 + n * 34));
  const at = (i: number) => {
    if (n === 1) return { x: W / 2, y: H / 2 };
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return { x: W / 2 + Math.cos(angle) * (W / 2 - bw / 2 - 16), y: H / 2 + Math.sin(angle) * (H / 2 - bh / 2 - 14) };
  };
  const links = [...model.pairs].map(([key, p]) => {
    const [i, j] = key.split("|").map(Number);
    return { i, j, ...p };
  });
  const tied = (i: number) => hover === null || hover === i || links.some((l) => (l.i === hover && l.j === i) || (l.j === hover && l.i === i));
  return (
    <svg className="map-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Project map")}>
      {links.map((l) => {
        const a = at(l.i);
        const b = at(l.j);
        // Lines bend towards the middle, so they do not run under the tiles on the rim.
        const cx = (a.x + b.x) / 2 + (W / 2 - (a.x + b.x) / 2) * 0.45;
        const cy = (a.y + b.y) / 2 + (H / 2 - (a.y + b.y) / 2) * 0.45;
        const on = hover === null || hover === l.i || hover === l.j;
        return (
          <path key={`${l.i}|${l.j}`} className={`map-link ${l.shared ? "shared" : "uses"} ${on ? "" : "dim"} ${hover !== null && on ? "hot" : ""}`} d={`M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`} strokeWidth={1.4 + Math.min(6, l.shared * 2 + l.uses) * 0.55}>
            <title>{`${areas[l.i].nazwa} ↔ ${areas[l.j].nazwa}: ${t("{n} shared", { n: l.shared })}, ${t("{n} uses", { n: l.uses })}`}</title>
          </path>
        );
      })}
      {areas.map((a, i) => {
        const p = at(i);
        const files = new Set(a.tematy.flatMap((x) => x.pliki)).size;
        return (
          <g key={a.nazwa} className={`map-node area ${tied(i) ? "" : "dim"}`} transform={`translate(${p.x - bw / 2},${p.y - bh / 2})`} tabIndex={0} role="button" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={() => onPick(i)} onKeyDown={(e) => e.key === "Enter" && onPick(i)}>
            <rect width={bw} height={bh} rx={18} />
            <text x={16} y={28} className="map-title">{clip(a.nazwa, 24)}</text>
            <text x={16} y={48} className="map-sub">{t("{topics} topics · {files} files", { topics: a.tematy.length, files })}</text>
            <title>{a.nazwa}</title>
          </g>
        );
      })}
    </svg>
  );
}

/** Level 2: one area. Topics, the files behind them, and the other areas those files tie it to. */
function AreaMap({ areas, index, graph, model, onPick }: { areas: Area[]; index: number; graph: MapGraphData | null; model: Model; onPick: (i: number) => void }) {
  const area = areas[index];
  const [hover, setHover] = useState("");
  const [topic, setTopic] = useState(0);

  const view = useMemo(() => {
    const files: string[] = [];
    area.tematy.forEach((x) => x.pliki.forEach((f) => !files.includes(f) && files.push(f)));
    const mine = new Set(files);
    const missing = new Set(area.tematy.flatMap((x) => x.brak ?? []));
    const count = new Map<string, number>();
    area.tematy.forEach((x) => x.pliki.forEach((f) => count.set(f, (count.get(f) ?? 0) + 1)));
    // Other areas: tied to a file here because they list it too, or because code on one side imports the other.
    const outside = new Map<string, "shared" | "uses">();
    for (const f of files) for (const j of model.areasOf.get(f) ?? []) if (j !== index) outside.set(`${f}\n${j}`, "shared");
    const inner: { from: string; to: string }[] = [];
    for (const e of graph?.edges ?? []) {
      if (mine.has(e.from) && mine.has(e.to)) inner.push(e);
      else if (mine.has(e.from)) for (const j of model.areasOf.get(e.to) ?? []) j !== index && !outside.has(`${e.from}\n${j}`) && outside.set(`${e.from}\n${j}`, "uses");
      else if (mine.has(e.to)) for (const j of model.areasOf.get(e.from) ?? []) j !== index && !outside.has(`${e.to}\n${j}`) && outside.set(`${e.to}\n${j}`, "uses");
    }
    const others = [...new Set([...outside.keys()].map((k) => Number(k.split("\n")[1])))].sort((a, b) => a - b);
    return { files, missing, count, outside, inner, others };
  }, [area, graph, index, model]);

  const tH = 46;
  const fH = 30;
  const oH = 40;
  const rows = Math.max(area.tematy.length * (tH + 10), view.files.length * (fH + 8), view.others.length * (oH + 10));
  const H = rows + 30;
  const spread = (count: number, size: number, i: number) => 14 + (rows - count * size) / 2 + i * size;
  const fy = (i: number) => spread(view.files.length, fH + 8, i);
  // A topic sits level with the middle of its own files, then moves down if it would cover the topic above.
  const topicY = useMemo(() => {
    const index = new Map(view.files.map((f, i) => [f, i]));
    let floor = 14;
    return area.tematy.map((x, i) => {
      const ys = x.pliki.map((f) => fy(index.get(f)!) + fH / 2);
      const want = ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length - tH / 2 : spread(area.tematy.length, tH + 10, i);
      const y = Math.max(floor, Math.min(want, rows + 14 - (area.tematy.length - i) * (tH + 10) + 10));
      floor = y + tH + 10;
      return y;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, view.files, rows]);
  const ty = (i: number) => topicY[i];
  const oy = (i: number) => spread(view.others.length, oH + 10, i);
  const X = { topic: 12, topicW: 268, file: 372, fileW: 336, other: 806, otherW: 182 };
  const fileIndex = new Map(view.files.map((f, i) => [f, i]));

  // What lights up with the thing under the pointer.
  const hot = (...ids: string[]) => !hover || ids.includes(hover);
  const near = (id: string) => {
    if (!hover || hover === id) return true;
    if (hover.startsWith("t:")) return id.startsWith("f:") && area.tematy[Number(hover.slice(2))].pliki.includes(id.slice(2));
    if (hover.startsWith("f:")) {
      const f = hover.slice(2);
      if (id.startsWith("t:")) return area.tematy[Number(id.slice(2))].pliki.includes(f);
      if (id.startsWith("o:")) return view.outside.has(`${f}\n${id.slice(2)}`);
      return view.inner.some((e) => (e.from === f && `f:${e.to}` === id) || (e.to === f && `f:${e.from}` === id));
    }
    if (hover.startsWith("o:")) return id.startsWith("f:") && view.outside.has(`${id.slice(2)}\n${hover.slice(2)}`);
    return false;
  };
  const picked = area.tematy[topic];

  return (
    <>
      <svg className="map-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={area.nazwa}>
        <defs><marker id="map-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" className="map-arrow" /></marker></defs>
        {area.tematy.map((x, i) => x.pliki.map((f) => {
          const j = fileIndex.get(f)!;
          const y1 = ty(i) + tH / 2;
          const y2 = fy(j) + fH / 2;
          const x1 = X.topic + X.topicW;
          return <path key={`${i}:${f}`} className={`map-link ${(view.count.get(f) ?? 0) > 1 ? "shared" : "plain"} ${hot(`t:${i}`, `f:${f}`) ? "" : "dim"} ${hover && hot(`t:${i}`, `f:${f}`) ? "hot" : ""}`} d={`M${x1},${y1} C${x1 + 50},${y1} ${X.file - 50},${y2} ${X.file},${y2}`} />;
        }))}
        {view.inner.map((e) => {
          const y1 = fy(fileIndex.get(e.from)!) + fH / 2;
          const y2 = fy(fileIndex.get(e.to)!) + fH / 2;
          const x = X.file + X.fileW;
          const out = Math.min(74, 22 + Math.abs(y2 - y1) * 0.16);
          return <path key={`${e.from}>${e.to}`} className={`map-link uses ${hot(`f:${e.from}`, `f:${e.to}`) ? "" : "dim"} ${hover && hot(`f:${e.from}`, `f:${e.to}`) ? "hot" : ""}`} markerEnd="url(#map-arrow)" d={`M${x},${y1} C${x + out},${y1} ${x + out},${y2} ${x + 3},${y2}`}><title>{`${e.from} → ${e.to}`}</title></path>;
        })}
        {[...view.outside].map(([key, kind]) => {
          const [f, j] = key.split("\n");
          const y1 = fy(fileIndex.get(f)!) + fH / 2;
          const y2 = oy(view.others.indexOf(Number(j))) + oH / 2;
          const x1 = X.file + X.fileW;
          return <path key={key} className={`map-link ${kind} ${hot(`f:${f}`, `o:${j}`) ? "" : "dim"} ${hover && hot(`f:${f}`, `o:${j}`) ? "hot" : ""}`} d={`M${x1},${y1} C${x1 + 60},${y1} ${X.other - 60},${y2} ${X.other},${y2}`} />;
        })}

        {area.tematy.map((x, i) => (
          <g key={x.nazwa} className={`map-node topic ${near(`t:${i}`) ? "" : "dim"} ${topic === i ? "on" : ""}`} transform={`translate(${X.topic},${ty(i)})`} tabIndex={0} role="button" onMouseEnter={() => setHover(`t:${i}`)} onMouseLeave={() => setHover("")} onFocus={() => setHover(`t:${i}`)} onBlur={() => setHover("")} onClick={() => setTopic(i)} onKeyDown={(e) => e.key === "Enter" && setTopic(i)}>
            <rect width={X.topicW} height={tH} rx={14} />
            <text x={14} y={20} className="map-title">{clip(x.nazwa, 34)}</text>
            <text x={14} y={36} className="map-sub">{t("{n} files", { n: x.pliki.length })}</text>
            <title>{`${x.nazwa}\n${x.opis}`}</title>
          </g>
        ))}
        {view.files.map((f, i) => {
          const shared = (view.count.get(f) ?? 0) > 1 || (model.areasOf.get(f)?.size ?? 0) > 1;
          return (
            <g key={f} className={`map-node file ${near(`f:${f}`) ? "" : "dim"} ${shared ? "shared" : ""} ${view.missing.has(f) ? "missing" : ""}`} transform={`translate(${X.file},${fy(i)})`} tabIndex={0} role="button" onMouseEnter={() => setHover(`f:${f}`)} onMouseLeave={() => setHover("")} onFocus={() => setHover(`f:${f}`)} onBlur={() => setHover("")} onClick={(e) => (e.altKey ? api.showInFinder(f) : api.openPath(f))} onKeyDown={(e) => e.key === "Enter" && api.openPath(f)}>
              <rect width={X.fileW} height={fH} rx={10} />
              <circle cx={15} cy={fH / 2} r={4} />
              <text x={28} y={fH / 2 + 4} className="map-file">{short(f, 44)}</text>
              <title>{`${f}\n${view.missing.has(f) ? t("This path does not exist on disk.") : t("Click: open. Alt + click: show in Finder.")}`}</title>
            </g>
          );
        })}
        {view.others.map((j, i) => (
          <g key={j} className={`map-node area ${near(`o:${j}`) ? "" : "dim"}`} transform={`translate(${X.other},${oy(i)})`} tabIndex={0} role="button" onMouseEnter={() => setHover(`o:${j}`)} onMouseLeave={() => setHover("")} onFocus={() => setHover(`o:${j}`)} onBlur={() => setHover("")} onClick={() => onPick(j)} onKeyDown={(e) => e.key === "Enter" && onPick(j)}>
            <rect width={X.otherW} height={oH} rx={14} />
            <text x={14} y={oH / 2 + 4} className="map-title">{clip(areas[j].nazwa, 22)}</text>
            <title>{t("Go to the area “{name}”", { name: areas[j].nazwa })}</title>
          </g>
        ))}
      </svg>
      <div className="map-cols"><span>{t("Topics")}</span><span>{t("Files and folders")}</span><span>{view.others.length ? t("Tied to other areas") : ""}</span></div>
      {picked && (
        <div className="card topic map-info" key={picked.nazwa}>
          <h4>{picked.nazwa}</h4>
          <p>{picked.opis}</p>
          <div className="files">
            {picked.pliki.map((f) => <button key={f} className={`file mono ${(picked.brak ?? []).includes(f) ? "missing" : ""}`} onClick={(e) => (e.altKey ? api.showInFinder(f) : api.openPath(f))}>{f}</button>)}
          </div>
        </div>
      )}
    </>
  );
}

export function MapGraph({ areas, graph }: { areas: Area[]; graph: MapGraphData | null }) {
  const [index, setIndex] = useState<number | null>(areas.length === 1 ? 0 : null);
  const model = useMemo(() => build(areas, graph), [areas, graph]);
  if (!areas.length) return null;
  const inside = index !== null && areas[index];
  return (
    <div className="map">
      <div className="map-bar">
        {inside
          ? <><button className="btn" onClick={() => setIndex(null)} disabled={areas.length === 1}><ArrowLeft size={14} /> {t("All areas")}</button><h2>{areas[index].nazwa}</h2></>
          : <p className="note">{t("Every tile is an area of the project. Click one to see its topics and files.")}</p>}
        <span className="grow" />
        <Legend />
      </div>
      <div className="card map-canvas" key={index ?? "all"}>
        {inside ? <AreaMap areas={areas} index={index} graph={graph} model={model} onPick={setIndex} /> : <Overview areas={areas} model={model} onPick={setIndex} />}
      </div>
      {!graph && <p className="note">{t("Reading which files use which…")}</p>}
    </div>
  );
}
