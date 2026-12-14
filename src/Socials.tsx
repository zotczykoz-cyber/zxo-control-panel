import { useState } from "react";
import { BarChart3, Check, ExternalLink, Github, Instagram, Linkedin, Music2, Plus, RefreshCw, Trash2, Twitter, Youtube, type LucideIcon } from "lucide-react";
import { api, type Platform, type SocialAccount } from "./api";
import { t } from "./i18n";

// The project's own public profiles. The app keeps the name of each account (never a login), opens the profile and
// the platform's own statistics page, and keeps follower counts the person writes down, so growth shows over time.
// GitHub publishes its numbers openly: "Fetch" reads them when the person presses it.

const PLATFORMS: { id: Platform; name: string; icon: LucideIcon; profile: (h: string) => string; stats: (h: string) => string; hint: string }[] = [
  { id: "instagram", name: "Instagram", icon: Instagram, profile: (h) => `https://www.instagram.com/${h}/`, stats: () => "https://business.facebook.com/latest/insights/", hint: "name" },
  { id: "youtube", name: "YouTube", icon: Youtube, profile: (h) => `https://www.youtube.com/@${h}`, stats: () => "https://studio.youtube.com/", hint: "name" },
  { id: "tiktok", name: "TikTok", icon: Music2, profile: (h) => `https://www.tiktok.com/@${h}`, stats: () => "https://www.tiktok.com/tiktokstudio", hint: "name" },
  { id: "linkedin", name: "LinkedIn", icon: Linkedin, profile: (h) => `https://www.linkedin.com/in/${h}/`, stats: () => "https://www.linkedin.com/dashboard/", hint: "profile address" },
  { id: "github", name: "GitHub", icon: Github, profile: (h) => `https://github.com/${h}`, stats: (h) => `https://github.com/${h}?tab=repositories`, hint: "user name" },
  { id: "x", name: "X", icon: Twitter, profile: (h) => `https://x.com/${h}`, stats: () => "https://x.com/i/account_analytics", hint: "name" },
];
const byId = Object.fromEntries(PLATFORMS.map((p) => [p.id, p])) as Record<Platform, (typeof PLATFORMS)[number]>;
/** A pasted address is used as it is; a bare name becomes the platform's profile address. */
const profileUrl = (a: SocialAccount) => (/^https:\/\//.test(a.handle) ? a.handle : byId[a.platform].profile(a.handle));
const shown = (a: SocialAccount) => (/^https:\/\//.test(a.handle) ? a.handle.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "") : `@${a.handle}`);
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function Account({ a, onSave, onRemove }: { a: SocialAccount; onSave: (next: SocialAccount) => void; onRemove: () => void }) {
  const p = byId[a.platform];
  const [count, setCount] = useState("");
  const [note, setNote] = useState("");
  const [sure, setSure] = useState(false);
  const last = a.history[a.history.length - 1];
  const before = a.history[a.history.length - 2];
  const diff = last && before ? last.followers - before.followers : 0;
  const record = (followers: number) => onSave({ ...a, history: [...a.history.filter((h) => h.date !== today()), { date: today(), followers }] });
  const fetchGithub = async () => {
    setNote(t("Reading…"));
    const res = await api.githubStats(a.handle);
    if (!res.ok) return setNote(res.error);
    record(res.followers);
    setNote(t("Public repositories: {repos} · stars: {stars}", { repos: res.repos, stars: res.stars }));
  };
  const top = Math.max(1, ...a.history.slice(-24).map((h) => h.followers));
  return (
    <div className="social">
      <div className="social-head">
        <span className="social-icon"><p.icon size={17} /></span>
        <span className="meta"><b>{p.name}</b><small title={a.handle}>{shown(a)}</small></span>
        <button className={`btn ghost icon ${sure ? "danger" : ""}`} aria-label={t("Delete")} title={sure ? t("Click again to delete") : t("Delete")} onClick={() => (sure ? onRemove() : setSure(true))} onBlur={() => setSure(false)}><Trash2 size={13} /></button>
      </div>
      <div className="social-num">
        <b>{last ? last.followers.toLocaleString() : "—"}</b>
        <span className="note">{last ? t("followers on {date}", { date: `${last.date.slice(8)}.${last.date.slice(5, 7)}` }) : t("No numbers yet")}</span>
        {diff !== 0 && <span className={diff > 0 ? "up" : "down"}>{diff > 0 ? "+" : ""}{diff}</span>}
      </div>
      {a.history.length > 1 && <div className="spark" style={{ width: "100%" }} title={t("Followers over time")}>{a.history.slice(-24).map((h) => <i key={h.date} style={{ height: `${Math.max(8, (h.followers / top) * 100)}%` }} />)}</div>}
      <form className="social-actions" onSubmit={(e) => { e.preventDefault(); const n = Number(count.replace(/\s/g, "")); if (Number.isFinite(n) && n >= 0) { record(Math.round(n)); setCount(""); } }}>
        <input className="field" style={{ width: 130, height: 32 }} inputMode="numeric" placeholder={t("Followers today")} value={count} onChange={(e) => setCount(e.target.value)} />
        <button className="btn" disabled={!count.trim()}><Check size={13} /> {t("Save")}</button>
        {a.platform === "github" && <button type="button" className="btn" onClick={fetchGithub}><RefreshCw size={13} /> {t("Fetch")}</button>}
      </form>
      <div className="social-actions">
        <button className="btn" onClick={() => api.openUrl(profileUrl(a))}><ExternalLink size={13} /> {t("Profile")}</button>
        <button className="btn" onClick={() => api.openUrl(p.stats(a.handle))}><BarChart3 size={13} /> {t("Statistics")}</button>
      </div>
      {note && <p className="note">{note}</p>}
    </div>
  );
}

export function Socials({ accounts, onChange }: { accounts: SocialAccount[]; onChange: (list: SocialAccount[]) => void }) {
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [handle, setHandle] = useState("");
  const save = async (list: SocialAccount[]) => onChange(await api.saveAccounts(list));
  const add = () => {
    const h = handle.trim().replace(/^@/, "");
    if (!h) return;
    let id = platform;
    while (accounts.some((a) => a.id === id)) id = `${id}-2` as Platform;
    save([...accounts, { id, platform, handle: h, history: [] }]);
    setHandle("");
  };
  return (
    <>
      <div className="section" style={{ marginTop: 0 }}><h2>{t("Accounts")}</h2></div>
      {accounts.length > 0 && (
        <div className="socials">
          {accounts.map((a) => <Account key={a.id} a={a} onSave={(next) => save(accounts.map((x) => (x.id === a.id ? next : x)))} onRemove={() => save(accounts.filter((x) => x.id !== a.id))} />)}
        </div>
      )}
      <form className="card social-add" style={{ marginTop: accounts.length ? 10 : 0 }} onSubmit={(e) => { e.preventDefault(); add(); }}>
        <select className="field" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)} aria-label={t("Platform")}>
          {PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input className="field" placeholder={t("Account {hint} or address", { hint: t(byId[platform].hint) })} value={handle} onChange={(e) => setHandle(e.target.value)} />
        <button className="btn primary" disabled={!handle.trim()}><Plus size={14} /> {t("Add the account")}</button>
        <span className="note" style={{ flex: "1 1 260px" }}>{t("Only the public profile is stored, never a password. Numbers are written down by you; GitHub numbers can be fetched.")}</span>
      </form>
    </>
  );
}
