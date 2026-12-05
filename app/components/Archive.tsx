"use client";

import { useEffect, useRef, useState } from "react";
import { archivePath, formatArchiveDate, formatSize, getFileType, sortArchive, type ArchiveFile, type ArchiveSort } from "@/lib/archive";
import { SearchModal } from "./SearchModal";
import { MediaPreview } from "./MediaPreview";
import { MediaThumbnail } from "./MediaThumbnail";
import { ManageFileDialog } from "./ManageFileDialog";

type ManagementAction = "rename" | "move" | "delete";

function FileRow({ file, onView, onManage }: {
  file: ArchiveFile;
  onView: () => void;
  onManage?: (action: ManagementAction) => void;
}) {
  const fileType = getFileType(file.name);

  return (
    <div className="glass-card catalog-file min-w-0 flex-wrap items-center gap-2 p-3 sm:gap-3 sm:p-4">
      <div
        className="file-thumbnail relative shrink-0 overflow-hidden rounded-lg bg-inset"
      >
        <MediaThumbnail file={file} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="truncate text-sm font-semibold text-content" title={file.name}>{file.name}</p>
        {file.folder && <p className="truncate text-xs text-accent" title={file.folder}>{file.folder}</p>}
        <p className="text-muted text-xs mt-0.5">
          {fileType === "image" ? "Ảnh" : fileType === "video" ? "Video" : "Tệp"}
          {file.size > 0 && ` · ${formatSize(file.size)}`}
          {" · "}<time dateTime={file.date}>{formatArchiveDate(file.date)}</time>
        </p>
      </div>

      <div className="file-actions flex w-full min-w-0 flex-wrap gap-2 sm:w-auto">
        <button
          type="button"
          onClick={onView}
          className="glass-btn glass-btn--primary glass-btn--sm glass-btn--auto"
        >
          Xem
        </button>
        <a
          href={file.downloadUrl ?? file.url}
          download={file.name}
          className="glass-btn glass-btn--primary glass-btn--sm glass-btn--auto ui-success"
        >
          Tải xuống
        </a>
        {onManage && (
          <>
            <button type="button" onClick={() => onManage("move")} className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto">Chuyển thư mục</button>
            <button type="button" onClick={() => onManage("rename")} className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto">Đổi tên</button>
            <button type="button" onClick={() => onManage("delete")} className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto text-danger">Xóa</button>
          </>
        )}
      </div>
    </div>
  );
}

export default function Archive({
  initialFiles,
  uploadVersion = 0,
  management,
}: {
  initialFiles: ArchiveFile[];
  uploadVersion?: number;
  management?: { github: boolean };
}) {
  const [files, setFiles] = useState(initialFiles);
  const [uploads, setUploads] = useState<ArchiveFile[]>([]);
  const [syncFailed, setSyncFailed] = useState(false);
  const [blobFailed, setBlobFailed] = useState(false);
  const [selectedFile, setSelectedFile] = useState<ArchiveFile | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [showFloatingButton, setShowFloatingButton] = useState(false);
  const [folder, setFolder] = useState("/all");
  const [sort, setSort] = useState<ArchiveSort>("name-asc");
  const [edit, setEdit] = useState<{ file: ArchiveFile; action: ManagementAction } | null>(null);
  const [editedAt, setEditedAt] = useState(0);
  const [editMessage, setEditMessage] = useState("");
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const bundled = new Map(initialFiles.map((file) => [archivePath(file.name, file.folder), file]));

    async function refresh() {
      try {
        const url = editedAt ? `/api/archive?refresh=${editedAt}` : "/api/archive";
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error("Archive sync failed");
        const remote: ArchiveFile[] = await response.json();
        if (controller.signal.aborted) return;
        setFiles(remote.map((file) => {
          const local = bundled.get(archivePath(file.name, file.folder));
          if (!local || local.sha !== file.sha) return file;
          return { ...local, date: local.date ?? file.date, thumbnail: local.thumbnail ?? file.thumbnail };
        }));
        setSyncFailed(false);
      } catch {
        if (!controller.signal.aborted) setSyncFailed(true);
      }
    }

    void refresh();
    return () => controller.abort();
  }, [initialFiles, editedAt]);

  useEffect(() => {
    const controller = new AbortController();

    async function refreshUploads() {
      try {
        const response = await fetch("/api/archive/uploads", { signal: controller.signal });
        if (!response.ok) throw new Error("Blob sync failed");
        const uploaded: ArchiveFile[] = await response.json();
        if (controller.signal.aborted) return;
        setUploads(uploaded);
        setBlobFailed(false);
      } catch {
        if (!controller.signal.aborted) setBlobFailed(true);
      }
    }

    void refreshUploads();
    return () => controller.abort();
  }, [uploadVersion, editedAt]);

  const allFiles = [...files, ...uploads];
  const folders = [...new Set(allFiles.flatMap((file) => file.folder ? [file.folder] : []))]
    .sort((a, b) => a.localeCompare(b, "vi"));
  const currentFolder = folder === "" || folders.includes(folder) ? folder : "/all";
  const catalog = sortArchive(
    currentFolder === "/all" ? allFiles : allFiles.filter((file) => (file.folder ?? "") === currentFolder),
    sort,
  );
  const Container = management ? "section" : "main";

  function completeEdit() {
    if (!edit) return;
    if (edit.action === "delete") {
      const keep = (file: ArchiveFile) => file.url !== edit.file.url;
      if (edit.file.blobPath) setUploads((previous) => previous.filter(keep));
      else setFiles((previous) => previous.filter(keep));
    }
    const messages = { delete: "Đã xóa tệp.", rename: "Đã đổi tên tệp.", move: "Đã chuyển thư mục." };
    setEditMessage(messages[edit.action]);
    setEdit(null);
    setEditedAt(Date.now());
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        selectedFile || edit || document.querySelector("dialog[open]") ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === "/" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedFile, edit]);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const observer = new IntersectionObserver(([entry]) => {
      setShowFloatingButton(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  return (
    <Container className="text-content">
      <div className="catalog-shell mx-auto max-w-[72rem] px-3 pt-5 pb-14 sm:px-4 sm:pt-8">
        <div ref={headerRef}
          className={management
            ? "mb-5 flex flex-wrap items-center justify-between gap-3"
            : "glass-card glass-card--glow ui-hero mb-6 flex flex-wrap items-end justify-between gap-5 sm:mb-8"}>
          {management ? (
            <h2 className="text-xl font-semibold">Tệp trong kho</h2>
          ) : (
            <div className="min-w-0">
              <h1 className="font-bold">SiuuuPHULON Archive</h1>
              <p className="mt-3 text-sm text-muted sm:text-base">PHULON DUYLON Song cho SIUUU</p>
            </div>
          )}

          <button type="button" onClick={() => setSearchOpen(true)} aria-haspopup="dialog"
            className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-5-5" />
            </svg>
            <span>Tìm kiếm</span>
            <kbd aria-hidden="true" className="hidden rounded border border-line px-1.5 font-mono text-xs text-muted sm:inline">/</kbd>
          </button>
        </div>

        {syncFailed && (
          <p role="status" className="mb-4 text-sm text-muted">
            Chưa thể đồng bộ GitHub. Đang hiển thị các tệp có sẵn.
          </p>
        )}
        {blobFailed && (
          <p role="status" className="mb-4 text-sm text-muted">Chưa thể tải danh sách từ Blob.</p>
        )}
        {management && !management.github && files.length > 0 && (
          <p className="mb-4 text-sm text-muted">Đổi tên, xóa và chuyển thư mục cho tệp GitHub cần quyền ghi vào repo.</p>
        )}
        {editMessage && <p role="status" className="mb-4 text-sm text-muted">{editMessage}</p>}

        {management && (
          <datalist id="archive-folder-options">
            {folders.map((name) => <option key={name} value={name} />)}
          </datalist>
        )}
        {(allFiles.length > 0 || folders.length > 0) && (
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <p aria-live="polite" className="text-sm font-semibold tabular-nums text-muted sm:pb-2">{catalog.length} tệp</p>
            <div className="catalog-filters min-w-0 items-end gap-3 min-[36rem]:flex min-[36rem]:flex-wrap">
              {folders.length > 0 && (
                <label className="glass-input-group min-w-0">
                  <span className="glass-label">Thư mục</span>
                  <select value={currentFolder} onChange={(event) => setFolder(event.target.value)}
                    className="glass-select max-w-full">
                    <option value="/all">Tất cả thư mục</option>
                    <option value="">Chưa phân loại</option>
                    {folders.map((name) => <option key={name} value={name}>{name}</option>)}
                  </select>
                </label>
              )}
              <label className="glass-input-group min-w-0">
                <span className="glass-label">Sắp xếp</span>
                <select className="glass-select max-w-full" value={sort}
                  onChange={(event) => setSort(event.target.value as ArchiveSort)}>
                  <option value="name-asc">Tên A–Z</option>
                  <option value="name-desc">Tên Z–A</option>
                  <option value="date-desc">Ngày mới nhất</option>
                  <option value="date-asc">Ngày cũ nhất</option>
                  <option value="size-desc">Kích thước lớn nhất</option>
                  <option value="size-asc">Kích thước nhỏ nhất</option>
                </select>
              </label>
            </div>
          </div>
        )}
        {catalog.length === 0 ? (
          <p className="glass-card px-4 py-10 text-center text-muted">
            {currentFolder === "/all" ? "Không có tệp nào trong kho lưu trữ." : "Thư mục này chưa có tệp."}
          </p>
        ) : (
          <div className={`catalog-grid gap-3 ${management ? "" : "catalog-grid--public"}`}>
            {catalog.map((file) => (
              <FileRow key={file.url} file={file} onView={() => setSelectedFile(file)}
                onManage={management && (file.blobPath || management.github)
                  ? (action) => setEdit({ file, action }) : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {showFloatingButton && (
        <button
          onClick={() => setSearchOpen(true)}
          type="button"
          className="glass-btn glass-btn--tertiary glass-btn--auto glass-btn--icon fixed bottom-5 right-5 z-30"
          aria-label="Tìm kiếm tệp"
          aria-haspopup="dialog"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </button>
      )}

      {searchOpen && (
        <SearchModal
          files={catalog}
          onClose={() => setSearchOpen(false)}
          onSelectFile={setSelectedFile}
        />
      )}
      {selectedFile && (
        <MediaPreview file={selectedFile} onClose={() => setSelectedFile(null)} />
      )}
      {edit && <ManageFileDialog {...edit} onClose={() => setEdit(null)} onSaved={completeEdit} />}
    </Container>
  );
}
