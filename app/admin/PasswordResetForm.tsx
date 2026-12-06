"use client";

import { useState } from "react";

export function PasswordResetForm() {
  const [pending, setPending] = useState<"request" | "confirm" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(form: HTMLFormElement, action: "request" | "confirm") {
    if (pending || done) return;
    const data = new FormData(form);
    const username = String(data.get("username") ?? "").trim();
    setNotice("");
    setError("");
    if (!/^[a-z0-9][a-z0-9_.-]{2,39}$/i.test(username)) {
      setError("Nhập tên đăng nhập hợp lệ.");
      form.querySelector<HTMLInputElement>('[name="username"]')?.focus();
      return;
    }

    const payload: { action: string; username: string; code?: string; password?: string } = { action, username };
    if (action === "confirm") {
      const password = String(data.get("password") ?? "");
      if ([...password].length < 14 || new TextEncoder().encode(password).length > 256) {
        setError("Mật khẩu cần ít nhất 14 ký tự và tối đa 256 byte UTF-8.");
        return;
      }
      if (password !== data.get("confirmation")) {
        setError("Mật khẩu nhập lại chưa khớp.");
        return;
      }
      payload.password = password;
      payload.code = String(data.get("code") ?? "").trim().toLowerCase();
    }

    setPending(action);
    try {
      const response = await fetch("/api/admin/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true) {
        setError(typeof result?.error === "string" ? result.error : "Chưa thể đặt lại mật khẩu. Vui lòng thử lại.");
        return;
      }
      if (action === "request") {
        setNotice("Nếu tài khoản có email khôi phục, mã sẽ được gửi. Mã có hiệu lực 15 phút.");
      } else {
        form.reset();
        setDone(true);
        setNotice("Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.");
      }
    } catch {
      setError("Không thể kết nối. Vui lòng thử lại.");
    } finally {
      setPending(null);
    }
  }

  return (
    <details className="mt-6 max-w-3xl border-t border-line pt-4">
      <summary className="cursor-pointer py-2 font-medium text-accent">Quên mật khẩu</summary>
      {!done && (
        <form method="post" action="/api/admin/password-reset" onSubmit={(event) => {
          event.preventDefault();
          void submit(event.currentTarget, "confirm");
        }} className="mt-3 grid max-w-md gap-4">
          <label className="glass-input-group">
            <span className="glass-label">Tên đăng nhập</span>
            <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
              required maxLength={40} className="glass-input" />
          </label>
          <button type="button" disabled={pending !== null} onClick={(event) => {
            const form = event.currentTarget.form;
            if (form) void submit(form, "request");
          }}
            className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto justify-self-start">
            {pending === "request" ? "Đang gửi…" : "Gửi mã qua email"}
          </button>
          <label className="glass-input-group">
            <span className="glass-label">Mã trong email</span>
            <input name="code" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false}
              required maxLength={32} pattern="[a-fA-F0-9]{32}" className="glass-input" />
          </label>
          <label className="glass-input-group">
            <span className="glass-label">Mật khẩu mới</span>
            <input name="password" type="password" autoComplete="new-password"
              required minLength={14} maxLength={256} className="glass-input" />
          </label>
          <label className="glass-input-group">
            <span className="glass-label">Nhập lại mật khẩu mới</span>
            <input name="confirmation" type="password" autoComplete="new-password"
              required minLength={14} maxLength={256} className="glass-input" />
          </label>
          <button type="submit" disabled={pending !== null}
            className="glass-btn glass-btn--primary glass-btn--sm glass-btn--auto justify-self-start">
            {pending === "confirm" ? "Đang đặt lại…" : "Đặt lại mật khẩu"}
          </button>
        </form>
      )}
      <div role="status" className="text-sm text-content">{notice && <p className="mt-3">{notice}</p>}</div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </details>
  );
}
