export type ArchiveFile = {
  name: string;
  size: number;
  sha: string;
  url: string;
  downloadUrl?: string;
  thumbnail?: string;
  date?: string;
  blobPath?: string;
  folder?: string;
};

export const maxArchiveFolderLength = 60;

export function validArchiveFolder(folder: unknown): folder is string {
  return typeof folder === "string" && folder.length <= maxArchiveFolderLength
    && folder === folder.trim() && /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _-]*$/u.test(folder);
}

export function archivePath(name: string, folder?: string) {
  return folder ? `${folder}/${name}` : name;
}

export function parseArchivePath(path: string) {
  const parts = path.split("/");
  if (parts.length > 2 || (parts.length === 2 && !validArchiveFolder(parts[0]))) return;
  const name = parts[parts.length - 1];
  if (!name || name === "." || name === ".." || /[\\\u0000-\u001f\u007f]/u.test(name)) return;
  return { name, folder: parts.length === 2 ? parts[0] : undefined };
}

export function encodeArchivePath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

export type ArchiveSort = "date-desc" | "date-asc" | "size-desc" | "size-asc" | "name-asc" | "name-desc";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Bangkok",
});
const nameCollator = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });

export function formatArchiveDate(date?: string) {
  return date ? dateFormatter.format(new Date(date)) : "Chưa rõ ngày";
}

export function sortArchive(files: ArchiveFile[], order: ArchiveSort) {
  return [...files].sort((a, b) => {
    const byName = nameCollator.compare(a.name, b.name);
    if (order === "name-asc") return byName;
    if (order === "name-desc") return -byName;
    if (order === "size-desc") return b.size - a.size || byName;
    if (order === "size-asc") return a.size - b.size || byName;
    if (!a.date || !b.date) return Number(Boolean(b.date)) - Number(Boolean(a.date)) || byName;
    const byDate = Date.parse(a.date) - Date.parse(b.date);
    return (order === "date-desc" ? -byDate : byDate) || byName;
  });
}

export const archiveRepository = "nguyenngoduc/SiuuuPHULONArchive";
export const gitShaPattern = /^[a-f0-9]{40}$/;

export function getFileType(name: string) {
  if (/\.(jpe?g|png|gif|webp|avif)$/i.test(name)) return "image";
  if (/\.(mp4|mov|avi|mkv|webm|m4v)$/i.test(name)) return "video";
  return "other";
}

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
