/** A colour label (`marka` in the data files): any short text. Its colour is picked from the name. */
export type Brand = string;

export type Server = { id: string; nazwa: string; marka?: Brand; port: number; cwd?: string; start?: string; stop?: string; url: string; opis: string; pliki: string[]; tylkoPodglad?: boolean };
export type Site = { id: string; nazwa: string; marka?: Brand; url: string; cwd?: string; zbuduj: string; wdroz: string; uwaga?: string; vercel?: string; pliki: string[] };
export type Link = { nazwa: string; url: string };
export type Topic = { nazwa: string; opis: string; pliki: string[]; brak: string[] };
export type Area = { nazwa: string; marka?: Brand; tematy: Topic[] };
export type Block = { type: "h" | "p" | "li"; text: string } | { type: "cmd"; run: boolean; cwd: string; code: string; index: number };
export type Guide = { file: string; tytul: string; grupa: string; opis: string; blocks: Block[]; files: string[] };
export type Project = { id: string; nazwa: string; sciezka: string; dane: string; instrukcje: string; brak?: boolean; logoUrl?: string; pliki: Record<string, string> };
export type Language = "en" | "pl" | "es" | "fr";
export type AiTool = "claude" | "codex" | "gemini";
export type AiTools = Record<AiTool, { nazwa: string; jest: boolean; zapisy: boolean; wznawianie: boolean }>;
export type AiSession = { id: string; tytul: string; at: number };
export type MapGraphData = { edges: { from: string; to: string }[]; folders: string[] };
export type Note = { id: string; title: string; preview: string; at: number };
export type Task = { id: string; text: string; done: boolean };
export type Scope = "projekt" | "ogolne";
export type LogView = { id: string; nazwa: string; plik: string; opis?: string; brak?: boolean; razem: number; d7: number; d30: number; dni: number[]; kolumny: string[]; ostatnie: string[][] };
export type Marketing = { has: boolean; konta: SocialAccount[]; dzis?: string; dzienniki: LogView[]; lejek: { nazwa: string; liczba: number }[]; kalendarz: { zrodlo: string; data: string; nazwa: string; folder: string; pliki: number }[]; dokumenty: { nazwa: string; plik: string; jest: boolean }[] };
export type TextHit = { plik: string; linia: number; tekst: string };
export type Disk = { razem: number; foldery: { nazwa: string; mb: number }[] };
export type CheckDef = { id: string; nazwa: string; grupa?: string; cwd?: string; polecenie: string; opis?: string };
export type DbAction = { id: string; nazwa: string; opis?: string; cwd?: string; polecenie: string; grozne?: boolean; grupa?: string };
export type FileRow = { nazwa: string; plik: string; at: number };
export type Dev = { sprawdzenia: CheckDef[]; baza: { has: boolean; opis: string; akcje: DbAction[]; migracje: string; kopie: string; migracjeLista: FileRow[]; migracjeRazem: number; kopieLista: FileRow[]; linki?: { nazwa: string; url: string }[] } };
export type GitFile = { code: string; plik: string; stan: string };
export type GitState = { web: string; empty: boolean; branch: string; files: GitFile[]; ahead: number; behind: number; upstream: boolean; remote: string; commits: { hash: string; date: string; author: string; subject: string }[] };
export type Shortcut = { id: string; nazwa: string; opis: string; tekst: string };
export type ShortcutKind = "claude" | "codex" | "gemini" | "chatgpt";
export type UsageRow = { tool: AiTool; day: string; model: string; project: string; we: number; wy: number; zapis: number; odczyt: number; n: number };
export type Price = { we: number; wy: number; zapis: number; odczyt: number };
export type Usage = { rows: UsageRow[]; prices: Record<string, Price>; at: number };
export type ClaudeInfo = { plan: string; tier: string; tasks: { id: string; opis: string }[]; memory: boolean; prices: boolean };
export type LinkGroup = { nazwa: string; linki: { nazwa: string; url: string; opis?: string }[] };
export type Links = { projekt: LinkGroup[]; konta: { nazwa: string; plik: string; opis?: string; jest: boolean }[]; ogolne: LinkGroup[] };
export type Config = { jezyk: Language; app: string; root: string; projekt: Project; projekty: Project[]; plan: string; serwery: Server[]; strony: Site[]; linki: Link[]; mapa: Area[]; instrukcje: Guide[] };
export type Status = Record<string, { up: boolean; ours: boolean }>;
export type Check = { ok: boolean; status: number; ms: number; error?: string };
export type Git = { branch: string; changed: number; commits: { hash: string; date: string; subject: string }[] };

type Api = {
  config(): Promise<Config>;
  serversStatus(): Promise<Status>;
  startServer(id: string): Promise<boolean>;
  stopServer(id: string): Promise<boolean>;
  logs(id: string): Promise<string[]>;
  checkSite(url: string): Promise<Check>;
  siteAction(id: string, kind: "zbuduj" | "wdroz"): Promise<string | false>;
  switchProject(id: string): Promise<boolean>;
  addProject(): Promise<string | false>;
  renameProject(id: string, name: string): Promise<boolean>;
  removeProject(id: string): Promise<boolean>;
  marketing(): Promise<Marketing>;
  searchText(q: string): Promise<TextHit[]>;
  disk(): Promise<Disk>;
  onProject(fn: () => void): () => void;
  dev(): Promise<Dev>;
  runCheck(id: string): Promise<string | false>;
  runDb(id: string): Promise<string | false>;
  gitStatus(): Promise<GitState | null>;
  gitDiff(file: string, fresh: boolean): Promise<string>;
  gitCommit(message: string, files: string[]): Promise<{ ok: boolean; out?: string; err?: string }>;
  gitPush(): Promise<string | false>;
  gitPull(): Promise<string | false>;
  shortcuts(kind: ShortcutKind): Promise<Record<Scope, Shortcut[]>>;
  saveShortcuts(kind: ShortcutKind, scope: Scope, list: Shortcut[]): Promise<boolean>;
  runClaude(text: string): Promise<{ ok: boolean; error?: string }>;
  claudeInfo(): Promise<ClaudeInfo>;
  openSpecial(kind: "home" | "task" | "memory", name?: string): Promise<string | null>;
  usage(): Promise<Usage>;
  links(): Promise<Links>;
  onUsageProgress(fn: (p: { done: number; all: number }) => void): () => void;
  notes(scope: Scope): Promise<Note[]>;
  readNote(scope: Scope, id: string): Promise<string>;
  writeNote(scope: Scope, id: string, text: string): Promise<boolean>;
  createNote(scope: Scope): Promise<string>;
  trashNote(scope: Scope, id: string): Promise<boolean>;
  notesFolder(scope: Scope): Promise<string>;
  tasks(scope: Scope): Promise<Task[]>;
  setTasks(scope: Scope, tasks: Task[]): Promise<boolean>;
  runGuide(file: string, index: number): Promise<string | false>;
  copy(text: string): Promise<void>;
  git(): Promise<Git | null>;
  openUrl(url: string): Promise<void>;
  openPath(rel: string): Promise<string>;
  showInFinder(rel: string): Promise<void>;
  onLog(fn: (p: { id: string }) => void): () => void;
  onChanged(fn: (p: { id: string; code?: number | null }) => void): () => void;
  settings(): Promise<Settings>;
  setSettings(patch: Partial<Settings>): Promise<Settings>;
  projectLogo(id: string, action: "pick" | "clear"): Promise<boolean>;
  mapGraph(): Promise<MapGraphData>;
  gitInit(): Promise<{ ok: boolean; err: string }>;
  gitRemote(url: string): Promise<{ ok: boolean; err: string }>;
  aiTools(): Promise<AiTools>;
  aiSessions(tool: AiTool): Promise<AiSession[]>;
  aiRun(tool: AiTool, text: string): Promise<{ ok: boolean; error?: string }>;
  aiResume(tool: AiTool, id: string): Promise<{ ok: boolean; error?: string }>;
  dataFormat(): Promise<string>;
  chatgptUsage(): Promise<ChatGptUsage | null>;
  chatgptImport(): Promise<ChatGptUsage | null>;
  saveAccounts(list: SocialAccount[]): Promise<SocialAccount[]>;
  githubStats(handle: string): Promise<{ ok: true; followers: number; repos: number; stars: number } | { ok: false; error: string }>;
  calendar(from: string, to: string): Promise<CalItem[]>;
  saveEvents(op: { upsert?: CalEvent; remove?: string }): Promise<CalEvent[]>;
  trayData(): Promise<TrayData>;
  traySwitch(id: string): Promise<boolean>;
  trayMain(): Promise<void>;
  trayHide(): Promise<void>;
  trayQuit(): Promise<void>;
  trayResize(height: number): Promise<void>;
  onTrayOpen(fn: () => void): () => void;
};

/** What the panel under the menu bar icon shows. */
export type TrayData = {
  projekt: string;
  logoUrl: string;
  aktywny: string;
  projekty: { id: string; nazwa: string }[];
  serwery: { id: string; nazwa: string; port: number; url: string; up: boolean; ours: boolean; mozna: boolean }[];
};

declare global {
  interface Window {
    centrum: Api;
  }
}

export const api = window.centrum;

export type Settings = { language: Language; chatgptPlan: "" | "free" | "plus" | "pro" | "business" | "enterprise" | "edu" };
export type Platform = "instagram" | "youtube" | "tiktok" | "linkedin" | "github" | "x";
export type SocialAccount = { id: string; platform: Platform; handle: string; history: { date: string; followers: number }[] };
export type ChatGptUsage = { importedAt: number; conversations: number; sent: number; first: string; last: string; days: Record<string, { sent: number; convs: number }>; models: Record<string, number>; recent: AiSession[] };
export type CalEvent = { id: string; date: string; time: string; title: string; kind: "meeting" | "plan" | "deadline" | "other"; details: string };
export type CalLayer = "meetings" | "plans" | "posts" | "logs" | "commits" | "sessions";
export type CalItem = { id: string; layer: CalLayer; date: string; time?: string; title: string; sub?: string; count?: number; path?: string; event?: CalEvent; tool?: AiTool; session?: string };
