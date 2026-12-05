import { archivePath, parseArchivePath } from "./archive";

export const uploadPrefix = "archive/";
export const maximumUploadSize = 512 * 1024 * 1024;

const contentTypes: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

export function uploadContentType(name: string) {
  const extension = name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase();
  return extension && Object.hasOwn(contentTypes, extension) ? contentTypes[extension] : undefined;
}

export function parseUploadPath(pathname: string) {
  const match = /^archive\/([a-f0-9-]{36})\/(thumbnail\.webp|original\/(.+))$/u.exec(pathname);
  if (!match) return;
  const id = match[1];
  if (!match[3]) return { id, name: undefined, folder: undefined, contentType: "image/webp" };
  const file = parseArchivePath(match[3]);
  if (!file || file.name.length > 180) return;
  const contentType = uploadContentType(file.name);
  if (contentType) return { id, ...file, contentType };
}

export function uploadPath(id: string, name: string, folder?: string) {
  return `archive/${id}/original/${archivePath(name, folder)}`;
}
