import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, FileText, FolderOpen, Pencil } from "lucide-react";
import { api, type Marketing as Data, type Project } from "./api";
import { t } from "./i18n";
import { Socials } from "./Socials";

const nice = (day: string) => `${day.slice(8)}.${day.slice(5, 7)}`;

/** Marketing and sales: funnel numbers, publication calendar and logs, all read from the project's own files. */
export function Marketing({ project }: { project: Project }) {
  const [data, setData] = useState<Data | null>(null);
  const [open, setOpen] = useState("");
  useEffect(() => {
    api.marketing().then(setData);
  }, [project.id]);
  if (!data) return <div className="empty">{t("Loading…")}</div>;
  const accounts = <Socials accounts={data.konta} onChange={() => api.marketing().then(setData)} />;
  if (!data.has) return <>{accounts}<div className="card note" style={{ marginTop: 18 }}>{t("This project has no marketing description. Create the file {file} with the fields: logs (CSV files with the date in the first column), funnel, calendar (folders whose subfolders start with a date), documents.", { file: project.pliki.marketing })}</div></>;

  const max = Math.max(1, ...data.lejek.map((l) => l.liczba));
  const today = data.dzis ?? "";
  const ahead = data.kalendarz.filter((k) => k.data >= today).reverse();
  const past = data.kalendarz.filter((k) => k.data < today).slice(0, 10);
  const entry = (k: Data["kalendarz"][number]) => (
    <button key={k.folder} className="row cal" onClick={() => api.openPath(k.folder)} title={t("Open the folder with the materials")}>
      <span className="cal-day">{nice(k.data)}</span>
      <span className="meta"><span className="name">{k.nazwa}</span><br /><span className="sub">{k.zrodlo} · {t("Files: {n}", { n: k.pliki })}</span></span>
      <FolderOpen size={14} color="var(--muted)" />
    </button>
  );

  return (
    <>
      {accounts}
      <div className="section"><h2>{t("Sales and posts")}</h2></div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        {data.dokumenty.filter((d) => d.jest).map((d) => <button key={d.plik} className="btn" onClick={() => api.openPath(d.plik)}><FileText size={13} /> {d.nazwa}</button>)}
        <span style={{ flex: 1 }} />
        <button className="btn ghost" onClick={() => api.openPath(project.pliki.marketing)}><Pencil size={13} /> {t("Edit")}</button>
      </div>

      <div className="grid cols-2" style={{ marginTop: 14, alignItems: "start" }}>
        <div className="card">
          <h3>{t("Funnel: numbers since the start")}</h3>
          <div className="funnel">
            {data.lejek.map((l) => (
              <div key={l.nazwa} className="funnel-row">
                <span className="funnel-name">{l.nazwa}</span>
                <span className="funnel-bar"><i style={{ width: `${Math.max(1.5, (l.liczba / max) * 100)}%` }} /></span>
                <b>{l.liczba}</b>
              </div>
            ))}
          </div>
          <p className="note" style={{ marginTop: 10 }}>{t("Counted from the logs in the repository, so only what was written down in them.")}</p>
        </div>
        <div className="list">
          <div className="card-head">{t("Posts: planned and recent")}</div>
          {ahead.length > 0 && <div className="cal-label">{t("From today")}</div>}
          {ahead.map(entry)}
          {past.length > 0 && <div className="cal-label">{t("Earlier")}</div>}
          {past.map(entry)}
          {!data.kalendarz.length && <div className="note" style={{ padding: 12 }}>{t("No folders with a date in the name.")}</div>}
          <p className="note" style={{ padding: "8px 12px" }}>{t("The date comes from the name of the folder with the materials. What is really scheduled is shown in Business Suite and on LinkedIn.")}</p>
        </div>
      </div>

      <div className="section"><h2>{t("Logs")}</h2></div>
      <div className="list">
        {data.dzienniki.map((d) => {
          const top = Math.max(1, ...d.dni);
          return (
            <div key={d.id}>
              <div className="row">
                <button className="btn ghost icon" aria-label={t("Show the latest entries")} onClick={() => setOpen(open === d.id ? "" : d.id)}>{open === d.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button>
                <div className="meta"><div className="name">{d.nazwa}</div><div className="sub">{d.brak ? <span style={{ color: "var(--bad)" }}>{t("The file {file} is missing", { file: d.plik })}</span> : t("{all} in total · {d7} in 7 days · {d30} in 30 days", { all: d.razem, d7: d.d7, d30: d.d30 })}</div></div>
                <div className="spark" title={t("Last 30 days")}>{d.dni.map((n, i) => <i key={i} style={{ height: `${Math.max(6, (n / top) * 100)}%`, opacity: n ? 1 : 0.2 }} />)}</div>
                <button className="btn ghost icon" aria-label={t("Open the file")} onClick={() => api.openPath(d.plik)}><FileText size={13} /></button>
              </div>
              {open === d.id && (
                <div className="details" style={{ paddingLeft: 14 }}>
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr>{d.kolumny.map((k) => <th key={k}>{k}</th>)}</tr></thead>
                      <tbody>{d.ostatnie.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
                    </table>
                  </div>
                  <p className="note">{t("Latest entries: {n}. The whole log: the file icon on the right.", { n: d.ostatnie.length })}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
