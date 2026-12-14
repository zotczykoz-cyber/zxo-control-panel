import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AppWindow, Check, ExternalLink, Play, Power, Square } from "lucide-react";
import { api, type TrayData } from "./api";
import { t } from "./i18n";

/** The glass panel under the menu bar icon: servers of the current project, project switch, show the window, quit. */
export function TrayPanel() {
  const [data, setData] = useState<TrayData | null>(null);
  // Bumped every time the panel opens, so the entrance animation plays again.
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const box = useRef<HTMLDivElement>(null);
  const load = useCallback(() => api.trayData().then(setData), []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 1500);
    const off = api.onTrayOpen(() => {
      setShown((n) => n + 1);
      load();
    });
    const key = (e: KeyboardEvent) => e.key === "Escape" && api.trayHide();
    window.addEventListener("keydown", key);
    return () => {
      clearInterval(timer);
      off();
      window.removeEventListener("keydown", key);
    };
  }, [load]);

  // The window is as tall as the panel.
  useLayoutEffect(() => {
    if (box.current) api.trayResize(Math.ceil(box.current.getBoundingClientRect().height));
  }, [data, shown]);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusy((b) => ({ ...b, [id]: true }));
    await fn();
    await load();
    setTimeout(() => setBusy((b) => ({ ...b, [id]: false })), 1200);
  };

  if (!data) return <div ref={box} className="tp"><p className="tp-empty">{t("Loading…")}</p></div>;
  const up = data.serwery.filter((s) => s.up).length;
  return (
    <div ref={box} className="tp" key={shown}>
      <header className="tp-head">
        <div>
          <div className="eyebrow tp-project">{data.logoUrl && <img className="plogo" src={data.logoUrl} width={16} height={16} alt="" />}{data.projekt}</div>
          <div className="tp-num">{up}<span> / {data.serwery.length}</span></div>
          <div className="tp-sub">{up ? t("servers running") : t("no server is running")}</div>
        </div>
        <button className="btn primary" onClick={() => api.trayMain()}><AppWindow size={14} /> {t("Open")}</button>
      </header>

      {data.serwery.length > 0 && (
        <div className="tp-list">
          {data.serwery.map((s) => {
            const starting = !s.up && (s.ours || busy[s.id]);
            return (
              <div key={s.id} className={`tp-row ${s.up ? "on" : ""}`}>
                <span className={`dot ${s.up ? "up" : starting ? "busy" : ""}`} />
                <span className="tp-name"><b>{s.nazwa}</b><small>{s.up ? t("running · port {port}", { port: s.port }) : starting ? t("starting…") : t("port {port}", { port: s.port })}</small></span>
                {s.up && <button className="tp-act" aria-label={t("Open {name} in the browser", { name: s.nazwa })} title={t("Open in the browser")} onClick={() => api.openUrl(s.url)}><ExternalLink size={14} /></button>}
                {s.mozna && (s.up || starting
                  ? s.ours && <button className="tp-act stop" aria-label={t("Stop {name}", { name: s.nazwa })} title={t("Stop")} onClick={() => act(s.id, () => api.stopServer(s.id))}><Square size={12} /></button>
                  : <button className="tp-act go" aria-label={t("Start {name}", { name: s.nazwa })} title={t("Start")} onClick={() => act(s.id, () => api.startServer(s.id))}><Play size={13} /></button>)}
              </div>
            );
          })}
        </div>
      )}
      {!data.serwery.length && <p className="tp-empty">{t("This project has no servers yet.")}</p>}

      {data.projekty.length > 1 && (
        <div className="tp-projects">
          {data.projekty.map((p) => (
            <button key={p.id} aria-pressed={p.id === data.aktywny} onClick={() => api.traySwitch(p.id).then(load)}>{p.id === data.aktywny && <Check size={12} />} {p.nazwa}</button>
          ))}
        </div>
      )}

      <footer className="tp-foot">
        <span>ZXO Control Panel</span>
        <button className="btn ghost" onClick={() => api.trayQuit()}><Power size={13} /> {t("Quit")}</button>
      </footer>
    </div>
  );
}
