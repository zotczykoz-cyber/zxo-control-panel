import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  CalendarDays, BookOpen, Bot, CheckCircle2, ChevronDown, ChevronRight, Database, ExternalLink, FileText, FolderOpen, GitBranch, Globe, Hammer, LayoutDashboard, Link2, Pencil, Plus, Trash2, Megaphone, Moon, Settings as SettingsIcon, Sparkles, Upload, X, Network, Play, RefreshCw, Rocket, ScrollText, Search as SearchIcon, Server as ServerIcon, Square, StickyNote, Sun, type LucideIcon,
} from "lucide-react";
import { Guides, ProjectMap, Search, type Hit } from "./Extra";
import { Notebook } from "./Notebook";
import { AiHub, LinksTab } from "./Ai";
import { LANGUAGES, getLanguage, locale, setLanguage, t } from "./i18n";
import { Checks, Database as DatabaseTab, GitTab } from "./Dev";
import { Marketing } from "./Marketing";
import { Calendar } from "./Calendar";
import { Connect, isConnected } from "./Connect";
import { api, type Brand, type Check, type Config, type Disk, type Git, type Language, type Server, type Site, type Status } from "./api";

type TabId = "pulpit" | "kalendarz" | "serwery" | "strony" | "mapa" | "instrukcje" | "baza" | "git" | "sprawdzenia" | "marketing" | "ai" | "linki" | "notatki";

/** The pill navigation. Labels are English source texts, shown through t(). `short` is the label on the pill, `label` the full name. */
const TABS: { id: TabId; label: string; short?: string; icon: LucideIcon; ready: boolean; about: string; group: number }[] = [
  { id: "pulpit", label: "Dashboard", icon: LayoutDashboard, ready: true, about: "", group: 0 },
  { id: "kalendarz", label: "Calendar", icon: CalendarDays, ready: true, about: "Meetings, plans, posts, commits and AI sessions of this project on one month. Choose what it shows.", group: 0 },
  { id: "serwery", label: "Servers", icon: ServerIcon, ready: true, about: "", group: 0 },
  { id: "strony", label: "Sites and domains", short: "Sites", icon: Globe, ready: true, about: "", group: 0 },
  { id: "mapa", label: "Project map", short: "Map", icon: Network, ready: true, about: "What is responsible for what: areas, topics and files, with lines where they share or depend on each other.", group: 1 },
  { id: "instrukcje", label: "Guides", icon: BookOpen, ready: true, about: "Step by step, with buttons: change a text, add a page, migrate, deploy.", group: 1 },
  { id: "baza", label: "Database", icon: Database, ready: true, about: "Local database, migrations, backups and sample data.", group: 1 },
  { id: "git", label: "Git", icon: GitBranch, ready: true, about: "Changed files, commit, push, and connecting a remote repository.", group: 1 },
  { id: "sprawdzenia", label: "Checks", icon: CheckCircle2, ready: true, about: "Type checks and control scripts with one button.", group: 1 },
  { id: "marketing", label: "Marketing and sales", short: "Marketing", icon: Megaphone, ready: true, about: "Publishing calendar and numbers from your logs.", group: 2 },
  { id: "ai", label: "AI tools", short: "AI", icon: Bot, ready: true, about: "Claude Code, Codex, Gemini and ChatGPT: sessions of this project, usage on this Mac and ready prompts.", group: 2 },
  { id: "linki", label: "Links and accounts", short: "Links", icon: Link2, ready: true, about: "Every dashboard in one place.", group: 3 },
  { id: "notatki", label: "Notebook and tasks", short: "Notebook", icon: StickyNote, ready: true, about: "A to-do list and quick notes.", group: 3 },
];

/** The app's own mark: an hourglass in a dark glass tile. The same drawing is the Dock icon (scripts/icon.cjs). */
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden>
      <defs>
        <linearGradient id="mk-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3a3e4a" /><stop offset="0.45" stopColor="#101116" /><stop offset="1" stopColor="#000" /></linearGradient>
        <linearGradient id="mk-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c9ced9" /></linearGradient>
        <linearGradient id="mk-bot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fb4ff" /><stop offset="1" stopColor="#2f5bf0" /></linearGradient>
        <radialGradient id="mk-shine" cx="0.2" cy="0" r="0.9"><stop offset="0" stopColor="#fff" stopOpacity="0.34" /><stop offset="0.6" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="512" height="512" rx="118" fill="url(#mk-bg)" />
      <rect width="512" height="512" rx="118" fill="url(#mk-shine)" />
      <rect x="6" y="6" width="500" height="500" rx="112" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="6" />
      <path d="M128 124h256a14 14 0 0 1 10 24L266 250a14 14 0 0 1-20 0L118 148a14 14 0 0 1 10-24z" fill="url(#mk-top)" />
      <path d="M128 388h256a14 14 0 0 0 10-24L266 262a14 14 0 0 0-20 0L118 364a14 14 0 0 0 10 24z" fill="url(#mk-bot)" />
    </svg>
  );
}

/** A project's own logo if it has one, else a folder icon. */
export function ProjectLogo({ url, size = 18 }: { url?: string; size?: number }) {
  return url ? <img className="plogo" src={url} width={size} height={size} alt="" /> : <FolderOpen size={Math.round(size * 0.85)} />;
}

/** The tag of a brand or area (`marka` in the data files). Its colour comes from the name, so every project gets its own without any setup. */
export function BrandTag({ brand }: { brand?: Brand }) {
  if (!brand) return null;
  let hash = 0;
  for (const ch of brand) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  return <span className="tag" style={{ color: `var(--tag-${hash % 5})` }}>{brand.charAt(0).toUpperCase() + brand.slice(1)}</span>;
}

export function Files({ files, missing = [] }: { files: string[]; missing?: string[] }) {
  if (!files.length) return null;
  return (
    <div className="files">
      {files.map((f) => (
        <button key={f} className={`file mono ${missing.includes(f) ? "missing" : ""}`} title={missing.includes(f) ? t("This file is not on disk. Fix the path in the project's data file.") : t("Click: open. Alt + click: show in Finder.")} onClick={(e) => (e.altKey ? api.showInFinder(f) : api.openPath(f))}>
          <FileText size={12} /> {f}
        </button>
      ))}
    </div>
  );
}

/** Live output of one process, refreshed when the main process reports new lines. */
export function Log({ id }: { id: string }) {
  const [lines, setLines] = useState<string[]>([]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const load = () => api.logs(id).then(setLines);
    load();
    return api.onLog((p) => p.id === id && load());
  }, [id]);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines]);
  return <div ref={box} className="log mono">{lines.length ? lines.join("\n") : t("No entries yet. Logs show up here after a start from this app.")}</div>;
}

function useStatus() {
  const [status, setStatus] = useState<Status>({});
  const refresh = useCallback(() => api.serversStatus().then(setStatus), []);
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 3000);
    const off = api.onChanged(() => refresh());
    return () => {
      clearInterval(t);
      off();
    };
  }, [refresh]);
  return { status, refresh };
}

function ServerRow({ s, state, refresh }: { s: Server; state?: { up: boolean; ours: boolean }; refresh: () => void }) {
  const [open, setOpen] = useState(false);
  const up = !!state?.up;
  const starting = !!state?.ours && !up;
  return (
    <div>
      <div className="row">
        <button className="btn ghost icon" aria-label={open ? t("Collapse") : t("Expand")} onClick={() => setOpen(!open)}>{open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button>
        <span className={`dot ${up ? "up" : starting ? "busy" : ""}`} />
        <div className="meta">
          <div className="name">{s.nazwa} <BrandTag brand={s.marka} /></div>
          <div className="sub">{up ? (state?.ours ? t("Running on port {port}", { port: s.port }) : t("Running on port {port} (started outside the app)", { port: s.port })) : starting ? t("Starting…") : t("Off · port {port}", { port: s.port })}</div>
        </div>
        <div className="actions">
          {up && <button className="btn" onClick={() => api.openUrl(s.url)}><ExternalLink size={14} /> {t("Open")}</button>}
          {!s.tylkoPodglad && (up || starting ? (
            <button className="btn danger" onClick={() => api.stopServer(s.id).then(refresh)}><Square size={13} /> {t("Stop")}</button>
          ) : (
            <button className="btn primary" onClick={() => { setOpen(true); api.startServer(s.id).then(refresh); }}><Play size={13} /> {t("Start")}</button>
          ))}
        </div>
      </div>
      {open && (
        <div className="details">
          <p className="sub" style={{ color: "var(--text)" }}>{s.opis}</p>
          {s.start && <div className="cmd mono">cd {s.cwd || "."} &amp;&amp; {s.start}</div>}
          <Files files={s.pliki} />
          {!s.tylkoPodglad && <Log id={s.id} />}
        </div>
      )}
    </div>
  );
}

function Servers({ cfg }: { cfg: Config }) {
  const { status, refresh } = useStatus();
  return (
    <>
      <p className="note" style={{ marginBottom: 12 }}>{t("The list comes from the file")} <button className="file mono" onClick={() => api.openPath(cfg.projekt.pliki.serwery)}>{cfg.projekt.pliki.serwery}</button>. {t("Servers started here stop when you quit the app.")}</p>
      {cfg.serwery.length ? <div className="list">{cfg.serwery.map((s) => <ServerRow key={s.id} s={s} state={status[s.id]} refresh={refresh} />)}</div> : <div className="card note">{t("This project has no servers yet. Add them in the file above (id, name, port, cwd, start, url, description, files) and click “Refresh”.")}</div>}
    </>
  );
}

function useChecks(sites: Site[]) {
  const [checks, setChecks] = useState<Record<string, Check | "busy">>({});
  const run = useCallback(() => {
    setChecks(Object.fromEntries(sites.map((s) => [s.id, "busy" as const])));
    for (const s of sites) api.checkSite(s.url).then((c) => setChecks((prev) => ({ ...prev, [s.id]: c })));
  }, [sites]);
  useEffect(() => {
    run();
    const t = setInterval(run, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, [run]);
  return { checks, run };
}

function SiteRow({ s, check }: { s: Site; check?: Check | "busy" }) {
  const [open, setOpen] = useState(false);
  const [job, setJob] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => api.onChanged((p) => p.id === job && setBusy(false)), [job]);
  const act = async (kind: "zbuduj" | "wdroz") => {
    const key = await api.siteAction(s.id, kind);
    if (!key) return;
    setJob(key);
    setBusy(true);
    setOpen(true);
  };
  const c = check === "busy" || !check ? null : check;
  return (
    <div>
      <div className="row">
        <button className="btn ghost icon" aria-label={open ? t("Collapse") : t("Expand")} onClick={() => setOpen(!open)}>{open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button>
        <span className={`dot ${check === "busy" ? "busy" : c?.ok ? "up" : c ? "bad" : ""}`} />
        <div className="meta">
          <div className="name">{s.nazwa} <BrandTag brand={s.marka} /></div>
          <div className="sub mono">{s.url.replace("https://", "")} · {check === "busy" || !c ? t("checking…") : c.ok ? t("up ({status}, {ms} ms)", { status: c.status, ms: c.ms }) : t("error {code}", { code: c.status || c.error || "" })}</div>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => api.openUrl(s.url)}><ExternalLink size={14} /> {t("Open")}</button>
          {s.zbuduj && <button className="btn" disabled={busy} onClick={() => act("zbuduj")}><Hammer size={14} /> {t("Build")}</button>}
          {s.wdroz && <button className="btn primary" disabled={busy} onClick={() => act("wdroz")}><Rocket size={14} /> {t("Deploy")}</button>}
        </div>
      </div>
      {open && (
        <div className="details">
          {s.uwaga && <p className="sub" style={{ color: "var(--warn)" }}>{s.uwaga}</p>}
          {s.cwd && <div className="sub">{t("Code:")} <button className="file mono" onClick={() => api.showInFinder(s.cwd!)}><FolderOpen size={12} /> {s.cwd}</button>{s.vercel && <> · {t("Vercel project:")} <span className="mono">{s.vercel}</span></>}</div>}
          {s.zbuduj && <div className="cmd mono">{t("Build")}: cd {s.cwd} &amp;&amp; {s.zbuduj}</div>}
          {s.wdroz && <div className="cmd mono">{t("Deploy")}: cd {s.cwd} &amp;&amp; {s.wdroz}</div>}
          <Files files={s.pliki} />
          {job && <Log id={job} />}
        </div>
      )}
    </div>
  );
}

function Sites({ cfg }: { cfg: Config }) {
  const { checks, run } = useChecks(cfg.strony);
  return (
    <>
      <div className="section" style={{ marginTop: 0 }}>
        <h2>{t("In production")}</h2>
        <button className="btn ghost" onClick={run}><RefreshCw size={13} /> {t("Check now")}</button>
      </div>
      {cfg.strony.length ? <div className="list">{cfg.strony.map((s) => <SiteRow key={s.id} s={s} check={checks[s.id]} />)}</div> : <div className="card note">{t("This project has no production sites yet. Add them in the file below (id, name, url, cwd, build, deploy, files).")}</div>}
      <p className="note" style={{ marginTop: 10 }}>{t("“Deploy” always asks you to confirm and sends the code as it is on disk now. The list:")} <button className="file mono" onClick={() => api.openPath(cfg.projekt.pliki.strony)}>{cfg.projekt.pliki.strony}</button></p>
      <div className="section"><h2>{t("External dashboards")}</h2></div>
      <div className="files">{cfg.linki.map((l) => <button key={l.url} className="btn" onClick={() => api.openUrl(l.url)}><ExternalLink size={14} /> {l.nazwa}</button>)}</div>
    </>
  );
}

/** Disk space of the project's top folders. Counted on demand, because it can take a while on a big repo. */
function DiskCard() {
  const [disk, setDisk] = useState<Disk | null>(null);
  const [busy, setBusy] = useState(false);
  const count = async () => {
    setBusy(true);
    setDisk(await api.disk());
    setBusy(false);
  };
  const size = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb} MB`);
  return (
    <>
      <div className="section"><h2>{t("Disk space")}</h2><span className="grow" />{disk && <span className="note">{t("Total {size}", { size: size(disk.razem) })}</span>}<button className="btn ghost" disabled={busy} onClick={count}><RefreshCw size={13} /> {busy ? t("Counting…") : disk ? t("Count again") : t("Count")}</button></div>
      {disk ? (
        <div className="list">
          {disk.foldery.map((f) => (
            <button key={f.nazwa} className="disk-row" title={f.nazwa} onClick={() => api.openPath(f.nazwa)}>
              <span className="mono">{f.nazwa}</span>
              <span className="funnel-bar"><i style={{ width: `${Math.max(1, (f.mb / disk.foldery[0].mb) * 100)}%` }} /></span>
              <span className="sub">{size(f.mb)}</span>
            </button>
          ))}
        </div>
      ) : <div className="card note">{t("Click “Count” to see which project folders take up the most space.")}</div>}
    </>
  );
}

function Dashboard({ cfg, go, reload }: { cfg: Config; go: (t: TabId) => void; reload: () => void }) {
  // The "connect your project" card: shown until the project has real data, or until it is hidden by hand.
  const hideKey = `podlacz:${cfg.projekt.id}`;
  const [hidden, setHidden] = useState(() => localStorage.getItem(hideKey) === "1");
  const { status, refresh } = useStatus();
  const { checks } = useChecks(cfg.strony);
  const [git, setGit] = useState<Git | null | undefined>(undefined);
  useEffect(() => {
    api.git().then(setGit);
  }, [cfg.projekt.id]);
  const up = cfg.serwery.filter((s) => status[s.id]?.up);
  const done = cfg.strony.filter((s) => checks[s.id] && checks[s.id] !== "busy");
  const bad = done.filter((s) => !(checks[s.id] as Check).ok);
  const checking = done.length < cfg.strony.length;
  const times = done.filter((s) => (checks[s.id] as Check).ok).map((s) => (checks[s.id] as Check).ms);
  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null;
  const sites = cfg.strony.length > 0;
  const today = new Date().toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
  return (
    <>
      {!isConnected(cfg) && !hidden && <Connect cfg={cfg} reload={reload} onClose={() => { localStorage.setItem(hideKey, "1"); setHidden(true); }} />}
      <section className="hero">
        {cfg.projekt.logoUrl && <img className="hero-logo" src={cfg.projekt.logoUrl} alt="" />}
        <div className="eyebrow">{cfg.projekt.nazwa} · {today}</div>
        <div className="num">{sites ? (checking ? "…" : done.length - bad.length) : up.length}<span className="of"> / {sites ? cfg.strony.length : cfg.serwery.length}</span></div>
        <div className="hero-state">
          {sites
            ? <><span className={`dot ${checking ? "busy" : bad.length ? "bad" : "up"}`} /> {checking ? t("Checking the production sites…") : bad.length ? t("Sites with an error: {n}", { n: bad.length }) : t("All production sites are up")}</>
            : <><span className={`dot ${up.length ? "up" : ""}`} /> {up.length ? t("Local servers are running") : t("No local server is running")}</>}
        </div>
        <div className="chips">
          <button className="chip" onClick={() => go("serwery")}><ServerIcon size={13} /> {t("Servers")} <b>{t("{n} of {all}", { n: up.length, all: cfg.serwery.length })}</b></button>
          {git && <button className="chip" onClick={() => go("git")}><GitBranch size={13} /> {t("Uncommitted changes")} <b>{git.changed}</b> · {t("branch")} <b>{git.branch}</b></button>}
          {git === null && <span className="chip"><GitBranch size={13} /> {t("Folder without Git")}</span>}
          {avg !== null && <span className="chip">{t("Average response time")} <b>{avg} ms</b></span>}
          <button className="chip" title={cfg.root} onClick={() => api.openPath(".")}><FolderOpen size={13} /> {t("Project folder")}</button>
        </div>
      </section>

      <div className="dash">
        <div className="dash-main">
          {sites && <div className="section"><h2>{t("Production sites")}</h2><span className="grow" /><button className="btn ghost" onClick={() => go("strony")}>{t("Sites and domains")} <ChevronRight size={13} /></button></div>}
          {sites && (
            <div className="tiles">
              {cfg.strony.map((s) => {
                const c = checks[s.id];
                const res = c && c !== "busy" ? c : null;
                return (
                  <button key={s.id} className={`tile ${res ? (res.ok ? "ink" : "bad") : ""}`} title={t("Open {url}", { url: s.url })} onClick={() => api.openUrl(s.url)}>
                    <span className="tile-top"><span>{s.nazwa}</span><span className={`dot ${!res ? "busy" : res.ok ? "up" : "bad"}`} /></span>
                    <span className="tile-num">{!res ? "…" : res.ok ? <>{res.ms}<small>ms</small></> : t("Error {code}", { code: res.status || res.error || "" })}</span>
                    <span className="tile-url mono">{s.url.replace("https://", "")}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="section"><h2>{t("Running now")}</h2><span className="grow" /><button className="btn ghost" onClick={() => go("serwery")}>{t("All servers")} <ChevronRight size={13} /></button></div>
          {up.length ? <div className="list">{up.map((s) => <ServerRow key={s.id} s={s} state={status[s.id]} refresh={refresh} />)}</div> : <div className="card note">{t("No server is running. Go to “Servers” to start one.")}</div>}
        </div>

        <aside className="dash-side">
          {git && <div className="section"><h2>{t("Latest commits")}</h2><span className="grow" /><button className="btn ghost" onClick={() => go("git")}>Git <ChevronRight size={13} /></button></div>}
          {git && (
            <div className="list">
              {git.commits.slice(0, 6).map((c) => (
                <div key={c.hash} className="commit" title={c.subject}><b>{c.subject}</b><span><span className="mono">{c.hash}</span>{c.date}</span></div>
              ))}
            </div>
          )}
          <DiskCard key={cfg.projekt.id} />
        </aside>
      </div>
    </>
  );
}

/** The project picker in the top bar: switch, add a folder as a project, rename, take off the list. */
function ProjectSwitch({ cfg, reload, onConnect }: { cfg: Config; reload: () => void; onConnect: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const go = async (id: string) => {
    setOpen(false);
    if (await api.switchProject(id)) reload();
  };
  return (
    <div className="proj">
      <button className="proj-btn" onClick={() => setOpen(!open)} title={cfg.root}>
        <ProjectLogo url={cfg.projekt.logoUrl} /> <span className="grow">{cfg.projekt.nazwa}</span> <ChevronDown size={14} />
      </button>
      {open && (
        <div className="proj-menu">
          {cfg.projekty.map((p) => (
            <button key={p.id} aria-current={p.id === cfg.projekt.id} onClick={() => go(p.id)} title={p.sciezka}>
              {p.logoUrl && <img className="plogo" src={p.logoUrl} width={16} height={16} alt="" />} {p.nazwa} {p.brak && <span style={{ color: "var(--bad)" }}>· {t("folder missing")}</span>}
            </button>
          ))}
          <div className="sep" />
          <button onClick={async () => { setOpen(false); if (await api.addProject()) reload(); }}><Plus size={14} /> {t("Add a project (choose a folder)")}</button>
          <button onClick={() => { setOpen(false); onConnect(); }}><Sparkles size={14} /> {t("Connect a project (prompt for AI)")}</button>
          <button onClick={() => { setOpen(false); setName(cfg.projekt.nazwa); }}><Pencil size={14} /> {t("Rename this project")}</button>
          {cfg.projekty.length > 1 && <button onClick={async () => { setOpen(false); if (await api.removeProject(cfg.projekt.id)) reload(); }}><Trash2 size={14} /> {t("Remove this project from the list")}</button>}
        </div>
      )}
      {name !== null && (
        <form className="proj-rename" onSubmit={async (e) => { e.preventDefault(); await api.renameProject(cfg.projekt.id, name); setName(null); reload(); }}>
          <input className="field" autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setName(null)} onKeyDown={(e) => e.key === "Escape" && setName(null)} />
        </form>
      )}
    </div>
  );
}

export function App() {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<TabId>("pulpit");
  const [theme, setTheme] = useState<"dark" | "light">(() => (localStorage.getItem("wyglad") === "dark" ? "dark" : "light"));
  const load = useCallback(() => api.config().then(setCfg, (e) => setError(String(e?.message ?? e))), []);
  useEffect(() => {
    load();
    return api.onProject(() => void load());
  }, [load]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("wyglad", theme);
  }, [theme]);

  // What the search (⌘K) pointed at: a topic name for the map, a file name for the instructions.
  const [focus, setFocus] = useState("");
  const [searching, setSearching] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [settings, setSettings] = useState(false);
  // Changing the language re-renders everything: t() reads the language set here.
  const [lang, setLang] = useState<Language>(getLanguage());
  const changeLanguage = async (next: Language) => {
    await api.setSettings({ language: next });
    setLanguage(next);
    setLang(next);
    load();
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearching((v) => !v);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const pick = (hit: Hit) => {
    setSearching(false);
    if (hit.kind === "plik" || hit.kind === "tekst") return void api.openPath(hit.key);
    setFocus(hit.key);
    setTab(hit.tab as TabId);
  };

  const current = TABS.find((t) => t.id === tab)!;
  let body: ReactNode;
  if (error) body = <div className="empty">{t("Could not read the project's data files: {error}", { error })}</div>;
  else if (!cfg) body = <div className="empty">{t("Loading…")}</div>;
  else if (tab === "pulpit") body = <Dashboard cfg={cfg} go={setTab} reload={load} />;
  else if (tab === "kalendarz") body = <Calendar project={cfg.projekt} />;
  else if (tab === "serwery") body = <Servers cfg={cfg} />;
  else if (tab === "strony") body = <Sites cfg={cfg} />;
  else if (tab === "mapa") body = <ProjectMap areas={cfg.mapa} focus={focus} file={cfg.projekt.pliki.mapa} />;
  else if (tab === "instrukcje") body = <Guides guides={cfg.instrukcje} focus={focus} dir={cfg.projekt.instrukcje} />;
  else if (tab === "notatki") body = <Notebook project={cfg.projekt} />;
  else if (tab === "sprawdzenia") body = <Checks project={cfg.projekt} />;
  else if (tab === "git") body = <GitTab project={cfg.projekt} />;
  else if (tab === "baza") body = <DatabaseTab project={cfg.projekt} />;
  else if (tab === "marketing") body = <Marketing project={cfg.projekt} />;
  else if (tab === "ai") body = <AiHub project={cfg.projekt} />;
  else if (tab === "linki") body = <LinksTab project={cfg.projekt} />;
  else body = (
    <div className="soon-page">
      <current.icon size={34} />
      <h2 style={{ marginTop: 12 }}>{t(current.label)}</h2>
      <p>{t(current.about)}</p>
      <p style={{ marginTop: 14 }}>{t("This tab is planned and will be built in a later stage.")}</p>
      {cfg.plan && <button className="btn" style={{ marginTop: 16 }} onClick={() => api.openPath(cfg.plan)}><ScrollText size={14} /> {t("Open the plan")}</button>}
    </div>
  );

  return (
    <div className="shell" key={lang}>
      <header className="top">
        <div className="brand"><Mark /><b>{cfg?.app ?? "ZXO Control Panel"}</b></div>
        {cfg && <ProjectSwitch cfg={cfg} reload={load} onConnect={() => setConnecting(true)} />}
        <span className="grow" />
        <button className="btn search-btn" onClick={() => setSearching(true)}><SearchIcon size={14} /> {t("Search")} <kbd>⌘K</kbd></button>
        <button className="btn icon" onClick={load} aria-label={t("Refresh")} title={t("Refresh: read the project's data files again")}><RefreshCw size={14} /></button>
        <button className="btn icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? t("Light theme") : t("Dark theme")} title={theme === "dark" ? t("Light theme") : t("Dark theme")}>{theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}</button>
        <button className="btn icon" onClick={() => setSettings(true)} aria-label={t("Settings")} title={t("Settings")}><SettingsIcon size={14} /></button>
      </header>
      <div className="navbar">
        <nav className="nav" aria-label={t("Tabs")}>
          {TABS.map((tab_, i) => (
            <div key={tab_.id} style={{ display: "contents" }}>
              {i > 0 && TABS[i - 1].group !== tab_.group && <div className="sep" />}
              <button title={t(tab_.label)} data-tab={tab_.label} aria-current={tab === tab_.id ? "page" : undefined} onClick={() => setTab(tab_.id)}>
                <tab_.icon size={15} /> {t(tab_.short ?? tab_.label)}
              </button>
            </div>
          ))}
        </nav>
      </div>
      <main className="content" key={`${cfg?.projekt.id}:${tab}`}>
        {tab !== "pulpit" && <div className="page-head"><h1>{t(current.label)}</h1>{current.about && <p>{t(current.about)}</p>}</div>}
        {body}
      </main>
      {connecting && cfg && (
        <div className="veil" onMouseDown={() => setConnecting(false)}>
          <div className="sheet" onMouseDown={(e) => e.stopPropagation()}><Connect cfg={cfg} reload={load} onClose={() => setConnecting(false)} /></div>
        </div>
      )}
      {settings && cfg && (
        <div className="veil" onMouseDown={() => setSettings(false)}>
          <div className="sheet narrow" onMouseDown={(e) => e.stopPropagation()}>
            <section className="connect card">
              <div className="connect-head">
                <div><div className="eyebrow">{cfg.app}</div><h2>{t("Settings")}</h2></div>
                <button className="btn ghost icon" aria-label={t("Close")} onClick={() => setSettings(false)}><X size={15} /></button>
              </div>
              <div className="set-row">
                <div><h3>{t("Language")}</h3><p>{t("The language of the whole app. Your project files stay as they are.")}</p></div>
                <div className="seg">{LANGUAGES.map((l) => <button key={l.id} aria-pressed={lang === l.id} onClick={() => changeLanguage(l.id)}>{l.name}</button>)}</div>
              </div>
              <div className="set-row">
                <div><h3>{t("Appearance")}</h3><p>{t("Light glass or dark glass.")}</p></div>
                <div className="seg">
                  <button aria-pressed={theme === "light"} onClick={() => setTheme("light")}><Sun size={13} /> {t("Light")}</button>
                  <button aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><Moon size={13} /> {t("Dark")}</button>
                </div>
              </div>
              <div className="set-row">
                <div><h3>{t("Project logo")}</h3><p>{t("Shown next to the name of “{name}” in the top bar, on the dashboard and in the menu bar panel. PNG, JPG, SVG or WebP, up to 2 MB.", { name: cfg.projekt.nazwa })}</p></div>
                <div className="set-logo">
                  <span className="set-logo-box">{cfg.projekt.logoUrl ? <img src={cfg.projekt.logoUrl} alt="" /> : <FolderOpen size={22} />}</span>
                  <button className="btn" onClick={async () => { if (await api.projectLogo(cfg.projekt.id, "pick")) load(); }}><Upload size={14} /> {t("Upload")}</button>
                  {cfg.projekt.logoUrl && <button className="btn ghost danger" onClick={async () => { if (await api.projectLogo(cfg.projekt.id, "clear")) load(); }}><Trash2 size={14} /> {t("Remove")}</button>}
                </div>
              </div>
              <div className="set-row">
                <div><h3>{t("Your data")}</h3><p>{t("The project list, settings, notes and tasks are plain files in one folder on this Mac.")}</p></div>
                <button className="btn" onClick={() => api.openSpecial("home", "")}><FolderOpen size={14} /> {t("Open folder")}</button>
              </div>
            </section>
          </div>
        </div>
      )}
      {searching && cfg && <Search cfg={cfg} tabs={TABS.filter((x) => x.ready).map((x) => ({ id: x.id, label: t(x.label) }))} onPick={pick} onClose={() => setSearching(false)} />}
    </div>
  );
}
