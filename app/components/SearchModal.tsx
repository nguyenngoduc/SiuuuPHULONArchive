"use client";

import { useEffect, useRef, useState } from "react";
import { formatArchiveDate, formatSize, type ArchiveFile } from "@/lib/archive";
import { MediaThumbnail } from "./MediaThumbnail";

export function SearchModal({ files, onClose, onSelectFile }: {
  files: ArchiveFile[];
  onClose: () => void;
  onSelectFile: (file: ArchiveFile) => void;
}) {
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const keyword = query.trim().toLowerCase();
  const results = keyword ? files.filter((file) => file.name.toLowerCase().includes(keyword)) : [];

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function close() {
    dialog.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Tìm kiếm tệp"
      onCancel={(event) => { event.preventDefault(); close(); }}
      className="glass-modal-overlay is-active ui-dialog ui-search-dialog"
    >
      <div className="glass-modal ui-dialog-panel flex min-w-0 flex-col overflow-hidden">
        <div className="flex shrink-0 gap-2 border-b border-line p-3 sm:p-4">
          <div className="glass-input-group glass-search min-w-0 flex-1">
            <svg className="glass-search__icon" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-5-5" />
            </svg>
            <input
              type="search"
              autoFocus
              aria-label="Tên tệp"
              placeholder="Tìm theo tên tệp…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="glass-input min-w-0"
            />
          </div>
          <button type="button" onClick={close} className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto">
            Đóng
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto">
          {results.length === 0 && (
            <p className="p-6 text-center [overflow-wrap:anywhere] text-sm text-muted">
              {keyword ? `Không tìm thấy tệp phù hợp với “${query}”.` : "Nhập từ khóa để tìm kiếm…"}
            </p>
          )}
          {results.map((file) => (
            <div key={file.url} className="flex flex-wrap items-center gap-2 border-b sm:gap-3 border-line p-3">
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-inset">
                <MediaThumbnail file={file} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate">{file.name}</p>
                {file.folder && <p className="truncate text-xs text-accent">{file.folder}</p>}
                <p className="text-xs text-muted">
                  {formatSize(file.size)} · <time dateTime={file.date}>{formatArchiveDate(file.date)}</time>
                </p>
              </div>
              <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                <button type="button" className="glass-btn glass-btn--primary glass-btn--sm glass-btn--auto" onClick={() => {
                  close();
                  onSelectFile(file);
                }}>Mở</button>
                <a href={file.downloadUrl ?? file.url} download={file.name} className="glass-btn glass-btn--primary glass-btn--sm glass-btn--auto ui-success">Tải</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </dialog>
  );
}
