import { useCallback, useEffect, useRef, useState } from "react";
import { FolderOpen, Plus, Trash2, X } from "lucide-react";
import { api, type Note, type Project, type Scope, type Task } from "./api";
import { locale, t } from "./i18n";

const when = (ms: number) => new Date(ms).toLocaleString(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Tasks of one scope: a checklist saved to zadania.json after every change. */
function Tasks({ scope, tag }: { scope: Scope; tag: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [text, setText] = useState("");
  useEffect(() => {
    api.tasks(scope).then(setTasks);
  }, [scope, tag]);
  const save = (next: Task[]) => {
    setTasks(next);
    api.setTasks(scope, next);
  };
  const open = tasks.filter((task) => !task.done).length;
  return (
    <div className="list tasks">
      <div className="card-head"><span className="grow">{t("Tasks")}</span><span className="sub" style={{ fontWeight: 400, color: "var(--muted)" }}>{t("{n} to do", { n: open })}</span></div>
      <form className="task-add" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; save([{ id: Date.now().toString(36), text: text.trim(), done: false }, ...tasks]); setText(""); }}>
        <input className="field" placeholder={t("New task, then Enter")} value={text} onChange={(e) => setText(e.target.value)} />
      </form>
      {[...tasks].sort((a, b) => Number(a.done) - Number(b.done)).map((task) => (
        <label key={task.id} className={`task ${task.done ? "done" : ""}`}>
          <input type="checkbox" checked={task.done} onChange={() => save(tasks.map((x) => (x.id === task.id ? { ...x, done: !x.done } : x)))} />
          <span>{task.text}</span>
          <button type="button" aria-label={t("Delete the task")} onClick={(e) => { e.preventDefault(); save(tasks.filter((x) => x.id !== task.id)); }}><X size={14} /></button>
        </label>
      ))}
    </div>
  );
}

/**
 * Notebook: notes and tasks, either of the current project or general (shared by all projects).
 * Notes are plain .md files in the app's own folder in Documents (notatki/); the first line is the title. Saved while typing.
 */
export function Notebook({ project }: { project: Project }) {
  const [scope, setScope] = useState<Scope>("projekt");
  const [notes, setNotes] = useState<Note[]>([]);
  const [id, setId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{ scope: Scope; id: string; text: string } | null>(null);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const p = pending.current;
    pending.current = null;
    if (p) await api.writeNote(p.scope, p.id, p.text);
    setSaved(true);
  }, []);

  const list = useCallback(async (s: Scope) => {
    const all = await api.notes(s);
    setNotes(all);
    return all;
  }, []);

  const open = useCallback(async (s: Scope, noteId: string | null) => {
    await flush();
    setId(noteId);
    setText(noteId ? await api.readNote(s, noteId) : "");
  }, [flush]);

  useEffect(() => {
    list(scope).then((all) => open(scope, all[0]?.id ?? null));
  }, [scope, project.id, list, open]);
  // Nothing typed is lost when the tab or the project changes.
  useEffect(() => () => void flush(), [flush]);

  const type = (value: string) => {
    if (!id) return;
    setText(value);
    setSaved(false);
    pending.current = { scope, id, text: value };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      await flush();
      list(scope);
    }, 600);
  };

  const create = async () => {
    await flush();
    const noteId = await api.createNote(scope);
    await list(scope);
    setId(noteId);
    setText("");
  };

  const remove = async () => {
    if (!id) return;
    await flush();
    await api.trashNote(scope, id);
    const all = await list(scope);
    open(scope, all[0]?.id ?? null);
  };

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <div className="seg">
          <button aria-pressed={scope === "projekt"} onClick={() => setScope("projekt")}>{t("Project: {name}", { name: project.nazwa })}</button>
          <button aria-pressed={scope === "ogolne"} onClick={() => setScope("ogolne")}>{t("General")}</button>
        </div>
        <span className="note">{scope === "ogolne" ? t("Shared by all projects.") : t("Only for this project.")}</span>
        <span style={{ flex: 1 }} />
        <button className="btn ghost" onClick={() => api.notesFolder(scope)}><FolderOpen size={14} /> {t("Notes folder")}</button>
      </div>
      <div className="nb">
        <div className="nb-side">
          <Tasks scope={scope} tag={project.id} />
          <div className="list nb-list">
            <div className="card-head"><span className="grow">{t("Notes")}</span><button className="btn" onClick={create}><Plus size={14} /> {t("New")}</button></div>
            {notes.map((n) => (
              <button key={n.id} className="nb-item" aria-current={n.id === id} onClick={() => open(scope, n.id)}>
                <b>{n.id === id ? text.split("\n")[0].replace(/^#+\s*/, "") || t("Untitled") : n.title}</b>
                <span>{when(n.at)}{n.preview ? ` · ${n.preview}` : ""}</span>
              </button>
            ))}
            {!notes.length && <div className="note" style={{ padding: 14 }}>{t("No notes yet. Click “New”.")}</div>}
          </div>
        </div>
        <div className="nb-edit">
          {id ? (
            <>
              <div className="nb-bar"><span className="grow">{t("The first line is the title.")} {saved ? t("Saved.") : t("Saving…")}</span><button className="btn ghost" onClick={remove}><Trash2 size={13} /> {t("Move to Trash")}</button></div>
              <textarea value={text} onChange={(e) => type(e.target.value)} placeholder={t("Write here…")} autoFocus spellCheck={false} />
            </>
          ) : (
            <div className="empty">{t("Pick a note from the list or click “New”.")}</div>
          )}
        </div>
      </div>
    </>
  );
}
