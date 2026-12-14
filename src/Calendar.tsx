import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight, FileText, FolderOpen, Pencil, Play, Trash2 } from "lucide-react";
import { api, type CalEvent, type CalItem, type CalLayer, type Project } from "./api";
import { locale, t } from "./i18n";

// The calendar of one project: everything the app knows that has a date, on one month. Each source is a layer the
// person turns on or off (kept per project): meetings and plans (calendar.json), posts and log entries
// (marketing.json), Git commits and AI sessions. Meetings and plans are added and edited here.

const LAYERS: { id: CalLayer; label: string }[] = [
  { id: "meetings", label: "Meetings" },
  { id: "plans", label: "Plans and deadlines" },
  { id: "posts", label: "Posts" },
  { id: "logs", label: "Sales log entries" },
  { id: "commits", label: "Commits" },
  { id: "sessions", label: "AI sessions" },
];
const KINDS: { id: CalEvent["kind"]; label: string }[] = [
  { id: "meeting", label: "Meeting" },
  { id: "plan", label: "Planned task" },
  { id: "deadline", label: "Deadline" },
  { id: "other", label: "Other" },
];
const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const color = (layer: CalLayer) => ({ "--c": `var(--l-${layer})` }) as React.CSSProperties;

/** Six weeks starting on the Monday on or before the first day of the month. */
function weeks(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - ((first.getDay() + 6) % 7));
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

function EventForm({ initial, onSave, onCancel }: { initial: CalEvent; onSave: (e: CalEvent) => void; onCancel: () => void }) {
  const [e, setE] = useState(initial);
  return (
    <div className="veil" onMouseDown={onCancel}>
      <form className="palette form" onMouseDown={(x) => x.stopPropagation()} onSubmit={(x) => { x.preventDefault(); if (e.title.trim()) onSave(e); }}>
        <h3>{initial.title ? t("Edit the event") : t("New event")}</h3>
        <div className="cal-form">
          <label className="wide">{t("Title")}<input className="field" autoFocus value={e.title} onChange={(x) => setE({ ...e, title: x.target.value })} /></label>
          <label>{t("Date")}<input className="field" type="date" value={e.date} onChange={(x) => setE({ ...e, date: x.target.value })} /></label>
          <label>{t("Time (optional)")}<input className="field" type="time" value={e.time} onChange={(x) => setE({ ...e, time: x.target.value })} /></label>
          <label className="wide">{t("Kind")}
            <select className="field" value={e.kind} onChange={(x) => setE({ ...e, kind: x.target.value as CalEvent["kind"] })}>{KINDS.map((k) => <option key={k.id} value={k.id}>{t(k.label)}</option>)}</select>
          </label>
          <label className="wide">{t("Details (optional)")}<textarea className="field area" style={{ height: 100 }} value={e.details} onChange={(x) => setE({ ...e, details: x.target.value })} /></label>
        </div>
        <div className="form-foot"><button type="button" className="btn" onClick={onCancel}>{t("Cancel")}</button><button className="btn primary" disabled={!e.title.trim() || !e.date}>{t("Save")}</button></div>
      </form>
    </div>
  );
}

export function Calendar({ project }: { project: Project }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [items, setItems] = useState<CalItem[] | null>(null);
  const [picked, setPicked] = useState(day(new Date()));
  const [edit, setEdit] = useState<CalEvent | null>(null);
  const [sure, setSure] = useState("");
  const key = `kalendarz-warstwy:${project.id}`;
  const [on, setOn] = useState<Set<CalLayer>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      if (Array.isArray(saved)) return new Set(saved as CalLayer[]);
    } catch {}
    return new Set<CalLayer>(["meetings", "plans", "posts", "sessions"]);
  });
  const toggle = (layer: CalLayer) => {
    const next = new Set(on);
    next.has(layer) ? next.delete(layer) : next.add(layer);
    setOn(next);
    localStorage.setItem(key, JSON.stringify([...next]));
  };

  const cells = useMemo(() => weeks(month), [month]);
  const load = useCallback(() => {
    setItems(null);
    api.calendar(day(cells[0]), day(cells[41])).then(setItems);
  }, [cells]);
  useEffect(load, [load, project.id]);

  const visible = (items ?? []).filter((x) => on.has(x.layer));
  const byDay = useMemo(() => {
    const map = new Map<string, CalItem[]>();
    for (const x of visible) map.set(x.date, [...(map.get(x.date) ?? []), x]);
    return map;
  }, [visible]);
  const counts = useMemo(() => Object.fromEntries(LAYERS.map((l) => [l.id, (items ?? []).filter((x) => x.layer === l.id && x.date.slice(0, 7) === day(month).slice(0, 7)).length])), [items, month]);

  const upsert = async (e: CalEvent) => {
    setEdit(null);
    setPicked(e.date);
    if (e.date.slice(0, 7) !== day(month).slice(0, 7)) setMonth(new Date(Number(e.date.slice(0, 4)), Number(e.date.slice(5, 7)) - 1, 1));
    await api.saveEvents({ upsert: e });
    load();
  };
  const remove = async (id: string) => {
    if (sure !== id) return setSure(id);
    setSure("");
    await api.saveEvents({ remove: id });
    load();
  };
  const open = (x: CalItem) => {
    if (x.event) return setEdit(x.event);
    if (x.path) return api.openPath(x.path);
    if (x.tool && x.session && x.tool !== "gemini") return api.aiResume(x.tool, x.session);
  };
  const go = (step: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1));
  const title = month.toLocaleDateString(locale(), { month: "long", year: "numeric" });
  const dows = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale(), { weekday: "short" }));
  const todayKey = day(new Date());
  const list = (byDay.get(picked) ?? []);
  const pickedLabel = new Date(`${picked}T12:00:00`).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
  const blank = (): CalEvent => ({ id: `e${Date.now().toString(36)}`, date: picked, time: "", title: "", kind: "meeting", details: "" });

  return (
    <>
      <div className="cal-top">
        <button className="btn icon" aria-label={t("Previous month")} onClick={() => go(-1)}><ChevronLeft size={16} /></button>
        <h2>{title}</h2>
        <button className="btn icon" aria-label={t("Next month")} onClick={() => go(1)}><ChevronRight size={16} /></button>
        <button className="btn ghost" onClick={() => { setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setPicked(todayKey); }}>{t("Today")}</button>
        <span style={{ flex: 1 }} />
        {!items && <span className="note">{t("Loading…")}</span>}
        <button className="btn primary" onClick={() => setEdit(blank())}><CalendarPlus size={14} /> {t("Add an event")}</button>
      </div>
      <div className="cal-layers" role="group" aria-label={t("What the calendar shows")}>
        {LAYERS.map((l) => (
          <button key={l.id} className="cal-layer" style={color(l.id)} aria-pressed={on.has(l.id)} onClick={() => toggle(l.id)}>
            <i /> {t(l.label)} <span className="note">{counts[l.id] || ""}</span>
          </button>
        ))}
      </div>
      <div className="cal-wrap">
        <div className="cal-grid">
          {dows.map((d) => <div key={d} className="cal-dow">{d}</div>)}
          {cells.map((d, i) => {
            const k = day(d);
            const here = byDay.get(k) ?? [];
            return (
              <button key={k} className={`cal-cell ${d.getMonth() !== month.getMonth() ? "out" : ""} ${here.length ? "busy" : ""} ${k === todayKey ? "today" : ""} ${k === picked ? "on" : ""}`} style={{ animationDelay: `${Math.min(i, 30) * 8}ms` }} onClick={() => setPicked(k)} onDoubleClick={() => { setPicked(k); setEdit({ ...blank(), date: k }); }} aria-label={`${d.toLocaleDateString(locale(), { day: "numeric", month: "long" })}: ${here.length}`}>
                <span className="cal-num">{d.getDate()}</span>
                {here.slice(0, 3).map((x) => <span key={x.id} className="cal-pill" style={color(x.layer)}><i /><span>{x.count ? `${x.title} ${x.count}` : x.title}</span></span>)}
                {here.length > 3 && <span className="cal-more">{t("+{n} more", { n: here.length - 3 })}</span>}
              </button>
            );
          })}
        </div>
        <aside className="list cal-side">
          <div className="card-head"><h3>{pickedLabel}</h3><span className="grow" /><button className="btn ghost icon" aria-label={t("Add an event")} title={t("Add an event")} onClick={() => setEdit(blank())}><CalendarPlus size={14} /></button></div>
          {list.map((x) => (
            <div key={x.id} className="cal-item" style={color(x.layer)} role="button" tabIndex={0} onClick={() => open(x)} onKeyDown={(e) => e.key === "Enter" && open(x)}>
              <span className="time">{x.time || ""}</span>
              <i />
              <span className="meta">
                <b>{x.title || t("(no title)")}</b>
                <small>{x.layer === "logs" ? t("Entries: {n}", { n: x.count ?? 0 }) : x.event ? `${t(KINDS.find((k) => k.id === x.event!.kind)?.label ?? "Other")}${x.sub ? ` · ${x.sub}` : ""}` : x.sub}</small>
              </span>
              {x.event && <button className="btn ghost icon" aria-label={t("Edit")} onClick={(e) => { e.stopPropagation(); setEdit(x.event!); }}><Pencil size={13} /></button>}
              {x.event && <button className={`btn ghost icon ${sure === x.event.id ? "danger" : ""}`} aria-label={t("Delete")} title={sure === x.event.id ? t("Click again to delete") : t("Delete")} onClick={(e) => { e.stopPropagation(); remove(x.event!.id); }} onBlur={() => setSure("")}><Trash2 size={13} /></button>}
              {x.path && <FolderOpen size={14} color="var(--muted)" />}
              {x.session && x.tool !== "gemini" && <Play size={13} color="var(--muted)" />}
            </div>
          ))}
          {items && !list.length && <p className="note" style={{ padding: "12px 14px" }}>{t("Nothing on this day in the layers that are on.")}</p>}
          <p className="note" style={{ padding: "10px 14px", borderTop: "1px solid var(--line)" }}>{t("Click an item to open it: an event to edit, a post to open its folder, an AI session to continue it. Double-click a day to add an event.")}</p>
        </aside>
      </div>
      <p className="note" style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>{t("Meetings and plans are kept in {file}. Posts and log entries come from the Marketing tab, commits from Git, AI sessions from this Mac.", { file: project.pliki.calendar })} <button className="file mono" onClick={() => api.openPath(project.pliki.calendar)}><FileText size={11} /> {t("Open the file")}</button></p>
      {edit && <EventForm initial={edit} onSave={upsert} onCancel={() => setEdit(null)} />}
    </>
  );
}
