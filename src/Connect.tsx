import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronRight, Copy, FolderPlus, Play, RefreshCw, X } from "lucide-react";
import { api, type Config, type Project } from "./api";
import { t } from "./i18n";

/**
 * The exact text a person pastes into Claude Code, Codex, Gemini or ChatGPT opened in their project: a short task,
 * then the whole data format (electron/data-format.md, with the project's folders filled in by the main process).
 * It is always in English, the language assistants follow best, and asks for texts in the project's own language.
 */
export function connectPrompt(format: string) {
  return `Connect this project to the ZXO Control Panel app.

Your job: get to know this project and fill the files described below with real data, so that I have the whole project in front of me. Follow the format and the rules exactly. Ask me about anything you cannot find in the files.

${format}`;
}

/** True once the project has more than the starter files written when a folder is added. */
export function isConnected(cfg: Config) {
  const topics = cfg.mapa.reduce((n, a) => n + a.tematy.length, 0);
  return cfg.strony.length > 0 || topics > 1 || cfg.instrukcje.length > 1;
}

/** Three steps: pick your folder, paste the prompt into your assistant, refresh. Shown on the dashboard of a new project and from the project menu. */
export function Connect({ cfg, reload, onClose }: { cfg: Config; reload: () => void; onClose?: () => void }) {
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState("");
  useEffect(() => {
    api.dataFormat().then(setFormat);
  }, [cfg.projekt.id]);
  const text = connectPrompt(format);
  const copy = async () => {
    await api.copy(text);
    setNote(t("Copied. Paste the prompt into an assistant opened in this project's folder."));
  };
  const run = async (tool: "claude" | "codex" | "gemini", name: string) => {
    const res = await api.aiRun(tool, text);
    if (res.ok) return setNote(t("Opening Terminal with {tool} in the project folder.", { tool: name }));
    await api.copy(text);
    setNote(t("Terminal could not be opened. The prompt is copied; paste it by hand."));
  };
  return (
    <section className="connect card">
      <div className="connect-head">
        <div>
          <div className="eyebrow">{t("First steps")}</div>
          <h2>{t("Connect your project")}</h2>
          <p>{t("An AI assistant reads your project and fills the files this app works from. After three steps every tab shows your project.")}</p>
        </div>
        {onClose && <button className="btn ghost icon" aria-label={t("Close")} title={t("Close")} onClick={onClose}><X size={15} /></button>}
      </div>
      <div className="steps">
        <div className="step">
          <span className="step-n">1</span>
          <h3>{t("Choose the project folder")}</h3>
          <p>{t("The open project is “{name}”. If that is not the one, add your folder.", { name: cfg.projekt.nazwa })}</p>
          <div className="files"><button className="btn" onClick={async () => { if (await api.addProject()) reload(); }}><FolderPlus size={14} /> {t("Add a project")}</button></div>
        </div>
        <div className="step">
          <span className="step-n">2</span>
          <h3>{t("Give the prompt to an assistant")}</h3>
          <p>{t("Open Claude Code, Codex, Gemini or ChatGPT in the project folder and paste the prompt. The assistant writes the files in")} <span className="mono">{cfg.projekt.dane}</span>.</p>
          <div className="files">
            <button className="btn primary" onClick={copy}><Copy size={14} /> {t("Copy the prompt")}</button>
            <button className="btn" onClick={() => run("claude", "Claude Code")}><Play size={13} /> Claude</button>
            <button className="btn" onClick={() => run("codex", "Codex")}><Play size={13} /> Codex</button>
            <button className="btn" onClick={() => run("gemini", "Gemini CLI")}><Play size={13} /> Gemini</button>
          </div>
        </div>
        <div className="step">
          <span className="step-n">3</span>
          <h3>{t("Refresh")}</h3>
          <p>{t("When the assistant has finished, read the files again. You can correct any of them by hand later.")}</p>
          <div className="files"><button className="btn" onClick={reload}><RefreshCw size={14} /> {t("Refresh")}</button></div>
        </div>
      </div>
      {note && <p className="connect-note"><Check size={14} /> {note}</p>}
      <button className="btn ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />} {open ? t("Hide the prompt") : t("Show the prompt")}</button>
      {open && <pre className="prompt-box mono">{text}</pre>}
      <p className="note">{t("The assistant is told not to write passwords and not to change your code. Deploys, pushes, database actions and guide commands always ask you first anyway.")}</p>
    </section>
  );
}
