import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { encodeArchivePath, parseArchivePath, type ArchiveFile } from "@/lib/archive";
import { bundledArchiveDate } from "@/lib/github-archive";
import Archive from "./components/Archive";

export const dynamic = "force-static";

export default async function Page() {
  const directory = join(process.cwd(), "public/files");
  const entries = await readdir(directory, { withFileTypes: true, recursive: true });
  const thumbnails = new Set(await readdir(join(process.cwd(), "public/thumbnails")));
  const files: ArchiveFile[] = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const relativePath = relative(directory, join(entry.parentPath, entry.name));
    const file = parseArchivePath(relativePath);
    if (!file) continue;
    const path = join(directory, relativePath);
    const { size } = await stat(path);
    const hash = createHash("sha1").update(`blob ${size}\0`);
    for await (const chunk of createReadStream(path)) hash.update(chunk);
    const sha = hash.digest("hex");
    const thumbnail = `${sha}.webp`;

    files.push({
      ...file,
      size,
      sha,
      date: bundledArchiveDate(entry.name, sha),
      url: `/files/${encodeArchivePath(relativePath)}`,
      thumbnail: thumbnails.has(thumbnail) ? `/thumbnails/${thumbnail}` : undefined,
    });
  }

  files.sort((a, b) => a.name.localeCompare(b.name));
  return <Archive initialFiles={files} />;
}
