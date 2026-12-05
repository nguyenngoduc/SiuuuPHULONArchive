"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { maxArchiveFolderLength, validArchiveFolder, type ArchiveFile } from "@/lib/archive";

export function ManageFileDialog({ file, action, onClose, onSaved }: {
  file: ArchiveFile;
  action: "rename" | "move" | "delete";
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const renaming = action === "rename";
  const moving = action === "move";
  const deleting = action === "delete";
  const titles = { rename: "Đổi tên tệp", move: "Chuyển thư mục", delete: "Xóa tệp" };
  const labels = { rename: "Lưu tên", move: "Chuyển tệp", delete: "Xóa tệp" };

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function close() {
    dialog.current?.close();
    onClose();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const newName = renaming ? String(data.get("name") ?? "").trim() : undefined;
    const newFolder = moving ? String(data.get("folder") ?? "").trim().normalize("NFC") : undefined;
    if (newFolder && !validArchiveFolder(newFolder)) {
      setError("Tên thư mục tối đa 60 ký tự, bắt đầu bằng chữ hoặc số, có thể dùng khoảng trắng, gạch ngang và gạch dưới.");
      return;
    }
    if (newName === file.name || newFolder === (file.folder ?? "")) {
      close();
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action, source: file.blobPath ? "blob" : "github", name: file.name,
          sha: file.sha, blobPath: file.blobPath, folder: file.folder, newName, newFolder,
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(body?.error ?? "Không thể cập nhật tệp.");
        return;
      }
      dialog.current?.close();
      onSaved();
    } catch {
      setError("Mất kết nối. Hãy tải lại danh sách để kiểm tra kết quả.");
    } finally {
      setPending(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="manage-file-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) close();
      }}
      className="glass-modal-overlay is-active ui-dialog ui-manage-dialog"
    >
      <div className="glass-modal ui-dialog-panel p-4 sm:p-5">
        <h2 id="manage-file-title" className="text-lg font-semibold">{titles[action]}</h2>
        <form onSubmit={save} className="mt-4">
          {renaming ? (
            <label className="glass-input-group">
              <span className="glass-label">Tên mới (giữ nguyên đuôi tệp)</span>
              <input
                name="name" defaultValue={file.name} required maxLength={180} autoFocus disabled={pending}
                className="glass-input"
              />
            </label>
          ) : moving ? (
            <>
              <p className="mb-3 [overflow-wrap:anywhere] text-sm text-muted">{file.name}</p>
              <label className="glass-input-group">
                <span className="glass-label">Thư mục đích</span>
                <input name="folder" list="archive-folder-options" defaultValue={file.folder}
                  maxLength={maxArchiveFolderLength} autoFocus disabled={pending}
                  className="glass-input" />
              </label>
              <p className="mt-2 text-sm text-muted">Chọn thư mục có sẵn hoặc nhập tên mới. Để trống để đưa tệp về mục Chưa phân loại.</p>
            </>
          ) : <p className="break-all text-sm text-muted">Xóa “{file.name}” khỏi kho công khai?</p>}
          {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" autoFocus={deleting} disabled={pending} onClick={close} className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto">
              Hủy
            </button>
            <button disabled={pending} className={`glass-btn glass-btn--primary glass-btn--sm glass-btn--auto ${deleting ? "ui-destructive" : ""}`}>
              {pending ? "Đang xử lý…" : labels[action]}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
