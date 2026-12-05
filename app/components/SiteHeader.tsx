"use client";

import { attachDroplets } from "@jungherz-de/glasskit/glasskit-droplet.js";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { applyAppearance, readAppearance, type AppearancePreferences } from "@/lib/appearance";

function AppearanceDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [preferences, setPreferences] = useState(readAppearance);
  const { appearance } = preferences;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (appearance !== "glass" || !dialog.current) return;
    const droplets = attachDroplets(dialog.current);
    return () => droplets.forEach((droplet) => droplet.destroy());
  }, [appearance]);

  function update(next: AppearancePreferences) {
    applyAppearance(next);
    setPreferences(next);
  }

  function close() {
    dialog.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="appearance-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      className="glass-modal-overlay is-active ui-dialog"
    >
      <div className="glass-modal ui-dialog-panel ui-settings">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 id="appearance-title" className="text-xl font-semibold">Giao diện</h2>
          <button type="button" onClick={close} className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto">
            Đóng
          </button>
        </div>
        <p id="style-label" className="mb-2 text-sm font-medium text-muted">Kiểu giao diện</p>
        <div role="group" aria-labelledby="style-label" className="glass-segmented glass-segmented--full glass-segmented--droplet">
          <button type="button" aria-pressed={appearance === "glass"} className="glass-segmented__item"
            onClick={() => update({ ...preferences, appearance: "glass" })}>
            Liquid Glass
          </button>
          <button type="button" aria-pressed={appearance === "classic"} className="glass-segmented__item"
            onClick={() => update({ ...preferences, appearance: "classic" })}>
            Cổ điển
          </button>
        </div>
        <p id="scheme-label" className="mt-5 mb-2 text-sm font-medium text-muted">
          Chế độ màu · {appearance === "glass" ? "Liquid Glass" : "Cổ điển"}
        </p>
        <div role="group" aria-labelledby="scheme-label" className="glass-segmented glass-segmented--full glass-segmented--droplet">
          <button type="button" aria-pressed={preferences[appearance] === "light"} className="glass-segmented__item"
            onClick={() => update({ ...preferences, [appearance]: "light" })}>
            Sáng
          </button>
          <button type="button" aria-pressed={preferences[appearance] === "dark"} className="glass-segmented__item"
            onClick={() => update({ ...preferences, [appearance]: "dark" })}>
            Tối
          </button>
        </div>
      </div>
    </dialog>
  );
}

export function SiteHeader() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const admin = usePathname() === "/admin";

  return (
    <header className="site-header">
      <nav aria-label="Điều hướng chính" className="site-nav">
        <Link href="/" aria-current={admin ? undefined : "page"} className="site-brand">
          <span className="site-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
              <rect x="3.5" y="4.5" width="17" height="5" rx="1.4" />
              <path d="M5 9.5v8.2a1.8 1.8 0 0 0 1.8 1.8h10.4a1.8 1.8 0 0 0 1.8-1.8V9.5M10 13h4" />
            </svg>
          </span>
          <span>Kho lưu trữ</span>
        </Link>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
          <Link href="/admin" aria-current={admin ? "page" : undefined}
            className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto site-admin-link">
            Admin
          </Link>
          <button type="button" onClick={() => setSettingsOpen(true)} aria-haspopup="dialog"
            className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto site-settings-button">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h8m4 0h4M4 17h3m4 0h9" />
              <circle cx="14" cy="7" r="2" />
              <circle cx="9" cy="17" r="2" />
            </svg>
            Giao diện
          </button>
        </div>
      </nav>
      {settingsOpen && <AppearanceDialog onClose={() => setSettingsOpen(false)} />}
    </header>
  );
}
