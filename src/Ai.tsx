import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, ExternalLink, FileText, FolderOpen, MessagesSquare, Pencil, Play, Plus, RefreshCw, Trash2 } from "lucide-react";
import { locale, t } from "./i18n";
import { api, type AiSession, type AiTool, type AiTools, type ChatGptUsage, type ClaudeInfo, type Settings, type Links as LinksData, type Project, type Scope, type Shortcut, type ShortcutKind, type Usage, type UsageRow } from "./api";

const fmt = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)} B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} M` : n >= 1e3 ? `${Math.round(n / 1e3)} k` : String(n));
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const TOOL_NAME: Record<ShortcutKind, string> = { claude: "Claude Code", codex: "Codex", gemini: "Gemini CLI", chatgpt: "ChatGPT" };

/** Ready prompts of one kind (Claude or ChatGPT), for the project and general, with adding, editing and removing. */
function Shortcuts({ kind, project }: { kind: ShortcutKind; project: Project }) {
  const [lists, setLists] = useState<Record<Scope, Shortcut[]>>({ projekt: [], ogolne: [] });
  const [edit, setEdit] = useState<{ scope: Scope; item: Shortcut; fresh: boolean } | null>(null);
  const [flash, setFlash] = useState("");
  const [sure, setSure] = useState("");
  const load = useCallback(() => api.shortcuts(kind).then(setLists), [kind]);
  useEffect(() => {
    load();
  }, [load, project.id]);

  const note = (id: string, text: string) => {
    setFlash(`${id}:${text}`);
    setTimeout(() => setFlash(""), 1800);
  };
  const copy = async (s: Shortcut) => {
    await api.copy(s.tekst);
    note(s.id, t("Copied"));
  };
  const run = async (s: Shortcut) => {
    if (kind !== "chatgpt") {
      const res = await api.aiRun(kind, s.tekst);
      note(s.id, res.ok ? t("Opening {tool} in Terminal", { tool: TOOL_NAME[kind] }) : t("Error: {error}", { error: res.error ?? "" }));
    } else {
      await api.copy(s.tekst);
      await api.openUrl("https://chatgpt.com/");
      note(s.id, t("Copied. Paste it into ChatGPT (⌘V)"));
    }
  };
  const save = async () => {
    if (!edit || !edit.item.nazwa.trim() || !edit.item.tekst.trim()) return;
    const list = lists[edit.scope];
    await api.saveShortcuts(kind, edit.scope, edit.fresh ? [...list, edit.item] : list.map((x) => (x.id === edit.item.id ? edit.item : x)));
    setEdit(null);
    load();
  };
  const remove = async (scope: Scope, id: string) => {
    if (sure !== id) return setSure(id);
    await api.saveShortcuts(kind, scope, lists[scope].filter((x) => x.id !== id));
    setSure("");
    load();
  };

  const section = (scope: Scope, title: string) => (
    <>
      <div className="section">
        <h2>{title}</h2>
        <button className="btn ghost" onClick={() => setEdit({ scope, fresh: true, item: { id: `s${Date.now().toString(36)}`, nazwa: "", opis: "", tekst: "" } })}><Plus size={13} /> {t("Add a shortcut")}</button>
      </div>
      <div className="grid cols-2">
        {lists[scope].map((s) => (
          <div key={s.id} className="card shortcut">
            <div className="sc-head">
              <div className="meta"><h4>{s.nazwa}</h4><p>{s.opis}</p></div>
              <button className="btn ghost icon" aria-label={t("Edit")} onClick={() => setEdit({ scope, fresh: false, item: { ...s } })}><Pencil size={13} /></button>
              <button className={`btn ghost icon ${sure === s.id ? "danger" : ""}`} aria-label={t("Delete")} title={sure === s.id ? t("Click again to delete") : t("Delete")} onClick={() => remove(scope, s.id)} onBlur={() => setSure("")}><Trash2 size={13} /></button>
            </div>
            <div className="sc-text">{s.tekst}</div>
            <div className="sc-actions">
              <span className="note">{flash.startsWith(`${s.id}:`) ? flash.slice(s.id.length + 1) : ""}</span>
              <button className="btn" onClick={() => copy(s)}>{flash === `${s.id}:${t("Copied")}` ? <Check size={13} /> : <Copy size={13} />} {t("Copy")}</button>
              <button className="btn primary" onClick={() => run(s)}>{kind !== "chatgpt" ? <Play size={13} /> : <ExternalLink size={13} />} {kind !== "chatgpt" ? t("Run in {tool}", { tool: TOOL_NAME[kind] }) : t("Copy and open ChatGPT")}</button>
            </div>
          </div>
        ))}
        {!lists[scope].length && <div className="card note">{t("No shortcuts yet. Click “Add a shortcut”.")}</div>}
      </div>
    </>
  );

  return (
    <>
      {section("projekt", t("Project shortcuts: {name}", { name: project.nazwa }))}
      {section("ogolne", t("General shortcuts (all projects)"))}
      {edit && (
        <div className="veil" onMouseDown={() => setEdit(null)}>
          <form className="palette form" onMouseDown={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); save(); }}>
            <h3>{edit.fresh ? t("New shortcut") : t("Edit shortcut")} · {edit.scope === "projekt" ? project.nazwa : t("general")}</h3>
            <label>{t("Name")}<input className="field" autoFocus value={edit.item.nazwa} onChange={(e) => setEdit({ ...edit, item: { ...edit.item, nazwa: e.target.value } })} /></label>
            <label>{t("Short description")}<input className="field" value={edit.item.opis} onChange={(e) => setEdit({ ...edit, item: { ...edit.item, opis: e.target.value } })} /></label>
            <label>{t("Prompt (what {tool} receives)", { tool: TOOL_NAME[kind] })}<textarea className="field area" value={edit.item.tekst} onChange={(e) => setEdit({ ...edit, item: { ...edit.item, tekst: e.target.value } })} /></label>
            <div className="form-foot"><button type="button" className="btn" onClick={() => setEdit(null)}>{t("Cancel")}</button><button className="btn primary" disabled={!edit.item.nazwa.trim() || !edit.item.tekst.trim()}>{t("Save")}</button></div>
          </form>
        </div>
      )}
    </>
  );
}

const total = (rows: UsageRow[]) => rows.reduce((a, r) => ({ we: a.we + r.we, wy: a.wy + r.wy, zapis: a.zapis + r.zapis, odczyt: a.odczyt + r.odczyt, n: a.n + r.n }), { we: 0, wy: 0, zapis: 0, odczyt: 0, n: 0 });
const sumTokens = (rows: UsageRow[]) => rows.reduce((a, r) => a + r.we + r.wy + r.zapis + r.odczyt, 0);

/** Usage of the last 30 days, counted from Claude Code's own logs on this Mac. Not the official limit counter. */
function Meter({ info, tool, tools }: { info: ClaudeInfo | null; tool: AiTool; tools: AiTools | null }) {
  const [data, setData] = useState<Usage | null>(null);
  const [progress, setProgress] = useState("");
  const load = useCallback(() => {
    setProgress(t("Reading session files…"));
    api.usage().then((u) => {
      setData(u);
      setProgress("");
    });
  }, []);
  useEffect(() => {
    load();
    return api.onUsageProgress((p) => setProgress(t("Reading session files: {done} of {all}", { done: p.done, all: p.all })));
  }, [load]);

  const view = useMemo(() => {
    if (!data) return null;
    const now = new Date();
    const days = Array.from({ length: 30 }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (29 - i))));
    const inRange = (n: number) => new Set(days.slice(-n));
    const mine = data.rows.filter((r) => r.tool === tool);
    const pick = (n: number) => mine.filter((r) => inRange(n).has(r.day));
    const cost = (rows: UsageRow[]) => {
      let sum = 0;
      let known = false;
      for (const r of rows) {
        const p = data.prices[r.model];
        if (!p) continue;
        known = true;
        sum += (r.we * (p.we || 0) + r.wy * (p.wy || 0) + r.zapis * (p.zapis || 0) + r.odczyt * (p.odczyt || 0)) / 1e6;
      }
      return known ? sum : null;
    };
    const group = (rows: UsageRow[], key: "project" | "model") => {
      const map = new Map<string, UsageRow[]>();
      for (const r of rows) map.set(r[key], [...(map.get(r[key]) ?? []), r]);
      return [...map].map(([name, list]) => ({ name, tokens: sumTokens(list), out: total(list).wy, n: total(list).n, cost: cost(list) })).sort((a, b) => b.tokens - a.tokens);
    };
    const perDay = days.map((d) => ({ d, out: total(mine.filter((r) => r.day === d)).wy }));
    const month = pick(30);
    return { tiles: [pick(1), pick(7), month], cost, perDay, max: Math.max(1, ...perDay.map((x) => x.out)), projects: group(month, "project"), models: group(month, "model") };
  }, [data, tool]);
  const state = tools?.[tool];

  return (
    <>
      <div className="section" style={{ marginTop: 0 }}>
        <h2>{t("Plan and usage")}</h2>
        <button className="btn ghost" onClick={load} disabled={!!progress}><RefreshCw size={13} /> {t("Recount")}</button>
        <span className="note">{progress || (data ? t("As of {time}", { time: new Date(data.at).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }) }) : "")}</span>
        <span style={{ flex: 1 }} />
        {tool === "claude" && <button className="btn" onClick={() => api.openUrl("https://claude.ai/settings/usage")}><ExternalLink size={14} /> {t("Official limit counter")}</button>}
      </div>
      <div className="grid cols-4">
        {tool === "claude"
          ? <div className="card"><h3>{t("Plan")}</h3><div className="big">{info?.plan || "—"}</div><p className="note" style={{ marginTop: 4 }}>{info?.tier ? t("Limit tier: {tier}", { tier: info.tier }) : t("From Claude Code settings on this Mac")}</p></div>
          : <div className="card"><h3>{TOOL_NAME[tool]}</h3><div className="big" style={{ color: state?.jest ? "var(--ok)" : undefined }}>{!state ? "…" : state.jest ? t("Installed") : t("Not found")}</div><p className="note" style={{ marginTop: 4 }}>{!state ? "" : state.zapisy ? t("Session files found on this Mac") : t("No session files on this Mac yet")}</p></div>}
        {[t("Today"), t("7 days"), t("30 days")].map((label, i) => {
          const rows = view?.tiles[i] ?? [];
          const sum = total(rows);
          const c = view?.cost(rows) ?? null;
          return (
            <div key={label} className="card">
              <h3>{label}</h3>
              <div className="big">{view ? fmt(sum.wy) : "…"} <span className="sub">{t("out")}</span></div>
              <p className="note" style={{ marginTop: 4 }}>{view ? [t("{tokens} input (incl. cache)", { tokens: fmt(sum.we + sum.zapis + sum.odczyt) }), t("Responses: {n}", { n: sum.n }), ...(c !== null ? [t("about ${cost}", { cost: c.toFixed(2) })] : [])].join(" · ") : ""}</p>
            </div>
          );
        })}
      </div>
      {view && (
        <>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>{t("Output tokens per day, last 30 days")}</h3>
            <div className="bars">
              {view.perDay.map((x) => <div key={x.d} className="bar" title={`${x.d.slice(8)}.${x.d.slice(5, 7)}: ${fmt(x.out)}`}><i style={{ height: `${Math.max(2, (x.out / view.max) * 100)}%`, opacity: x.out ? 1 : 0.25 }} /></div>)}
            </div>
            <div className="bars-axis"><span>{view.perDay[0].d.slice(8)}.{view.perDay[0].d.slice(5, 7)}</span><span>{t("today")}</span></div>
          </div>
          <div className="grid cols-2" style={{ marginTop: 12 }}>
            {([[t("Projects (30 days)"), view.projects], [t("Models (30 days)"), view.models]] as const).map(([title, list]) => (
              <div key={title} className="list">
                <div className="card-head">{title}</div>
                {list.slice(0, 8).map((g) => (
                  <div key={g.name} className="row" style={{ padding: "8px 12px" }}>
                    <span className="meta" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.name}</span>
                    <span className="sub">{t("{out} out · {total} total", { out: fmt(g.out), total: fmt(g.tokens) })}{g.cost !== null ? ` · ${t("${cost}", { cost: g.cost.toFixed(2) })}` : ""}</span>
                  </div>
                ))}
                {!list.length && <div className="note" style={{ padding: 12 }}>{t("No session files from the last 30 days.")}</div>}
              </div>
            ))}
          </div>
          <p className="note" style={{ marginTop: 10 }}>
            {t("Counted from {tool} session files on this Mac (app and terminal), not from chats in a browser or on a phone. This is not the official limit counter.", { tool: TOOL_NAME[tool] })}
            {" "}{info?.prices ? t("The cost is estimated from the prices in this file:") : t("The estimated cost appears once model prices are entered in this file:")}{" "}
            <button className="file mono" onClick={() => api.openSpecial("home", "cennik.json")}>cennik.json</button>
          </p>
        </>
      )}
    </>
  );
}

/** The newest conversations of one tool in this project's folder, read from the tool's own files on this Mac. */
function Sessions({ tool, project, tools }: { tool: AiTool; project: Project; tools: AiTools | null }) {
  const [list, setList] = useState<AiSession[] | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    setList(null);
    api.aiSessions(tool).then(setList);
  }, [tool, project.id]);
  const resume = async (id: string) => {
    const res = await api.aiResume(tool, id);
    setNote(res.ok ? t("Opening {tool} in Terminal", { tool: TOOL_NAME[tool] }) : t("Error: {error}", { error: res.error ?? "" }));
  };
  return (
    <>
      <div className="section"><h2>{t("Conversations in this project")}</h2>{note && <span className="note">{note}</span>}</div>
      <div className="list">
        {(list ?? []).map((x) => (
          <div key={x.id} className="row" style={{ padding: "9px 14px" }}>
            <MessagesSquare size={15} color="var(--muted)" />
            <span className="meta"><span className="name" style={{ fontWeight: 500 }}>{x.tytul || t("(no title)")}</span><br /><span className="sub">{new Date(x.at).toLocaleString(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · <span className="mono">{x.id.slice(0, 8)}</span></span></span>
            {tools?.[tool].wznawianie && <button className="btn" onClick={() => resume(x.id)}><Play size={13} /> {t("Continue")}</button>}
          </div>
        ))}
        {list && !list.length && <div className="note" style={{ padding: 14 }}>{t("No conversations of {tool} found for this project folder.", { tool: TOOL_NAME[tool] })}</div>}
        {!list && <div className="note" style={{ padding: 14 }}>{t("Loading…")}</div>}
      </div>
      <p className="note" style={{ marginTop: 8 }}>{t("Titles are the first words of each conversation. They are read from files on this Mac and never leave it.")}</p>
    </>
  );
}

const PLANS: { id: Settings["chatgptPlan"]; name: string }[] = [
  { id: "", name: "—" }, { id: "free", name: "Free" }, { id: "plus", name: "Plus" }, { id: "pro", name: "Pro" }, { id: "business", name: "Business" }, { id: "enterprise", name: "Enterprise" }, { id: "edu", name: "Edu" },
];

/**
 * ChatGPT keeps nothing on this Mac, so its numbers come from the person's own data export, read once by the main
 * process. The plan is chosen by hand. Nothing is sent anywhere.
 */
function ChatGptMeter() {
  const [data, setData] = useState<ChatGptUsage | null | undefined>(undefined);
  const [plan, setPlan] = useState<Settings["chatgptPlan"]>("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api.chatgptUsage().then(setData);
    api.settings().then((s) => setPlan(s.chatgptPlan));
  }, []);
  const pickPlan = async (next: Settings["chatgptPlan"]) => setPlan((await api.setSettings({ chatgptPlan: next })).chatgptPlan);
  const load = async () => {
    setBusy(true);
    const res = await api.chatgptImport();
    setBusy(false);
    if (res) setData(res);
  };
  const view = useMemo(() => {
    if (!data) return null;
    const now = new Date();
    const days = Array.from({ length: 30 }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (29 - i))));
    const sum = (list: string[], key: "sent" | "convs") => list.reduce((n, d) => n + (data.days[d]?.[key] ?? 0), 0);
    const perDay = days.map((d) => ({ d, n: data.days[d]?.sent ?? 0 }));
    const models = Object.entries(data.models).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return { tiles: [days.slice(-1), days.slice(-7), days].map((list) => ({ sent: sum(list, "sent"), convs: sum(list, "convs") })), perDay, max: Math.max(1, ...perDay.map((x) => x.n)), models };
  }, [data]);
  const labels = [t("Today"), t("7 days"), t("30 days")];
  const stamp = (day: string) => (day ? new Date(`${day}T12:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" }) : "");

  return (
    <>
      <div className="section">
        <h2>{t("Plan and usage")}</h2>
        <button className="btn ghost" onClick={load} disabled={busy}><Download size={13} /> {busy ? t("Reading…") : data ? t("Import a newer export") : t("Import the data export")}</button>
        <span className="note">{data ? t("Data up to {date}", { date: stamp(data.last) }) : ""}</span>
        <span style={{ flex: 1 }} />
        <button className="btn" onClick={() => api.openUrl("https://chatgpt.com/#settings/DataControls")}><ExternalLink size={14} /> {t("Export data on chatgpt.com")}</button>
      </div>
      <div className="grid cols-4">
        <div className="card">
          <h3>{t("Plan")}</h3>
          <select className="field plan-select" value={plan} onChange={(e) => pickPlan(e.target.value as Settings["chatgptPlan"])} aria-label={t("Plan")}>
            {PLANS.map((p) => <option key={p.id} value={p.id}>{p.id ? `ChatGPT ${p.name}` : t("Choose your plan")}</option>)}
          </select>
          <p className="note" style={{ marginTop: 6 }}>{t("ChatGPT does not tell other apps your plan, so it is chosen here.")}</p>
        </div>
        {labels.map((label, i) => (
          <div key={label} className="card">
            <h3>{label}</h3>
            <div className="big">{view ? view.tiles[i].sent : "—"} <span className="sub">{t("messages sent")}</span></div>
            <p className="note" style={{ marginTop: 4 }}>{view ? t("New conversations: {n}", { n: view.tiles[i].convs }) : t("Import the data export to see your numbers.")}</p>
          </div>
        ))}
      </div>
      {data === null && (
        <div className="card connect-mini">
          <h3>{t("How to see your ChatGPT numbers")}</h3>
          <ol>
            <li>{t("On chatgpt.com open Settings → Data controls → Export data. ChatGPT emails you a link to a zip file.")}</li>
            <li>{t("Download the zip and press “Import the data export” here.")}</li>
            <li>{t("The file is read on this Mac only. Import a newer export whenever you want fresh numbers.")}</li>
          </ol>
        </div>
      )}
      {view && data && (
        <>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>{t("Messages sent per day, last 30 days")}</h3>
            <div className="bars">
              {view.perDay.map((x) => <div key={x.d} className="bar" title={`${x.d.slice(8)}.${x.d.slice(5, 7)}: ${x.n}`}><i style={{ height: `${Math.max(2, (x.n / view.max) * 100)}%`, opacity: x.n ? 1 : 0.25 }} /></div>)}
            </div>
            <div className="bars-axis"><span>{view.perDay[0].d.slice(8)}.{view.perDay[0].d.slice(5, 7)}</span><span>{t("today")}</span></div>
          </div>
          <div className="grid cols-2" style={{ marginTop: 12 }}>
            <div className="list">
              <div className="card-head">{t("Models (all answers in the export)")}</div>
              {view.models.map(([name, n]) => <div key={name} className="row" style={{ padding: "8px 12px" }}><span className="meta mono">{name}</span><span className="sub">{t("Answers: {n}", { n })}</span></div>)}
              {!view.models.length && <div className="note" style={{ padding: 12 }}>{t("No answers in the export.")}</div>}
            </div>
            <div className="list">
              <div className="card-head">{t("Latest conversations")}</div>
              {data.recent.slice(0, 8).map((c) => (
                <div key={c.id} className="row" style={{ padding: "8px 12px" }}>
                  <span className="meta" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.tytul || t("(no title)")}</span>
                  <button className="btn ghost" onClick={() => api.openUrl(`https://chatgpt.com/c/${c.id}`)}><ExternalLink size={13} /> {t("Open")}</button>
                </div>
              ))}
            </div>
          </div>
          <p className="note" style={{ marginTop: 10 }}>{t("Counted from your data export: {conversations} conversations, {sent} messages sent, from {first} to {last}. ChatGPT has no project folders on this Mac, so these are all your conversations.", { conversations: data.conversations, sent: data.sent, first: stamp(data.first), last: stamp(data.last) })}</p>
        </>
      )}
    </>
  );
}

/** One tab for every AI tool: sessions of this project, usage counted on this Mac, and ready prompts. */
export function AiHub({ project }: { project: Project }) {
  const [tool, setTool] = useState<ShortcutKind>(() => (localStorage.getItem("ai-tool") as ShortcutKind) || "claude");
  const [tools, setTools] = useState<AiTools | null>(null);
  const [info, setInfo] = useState<ClaudeInfo | null>(null);
  useEffect(() => {
    api.aiTools().then(setTools);
    api.claudeInfo().then(setInfo);
  }, [project.id]);
  const pick = (next: ShortcutKind) => {
    localStorage.setItem("ai-tool", next);
    setTool(next);
  };
  return (
    <>
      <div className="seg ai-seg">
        {(["claude", "codex", "gemini", "chatgpt"] as ShortcutKind[]).map((k) => (
          <button key={k} aria-pressed={tool === k} onClick={() => pick(k)}>
            {k !== "chatgpt" && <span className={`dot ${tools?.[k].jest ? "up" : ""}`} />} {TOOL_NAME[k]}
          </button>
        ))}
      </div>
      {tool === "chatgpt" ? (
        <div key="chatgpt">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 16 }}>
            <p className="note" style={{ flex: 1 }}>{t("Ready prompts for ChatGPT. The button copies the text and opens chatgpt.com in the browser: paste it (⌘V), add your own words and send.")}</p>
            <button className="btn" onClick={() => api.openUrl("https://chatgpt.com/")}><ExternalLink size={14} /> {t("Open ChatGPT")}</button>
          </div>
          <ChatGptMeter />
          <Shortcuts kind="chatgpt" project={project} />
        </div>
      ) : (
        <div key={tool} style={{ marginTop: 16 }}>
          {tools && !tools[tool].jest && <div className="card note" style={{ marginBottom: 12 }}>{t("{tool} was not found on this Mac. Install its command-line program to start it from here; usage and conversations appear once it has been used.", { tool: TOOL_NAME[tool] })}</div>}
          <Meter info={info} tool={tool} tools={tools} />
          <Sessions tool={tool} project={project} tools={tools} />
          <p className="note" style={{ marginTop: 22 }}>{t("“Run” opens Terminal in the project folder and starts {tool} with the prompt. “Copy” is for pasting the prompt somewhere else.", { tool: TOOL_NAME[tool] })}</p>
          <Shortcuts kind={tool} project={project} />
          {tool === "claude" && (
            <>
              <div className="section"><h2>{t("Scheduled tasks in Claude")}</h2>{info?.memory && <button className="btn ghost" onClick={() => api.openSpecial("memory")}><FolderOpen size={13} /> {t("Project memory")}</button>}</div>
              <div className="list">
                {(info?.tasks ?? []).map((x) => (
                  <div key={x.id} className="row" style={{ padding: "8px 12px" }}>
                    <span className="meta"><span className="name mono" style={{ fontWeight: 500 }}>{x.id}</span><br /><span className="sub">{x.opis}</span></span>
                    <button className="btn ghost" onClick={() => api.openSpecial("task", x.id)}><FileText size={13} /> {t("Contents")}</button>
                  </div>
                ))}
                {info && !info.tasks.length && <div className="note" style={{ padding: 12 }}>{t("No scheduled tasks.")}</div>}
              </div>
              <p className="note" style={{ marginTop: 8 }}>{t("Tasks are turned on and off, and their times are set, in the Claude app, in the “Scheduled” section.")}</p>
            </>
          )}
        </div>
      )}
    </>
  );
}

export function LinksTab({ project }: { project: Project }) {
  const [data, setData] = useState<LinksData | null>(null);
  useEffect(() => {
    api.links().then(setData);
  }, [project.id]);
  if (!data) return <div className="empty">{t("Loading…")}</div>;
  const groups = (list: LinksData["projekt"]) =>
    list.map((g) => (
      <div key={g.nazwa} className="card">
        <h3 style={{ marginBottom: 8 }}>{g.nazwa}</h3>
        <div className="links">
          {g.linki.map((l) => (
            <button key={l.url} className="link" onClick={() => api.openUrl(l.url)} title={l.url}>
              <ExternalLink size={13} /> <span><b>{l.nazwa}</b>{l.opis && <small>{l.opis}</small>}</span>
            </button>
          ))}
        </div>
      </div>
    ));
  return (
    <>
      <div className="section" style={{ marginTop: 0 }}><h2>{t("Project: {name}", { name: project.nazwa })}</h2><button className="btn ghost" onClick={() => api.openPath(project.pliki.linki)}><Pencil size={13} /> {t("Edit the file")}</button></div>
      {data.projekt.length ? <div className="grid cols-2">{groups(data.projekt)}</div> : <div className="card note">{t("This project has no links yet. Create the file {file} with the fields “groups” and “accounts”.", { file: project.pliki.linki })}</div>}
      {data.konta.length > 0 && (
        <>
          <div className="section"><h2>{t("Where accounts and keys are kept")}</h2></div>
          <div className="list">
            {data.konta.map((k) => (
              <div key={k.plik} className="row">
                <span className="meta"><span className="name">{k.nazwa}</span><br /><span className="sub">{k.opis}</span></span>
                <span className="mono sub" style={{ color: k.jest ? undefined : "var(--bad)" }}>{k.plik}{k.jest ? "" : ` ${t("(file missing)")}`}</span>
                {k.jest && <button className="btn" onClick={() => api.showInFinder(k.plik)}><FolderOpen size={13} /> {t("Show in Finder")}</button>}
              </div>
            ))}
          </div>
          <p className="note" style={{ marginTop: 8 }}>{t("The app does not read or show passwords. It only points to the file where they are kept.")}</p>
        </>
      )}
      <div className="section"><h2>{t("General (all projects)")}</h2><button className="btn ghost" onClick={() => api.openSpecial("home", "linki.json")}><Pencil size={13} /> {t("Edit the file")}</button></div>
      <div className="grid cols-2">{groups(data.ogolne)}</div>
    </>
  );
}
