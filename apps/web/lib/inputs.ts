/**
 * Everything the user can drop in the single upload zone, sorted out locally:
 * - claude.ai: conversations-000.zip (or .dms, or a bare conversations.json)
 * - the export email's manifest JSON (only holds download links)
 * - Claude Code: the ~/.claude/projects folder (its .jsonl session logs)
 * Nothing here reads chat content; manifests are parsed only for their links.
 */

export type Picked = { file: File; path: string };

export type ExportLink = { filename: string; url: string };

export type Sorted = {
  claudeAi: File[];
  claudeCode: File[];
  /** Conversations download links found in a manifest JSON. */
  links: ExportLink[];
  /** Other files of the claude.ai export that we don't read. */
  otherExportZips: string[];
};

const OTHER_EXPORT = /^(light_metadata|projects|memories|design_chats|frames)-\d+\.(zip|dms)$/i;
const CONVERSATIONS_ZIP = /\.(zip|dms)$/i;
const MANIFEST_MAX_BYTES = 1_000_000;

/** Only links to claude.ai over https are shown (the manifest is a user file, so treat it as untrusted). */
function safeExportUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const u = new URL(raw);
    const okHost = u.hostname === 'claude.ai' || u.hostname.endsWith('.claude.ai');
    return u.protocol === 'https:' && okHost ? u.toString() : null;
  } catch {
    return null;
  }
}

async function readManifest(file: File): Promise<ExportLink[] | null> {
  if (file.size > MANIFEST_MAX_BYTES) return null;
  try {
    const data = JSON.parse(await file.text()) as { data_files?: unknown };
    if (!Array.isArray(data.data_files)) return null;
    const links: ExportLink[] = [];
    for (const f of data.data_files as Record<string, unknown>[]) {
      if (f?.category !== 'conversations') continue;
      const url = safeExportUrl(f.export_url);
      if (url) links.push({ filename: typeof f.filename === 'string' ? f.filename : 'conversations.zip', url });
    }
    return links;
  } catch {
    return null;
  }
}

export async function sortInputs(picked: Picked[]): Promise<Sorted> {
  const out: Sorted = { claudeAi: [], claudeCode: [], links: [], otherExportZips: [] };
  const jsonl = picked.filter((p) => /\.jsonl$/i.test(p.file.name));
  // Inside a whole ~/.claude folder, only projects/ holds session logs.
  const inProjects = jsonl.filter((p) => /(^|\/)projects\//.test(p.path));
  out.claudeCode = (inProjects.length ? inProjects : jsonl).map((p) => p.file);

  for (const { file } of picked) {
    const name = file.name;
    if (/\.jsonl$/i.test(name)) continue;
    if (OTHER_EXPORT.test(name)) out.otherExportZips.push(name);
    else if (CONVERSATIONS_ZIP.test(name) || /^conversations.*\.json$/i.test(name)) out.claudeAi.push(file);
    else if (/\.json$/i.test(name)) {
      const links = await readManifest(file);
      if (links) out.links.push(...links);
    }
  }
  return out;
}

/** Files from a drop, walking into dropped folders. Must be called synchronously in the drop handler. */
export function collectDrop(dt: DataTransfer): Promise<Picked[]> {
  const entries = [...dt.items]
    .map((i) => (i.kind === 'file' ? i.webkitGetAsEntry?.() : null))
    .filter((e): e is FileSystemEntry => !!e);
  if (!entries.length) return Promise.resolve([...dt.files].map((file) => ({ file, path: file.name })));
  return Promise.all(entries.map(walk)).then((lists) => lists.flat());
}

async function walk(entry: FileSystemEntry): Promise<Picked[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((res, rej) => (entry as FileSystemFileEntry).file(res, rej));
    return [{ file, path: entry.fullPath.replace(/^\//, '') }];
  }
  if (!entry.isDirectory) return [];
  // Skip heavy folders that never hold session logs.
  if (/^(node_modules|\.git|shell-snapshots|statsig|ide)$/.test(entry.name)) return [];
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const children: FileSystemEntry[] = [];
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((res, rej) => reader.readEntries(res, rej));
    if (!batch.length) break;
    children.push(...batch);
  }
  const lists = await Promise.all(children.map(walk));
  return lists.flat();
}

export function fromFileList(list: FileList): Picked[] {
  return [...list].map((file) => ({ file, path: file.webkitRelativePath || file.name }));
}

// ---------- Claude Code: pick the .claude folder ----------

type DirectoryPicker = (opts?: { id?: string; mode?: 'read' }) => Promise<FileSystemDirectoryHandle>;
const SKIP_DIR = /^(node_modules|\.git|shell-snapshots|statsig|ide|todos|plugins|cache)$/;

/** Chrome and Edge: the File System Access API reads the folder in place. */
export function canPickDirectory(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

async function child(dir: FileSystemDirectoryHandle, name: string): Promise<FileSystemDirectoryHandle | null> {
  try {
    return await dir.getDirectoryHandle(name);
  } catch {
    return null;
  }
}

async function jsonlUnder(dir: FileSystemDirectoryHandle, prefix: string, depth: number, out: Picked[]): Promise<void> {
  for await (const entry of dir.values()) {
    if (entry.kind === 'file') {
      if (entry.name.endsWith('.jsonl')) out.push({ file: await (entry as FileSystemFileHandle).getFile(), path: `${prefix}${entry.name}` });
    } else if (depth > 0 && !SKIP_DIR.test(entry.name)) {
      await jsonlUnder(entry as FileSystemDirectoryHandle, `${prefix}${entry.name}/`, depth - 1, out);
    }
  }
}

/**
 * Opens the system folder picker and returns the session logs (.jsonl under
 * projects/). Accepts the .claude folder, its projects folder, or the user's
 * home folder. Returns null if the person cancels.
 */
export async function pickClaudeFolder(): Promise<Picked[] | null> {
  const picker = (window as unknown as { showDirectoryPicker: DirectoryPicker }).showDirectoryPicker;
  let dir: FileSystemDirectoryHandle;
  try {
    dir = await picker({ id: 'cwrapped-claude', mode: 'read' });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return null;
    throw err;
  }
  const claude = dir.name === '.claude' ? dir : await child(dir, '.claude');
  const projects = dir.name === 'projects' ? dir : await child(claude ?? dir, 'projects');
  const out: Picked[] = [];
  await jsonlUnder(projects ?? dir, 'projects/', 4, out);
  return out;
}
