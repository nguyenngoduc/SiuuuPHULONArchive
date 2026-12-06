import { after } from "next/server";
import { allowAdminAttempt, normalizeAdminUsername } from "@/lib/admin-accounts";
import { passwordResetConfigured, resetAdminPassword, sendPasswordReset } from "@/lib/admin-password-reset";
import { isSameOriginPost } from "@/lib/request-origin";

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!isSameOriginPost(request)) return reply({ error: "Nguồn yêu cầu không hợp lệ." }, 403);
  if (!passwordResetConfigured()) return reply({ error: "Kho chưa cấu hình đặt lại mật khẩu." }, 503);
  const input = await request.json().catch(() => null);
  const username = normalizeAdminUsername(input?.username);
  const action = input?.action;
  if (!username || (action !== "request" && action !== "confirm")) {
    return reply({ error: "Yêu cầu đặt lại mật khẩu không hợp lệ." }, 400);
  }

  try {
    if (!(await allowAdminAttempt(request, action === "request" ? "reset-request" : "reset-confirm"))) {
      return reply({ error: "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau." }, 429);
    }
    if (action === "request") {
      after(async () => {
        try {
          await sendPasswordReset(username);
        } catch {
          console.error("Could not process admin password reset email");
        }
      });
      return reply({ ok: true }, 202);
    }

    const { code, password } = input;
    if (typeof code !== "string" || !/^[a-f0-9]{32}$/u.test(code)) {
      return reply({ error: "Mã không hợp lệ hoặc đã hết hạn." }, 400);
    }
    if (typeof password !== "string" || Buffer.byteLength(password) > 256 || [...password].length < 14) {
      return reply({ error: "Mật khẩu cần ít nhất 14 ký tự và tối đa 256 byte UTF-8." }, 400);
    }
    if (!(await resetAdminPassword(username, code, password))) {
      return reply({ error: "Mã không hợp lệ hoặc đã hết hạn." }, 400);
    }
    return reply({ ok: true });
  } catch {
    return reply({ error: "Hiện chưa thể đặt lại mật khẩu. Vui lòng thử lại sau." }, 503);
  }
}
