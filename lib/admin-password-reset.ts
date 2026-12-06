import { createHash, randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { normalizeContactEmail } from "./admin-access-email";
import { hashAdminPassword } from "./admin-password.mjs";

export function passwordResetConfigured() {
  return Boolean(process.env.DATABASE_URL && process.env.AUTH_SECRET
    && process.env.RESEND_API_KEY && process.env.ARCHIVE_EMAIL_FROM);
}

function digest(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

export async function sendPasswordReset(username: string) {
  const sql = neon(process.env.DATABASE_URL!);
  const code = randomBytes(16).toString("hex");
  const [issued] = await sql`
    INSERT INTO archive_auth.password_resets AS active
      (user_id, session_version, recovery_email, code_hash)
    SELECT id, session_version, recovery_email, ${digest(code)}
    FROM archive_auth.admin_users
    WHERE username = ${username} AND enabled AND recovery_email IS NOT NULL
    ON CONFLICT (user_id) DO UPDATE SET
      session_version = EXCLUDED.session_version,
      recovery_email = EXCLUDED.recovery_email,
      code_hash = EXCLUDED.code_hash,
      issued_at = EXCLUDED.issued_at,
      expires_at = EXCLUDED.expires_at
    WHERE active.issued_at <= now() - interval '2 minutes'
    RETURNING recovery_email
  `;
  const recipient = normalizeContactEmail(issued?.recovery_email);
  if (!recipient) return;
  const result = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.ARCHIVE_EMAIL_FROM,
      to: [recipient],
      subject: "PHULON Archive · Đặt lại mật khẩu",
      text: `Mã đặt lại mật khẩu của tài khoản ${username}:\n\n${code}\n\nMã dùng một lần, hiệu lực 15 phút. Hãy nhập mã trong mục Quên mật khẩu ở trang admin hoặc app PHULON Archive. Nếu bạn không yêu cầu, hãy bỏ qua email này.`,
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!result.ok) throw new Error("Resend rejected the password reset email");
}

export async function resetAdminPassword(username: string, code: string, password: string) {
  const sql = neon(process.env.DATABASE_URL!);
  const codeHash = digest(code);
  const [candidate] = await sql`
    SELECT account.id
    FROM archive_auth.admin_users AS account
    JOIN archive_auth.password_resets AS reset ON reset.user_id = account.id
    WHERE account.username = ${username} AND account.enabled
      AND account.session_version = reset.session_version
      AND account.recovery_email = reset.recovery_email
      AND reset.code_hash = ${codeHash} AND reset.expires_at > now()
  `;
  if (!candidate) return false;

  const passwordHash = await hashAdminPassword(password);
  const changed = await sql`
    WITH claimed AS (
      DELETE FROM archive_auth.password_resets
      WHERE user_id = ${candidate.id} AND code_hash = ${codeHash} AND expires_at > now()
      RETURNING user_id, session_version, recovery_email
    )
    UPDATE archive_auth.admin_users AS account SET password_hash = ${passwordHash}
    FROM claimed
    WHERE account.id = claimed.user_id AND account.username = ${username} AND account.enabled
      AND account.session_version = claimed.session_version
      AND account.recovery_email = claimed.recovery_email
    RETURNING account.id
  `;
  return changed.length === 1;
}
