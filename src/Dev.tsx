import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, CheckCircle2, ChevronDown, ChevronRight, ExternalLink, FileText, Pencil, Play, RefreshCw, XCircle, GitBranch, Link2 } from "lucide-react";
import { locale, t } from "./i18n";
import { api, type CheckDef, type DbAction, type Dev, type GitState, type Project } from "./api";
import { Log } from "./App";

function useDev(project: Project) {
  const [dev, setDev] = useState<Dev | null>(null);
  const load = useCallback(() => api.dev().then(setDev), []);
  useEffect(() => {
    load();
  }, [load, project.id]);
  return { dev, load };
}

const groupBy = <T,>(list: T[], key: (x: T) => string) => {
  const map = new Map<string, T[]>();
  for (const x of list) map.set(key(x), [...(map.get(key(x)) ?? []), x]);
  return [...map];
};

type Run = "idle" | "busy" | "ok" | "bad";

/** Checks: read-only commands of the project (types, lint, own scripts). Green or red by the exit code. */
export function Checks({ project }: { project: Project }) {
  const { dev } = useDev(project);
  const [state, setState] = useState<Record<string, Run>>({});
  const [open, setOpen] = useState("");
  const [queue, setQueue] = useState<string[]>([]);

  useEffect(
    () =>
      api.onChanged((p) => {
        if (!p.id.startsWith("check:")) return;
        const id = p.id.slice(6);
        setState((s) => ({ ...s, [id]: p.code === 0 ? "ok" : "bad" }));
        setQueue((q) => q.filter((x) => x !== id));
      }),
    [],
  );
  const start = useCallback(async (id: string) => {
    setState((s) => ({ ...s, [id]: "busy" }));
    if (!(await api.runCheck(id))) setState((s) => ({ ...s, [id]: "idle" }));
  }, []);
  // "Run all" goes one by one, so the checks do not fight for the processor.
  useEffect(() => {
    if (queue.length && !Object.values(state).includes("busy")) start(queue[0]);
  }, [queue, state, start]);

  if (!dev) return <div className="empty">{t("Loading…")}</div>;
  const list = dev.sprawdzenia;
  const free = (c: CheckDef) => !/wymaga|requires/.test((c.grupa ?? "").toLowerCase());
  const done = list.filter((c) => state[c.id] === "ok" || state[c.id] === "bad");
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <button className="btn primary" disabled={queue.length > 0 || !list.length} onClick={() => setQueue(list.filter(free).map((c) => c.id))}><Play size={13} /> {t("Run all")}</button>
        <span className="note">{queue.length ? t("Running, {n} left…", { n: queue.length }) : done.length ? t("{ok} of {all} passed", { ok: done.filter((c) => state[c.id] === "ok").length, all: done.length }) : t("Checks change nothing. The result is green or red.")}</span>
        <span style={{ flex: 1 }} />
        <button className="btn ghost" onClick={() => api.openPath(project.pliki.sprawdzenia)}><Pencil size={13} /> {t("Edit the list")}</button>
      </div>
      {!list.length && <div className="card note">{t("This project has no checks yet. Add them in the file {file} (id, name, group, cwd, command).", { file: project.pliki.sprawdzenia })}</div>}
      {groupBy(list, (c) => c.grupa ?? t("Checks")).map(([name, items]) => (
        <section key={name}>
          <div className="section"><h2>{name}</h2></div>
          <div className="list">
            {items.map((c) => {
              const st = state[c.id] ?? "idle";
              return (
                <div key={c.id}>
                  <div className="row">
                    <button className="btn ghost icon" aria-label={t("Show the result")} onClick={() => setOpen(open === c.id ? "" : c.id)}>{open === c.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button>
                    <span className={`dot ${st === "ok" ? "up" : st === "bad" ? "bad" : st === "busy" ? "busy" : ""}`} />
                    <div className="meta"><div className="name">{c.nazwa}</div><div className="sub">{c.opis ?? ""} <span className="mono">{c.cwd && c.cwd !== "." ? `${c.cwd}: ` : ""}{c.polecenie}</span></div></div>
                    <span className="sub" style={{ color: st === "ok" ? "var(--ok)" : st === "bad" ? "var(--bad)" : undefined }}>{st === "ok" ? t("passed") : st === "bad" ? t("failed") : st === "busy" ? t("running…") : queue.includes(c.id) ? t("queued") : ""}</span>
                    <button className="btn" disabled={st === "busy" || queue.length > 0} onClick={() => { setOpen(c.id); start(c.id); }}><Play size={13} /> {t("Run")}</button>
                  </div>
                  {open === c.id && <div className="details"><Log id={`check:${c.id}`} /></div>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

/** Database: actions from baza.json (each asks first), the newest migrations and backups. */
export function Database({ project }: { project: Project }) {
  const { dev, load } = useDev(project);
  const [job, setJob] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => api.onChanged((p) => { if (p.id === job) { setBusy(false); load(); } }), [job, load]);
  if (!dev) return <div className="empty">{t("Loading…")}</div>;
  const db = dev.baza;
  if (!db.has) return <div className="card note">{t("This project has no database description. Create the file {file} with the fields: description, migrations (folder), backups (folder), links, actions (id, name, description, cwd, command, group, dangerous).", { file: project.pliki.baza })}</div>;
  const run = async (a: DbAction) => {
    const key = await api.runDb(a.id);
    if (!key) return;
    setJob(key);
    setBusy(true);
  };
  return (
    <>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <p className="note" style={{ flex: 1, maxWidth: 760 }}>{db.opis}</p>
        {(db.linki ?? []).map((l) => <button key={l.url} className="btn" onClick={() => api.openUrl(l.url)}><ExternalLink size={14} /> {l.nazwa}</button>)}
        <button className="btn ghost" onClick={() => api.openPath(project.pliki.baza)}><Pencil size={13} /> {t("Edit")}</button>
      </div>
      {groupBy(db.akcje, (a) => a.grupa ?? t("Actions")).map(([name, items]) => (
        <section key={name}>
          <div className="section"><h2>{name}</h2></div>
          <div className="list">
            {items.map((a) => (
              <div key={a.id} className="row">
                {a.grozne ? <AlertTriangle size={16} color="var(--warn)" /> : <span className={`dot ${job === `db:${a.id}` && busy ? "busy" : ""}`} />}
                <div className="meta"><div className="name">{a.nazwa}</div><div className="sub">{a.opis} <span className="mono">{a.polecenie}</span></div></div>
                <button className={`btn ${a.grozne ? "danger" : ""}`} disabled={busy} onClick={() => run(a)}><Play size={13} /> {t("Run")}</button>
              </div>
            ))}
          </div>
        </section>
      ))}
      {job && <div style={{ marginTop: 12 }}><Log id={job} /></div>}
      <div className="grid cols-2" style={{ marginTop: 22 }}>
        {db.migracje && (
          <div className="list">
            <div className="card-head"><span className="grow">{t("Migrations ({n}), newest first", { n: db.migracjeRazem })}</span><button className="btn ghost" onClick={() => api.openPath(db.migracje)}>{t("Folder")}</button></div>
            {db.migracjeLista.map((f) => <button key={f.plik} className="nb-item mono" style={{ fontSize: 12 }} onClick={() => api.openPath(f.plik)}>{f.nazwa}</button>)}
          </div>
        )}
        {db.kopie && (
          <div className="list">
            <div className="card-head"><span className="grow">{t("Backups")}</span>{db.kopieLista.length > 0 && <button className="btn ghost" onClick={() => api.openPath(db.kopie)}>{t("Folder")}</button>}</div>
            {db.kopieLista.map((f) => <button key={f.plik} className="nb-item mono" style={{ fontSize: 12 }} onClick={() => api.showInFinder(f.plik)}>{f.nazwa}<span>{new Date(f.at).toLocaleDateString(locale())}</span></button>)}
            {!db.kopieLista.length && <div className="note" style={{ padding: 12 }}>{t("No files in {folder}.", { folder: db.kopie })}</div>}
          </div>
        )}
      </div>
    </>
  );
}

const DiffView = ({ text }: { text: string }) => (
  <div className="log mono diff">
    {text.split("\n").map((l, i) => <div key={i} className={l.startsWith("+") && !l.startsWith("+++") ? "add" : l.startsWith("-") && !l.startsWith("---") ? "del" : l.startsWith("@@") ? "hunk" : ""}>{l || " "}</div>)}
  </div>
);

// The main process names the state of a file in Polish (f.stan); these are the labels shown, passed through t().
const STATE_LABEL: Record<string, string> = { nowy: "new", dodany: "added", "usunięty": "deleted", przeniesiony: "moved", zmieniony: "changed" };

/** Git: changed files with a diff preview, commit of the ticked files, pull and push (push asks first). */
export function GitTab({ project }: { project: Project }) {
  const [st, setSt] = useState<GitState | null | undefined>(undefined);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState("");
  const [diff, setDiff] = useState("");
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [noteOk, setNoteOk] = useState(false);
  const [job, setJob] = useState("");
  const [filter, setFilter] = useState("");
  const [remoteUrl, setRemoteUrl] = useState("");
  const [remoteNote, setRemoteNote] = useState("");
  const [editRemote, setEditRemote] = useState(false);

  const load = useCallback(async (keep = false) => {
    const s = await api.gitStatus();
    setSt(s);
    if (s && !keep) setPicked(new Set(s.files.map((f) => f.plik)));
  }, []);
  useEffect(() => {
    load();
  }, [load, project.id]);
  useEffect(() => api.onChanged((p) => p.id.startsWith("git:") && load(true)), [load]);

  const files = useMemo(() => (st?.files ?? []).filter((f) => !filter || f.plik.toLowerCase().includes(filter.toLowerCase())), [st, filter]);
  if (st === undefined) return <div className="empty">{t("Loading…")}</div>;
  if (st === null) {
    return (
      <div className="card git-connect">
        <div><h3>{t("This folder is not a Git repository yet")}</h3><p>{t("Git keeps the history of your files, so every change can be seen and undone. Starting it creates a hidden .git folder here; nothing is sent anywhere.")}</p></div>
        <button className="btn primary" onClick={async () => { const res = await api.gitInit(); if (!res.ok && res.err) { setNoteOk(false); setNote(res.err); } load(); }}><GitBranch size={14} /> {t("Start Git here")}</button>
      </div>
    );
  }
  const connect = async () => {
    const res = await api.gitRemote(remoteUrl);
    if (res.ok) { setRemoteUrl(""); setEditRemote(false); }
    setRemoteNote(res.ok ? "" : res.err);
    load(true);
  };

  const show = async (file: string, fresh: boolean) => {
    if (open === file) return setOpen("");
    setOpen(file);
    setDiff(t("Loading…"));
    setDiff(await api.gitDiff(file, fresh));
  };
  const toggle = (file: string) => {
    const next = new Set(picked);
    next.has(file) ? next.delete(file) : next.add(file);
    setPicked(next);
  };
  const commit = async () => {
    const res = await api.gitCommit(msg, [...picked]);
    setNoteOk(res.ok);
    setNote(res.ok ? t("Commit done.") : t("Failed: {reason}", { reason: (res.err || res.out || "").trim().split("\n").slice(-2).join(" ") }));
    if (res.ok) setMsg("");
    load();
  };
  const net = async (fn: () => Promise<string | false>) => {
    const key = await fn();
    if (key) setJob(key);
  };

  return (
    <>
      <div className="grid cols-4">
        <div className="card"><h3>{t("Branch")}</h3><div className="big">{st.branch}</div></div>
        <div className="card"><h3>{t("Changed files")}</h3><div className="big">{st.files.length}</div></div>
        <div className="card"><h3>{t("To push")}</h3><div className="big">{st.upstream ? st.ahead : "—"} <span className="sub">{st.upstream ? t("commits") : t("no remote branch")}</span></div></div>
        <div className="card"><h3>{t("To pull")}</h3><div className="big">{st.upstream ? st.behind : "—"} <span className="sub">{t("as of the last fetch")}</span></div></div>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 12 }}>
        <button className="btn" onClick={() => load()}><RefreshCw size={13} /> {t("Refresh")}</button>
        <button className="btn" onClick={() => net(api.gitPull)}><ArrowDownToLine size={13} /> {t("Pull")}</button>
        <button className="btn primary" disabled={!st.remote || st.empty || (!st.ahead && st.upstream)} onClick={() => net(api.gitPush)}><ArrowUpFromLine size={13} /> {t("Push")}</button>
      </div>
      {st.remote && !editRemote ? (
        <div className="card git-connect" style={{ marginTop: 12 }}>
          <div><h3>{t("Remote repository")}</h3><p className="mono">{st.remote}</p></div>
          {st.web && <button className="btn" onClick={() => api.openUrl(st.web)}><ExternalLink size={14} /> {t("Open in browser")}</button>}
          <button className="btn ghost" onClick={() => { setEditRemote(true); setRemoteUrl(st.remote); }}>{t("Change")}</button>
        </div>
      ) : (
        <form className="card git-connect" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); connect(); }}>
          <div>
            <h3>{st.remote ? t("Change the remote repository") : t("Connect your repository")}</h3>
            <p>{t("Create an empty repository on GitHub, GitLab or your own server and paste its address here. Nothing is sent until you press Push and confirm.")}</p>
            {remoteNote && <p style={{ color: "var(--bad)" }}>{remoteNote}</p>}
          </div>
          <input className="field" style={{ width: 340 }} placeholder="https://github.com/name/project.git" value={remoteUrl} onChange={(e) => setRemoteUrl(e.target.value)} />
          <button className="btn primary" disabled={!remoteUrl.trim()}><Link2 size={14} /> {t("Connect")}</button>
          {st.remote ? <button type="button" className="btn ghost" onClick={() => setEditRemote(false)}>{t("Cancel")}</button> : <button type="button" className="btn ghost" onClick={() => api.openUrl("https://github.com/new")}><ExternalLink size={14} /> {t("New repository on GitHub")}</button>}
        </form>
      )}
      {st.empty && <p className="note" style={{ marginTop: 10 }}>{t("This repository has no commit yet. Tick the files below, describe the change and make the first commit.")}</p>}
      {job && <div style={{ marginTop: 10 }}><Log id={job} /></div>}

      <div className="section">
        <h2>{t("Changes ({picked} of {all} ticked)", { picked: picked.size, all: st.files.length })}</h2>
        {st.files.length > 0 && <button className="btn ghost" onClick={() => setPicked(picked.size ? new Set() : new Set(st.files.map((f) => f.plik)))}>{picked.size ? t("Untick all") : t("Tick all")}</button>}
        <span style={{ flex: 1 }} />
        {st.files.length > 8 && <input className="field" style={{ width: 260 }} placeholder={t("Filter files")} value={filter} onChange={(e) => setFilter(e.target.value)} />}
      </div>
      {st.files.length ? (
        <div className="list">
          {files.map((f) => (
            <div key={f.plik}>
              <div className="row" style={{ padding: "7px 12px" }}>
                <input type="checkbox" checked={picked.has(f.plik)} onChange={() => toggle(f.plik)} style={{ accentColor: "var(--accent)", width: 15, height: 15 }} />
                <span className={`tag state-${f.stan === "nowy" || f.stan === "dodany" ? "new" : f.stan === "usunięty" ? "del" : "mod"}`}>{t(STATE_LABEL[f.stan] ?? f.stan)}</span>
                <button className="meta mono" style={{ textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} onClick={() => show(f.plik, f.stan === "nowy")}>{f.plik}</button>
                {f.stan !== "usunięty" && <button className="btn ghost icon" aria-label={t("Open the file")} onClick={() => api.openPath(f.plik)}><FileText size={13} /></button>}
              </div>
              {open === f.plik && <div style={{ padding: "0 12px 12px" }}><DiffView text={diff} /></div>}
            </div>
          ))}
        </div>
      ) : (
        <div className="card note"><CheckCircle2 size={14} style={{ verticalAlign: -2 }} color="var(--ok)" /> {t("No unsaved changes.")}</div>
      )}
      {st.files.length > 0 && (
        <form className="card" style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center" }} onSubmit={(e) => { e.preventDefault(); commit(); }}>
          <input className="field" placeholder={t("Commit description, e.g. Website: new text on the contact page")} value={msg} onChange={(e) => setMsg(e.target.value)} />
          <button className="btn primary" disabled={!msg.trim() || !picked.size}>{t("Commit ({n})", { n: picked.size })}</button>
        </form>
      )}
      {note && <p className="note" style={{ marginTop: 8, color: noteOk ? "var(--ok)" : "var(--bad)" }}>{noteOk ? <CheckCircle2 size={13} style={{ verticalAlign: -2 }} /> : <XCircle size={13} style={{ verticalAlign: -2 }} />} {note}</p>}

      <div className="section"><h2>{t("Recent commits")}</h2></div>
      <div className="list">
        {st.commits.map((c) => (
          <div key={c.hash} className="row" style={{ padding: "8px 12px" }}><span className="mono sub">{c.hash}</span><span className="meta" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.subject}</span><span className="sub">{c.date}</span></div>
        ))}
      </div>
    </>
  );
}
