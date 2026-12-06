import Link from "next/link";
import { adminLogin, auth, canReviewAccess, signOut } from "@/auth";
import { AdminUpload } from "./AdminUpload";
import { AccessRequests } from "./AccessRequests";
import { LoginForm } from "./LoginForm";
import { PasswordResetForm } from "./PasswordResetForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Quản lý kho lưu trữ", robots: { index: false, follow: false } };

const accessMessages = new Map([
  ["pending", "Yêu cầu liên kết GitHub đang chờ quản trị viên xét duyệt. Thời gian xét duyệt dự kiến là 6–12 giờ. Sau khi được duyệt, hãy đăng nhập lại bằng đúng tài khoản GitHub đã gửi yêu cầu."],
  ["rejected", "Quản trị viên đã từ chối yêu cầu liên kết GitHub này."],
  ["submitted", "Nếu tên đăng nhập còn trống, yêu cầu sẽ được ghi nhận. Vui lòng chờ quản trị viên xét duyệt trong vòng 24 giờ, sau đó đăng nhập bằng tên và mật khẩu đã đăng ký."],
  ["invalid", "Kiểm tra tên đăng nhập, email và nhập lại hai mật khẩu giống nhau. Mật khẩu cần ít nhất 14 ký tự và tối đa 256 byte UTF-8."],
  ["limited", "Bạn đã gửi nhiều yêu cầu. Vui lòng thử lại sau vài phút."],
  ["unavailable", "Chưa thể gửi yêu cầu. Vui lòng thử lại sau."],
]);

export default async function AdminPage({ searchParams }: {
  searchParams: Promise<{ error?: string; access?: string; review?: string }>;
}) {
  const configured = adminLogin.password || adminLogin.github;
  const session = configured ? await auth() : null;
  const { error, access, review } = await searchParams;
  const accessMessage = access ? accessMessages.get(access) : undefined;
  const canReview = await canReviewAccess(session);

  return (
    <main className="px-3 pt-5 pb-12 text-content sm:px-4 sm:pt-8">
      <section className="glass-card glass-card--glow mx-auto max-w-[70rem] p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Quản lý kho lưu trữ</h1>
          <Link href="/" className="text-sm font-medium text-accent hover:underline">Mở kho công khai</Link>
        </div>
        {!configured ? (
          <p className="mt-5 text-muted">Đăng nhập chưa được cấu hình trên bản triển khai này.</p>
        ) : session?.user ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">{session.user.name ?? "Quản trị viên"}</p>
            <form action={async () => {
              "use server";
              await signOut({ redirectTo: "/admin" });
            }}>
              <button className="glass-btn glass-btn--tertiary glass-btn--sm glass-btn--auto">Đăng xuất</button>
            </form>
          </div>
        ) : (
          <>
            {accessMessage && (
              <p role="status" className="mt-5 max-w-xl rounded-lg border border-line bg-inset p-3 text-sm text-content">
                {accessMessage}
              </p>
            )}
            {error && (
              <p role="alert" className="mt-5 text-sm text-danger">
                {error === "CredentialsSignin"
                  ? "Đăng nhập không thành công. Kiểm tra tên đăng nhập và mật khẩu hoặc thử lại sau."
                  : error === "AccessDenied"
                    ? "Tài khoản GitHub này chưa được cấp quyền quản trị dự án."
                    : "Không thể đăng nhập bằng GitHub. Vui lòng thử lại."}
              </p>
            )}
            <div className="mt-6 grid max-w-3xl gap-4 sm:grid-cols-2 sm:gap-6">
              {adminLogin.password && (
                <LoginForm provider="credentials" className="grid min-w-0 content-start gap-4">
                  <label className="glass-input-group">
                    <span className="glass-label">Tên đăng nhập</span>
                    <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
                      required maxLength={40} className="glass-input" />
                  </label>
                  <label className="glass-input-group">
                    <span className="glass-label">Mật khẩu</span>
                    <input name="password" type="password" autoComplete="current-password" required maxLength={256}
                      className="glass-input" />
                  </label>
                </LoginForm>
              )}
              {adminLogin.github && (
                <LoginForm provider="github" className="glass-card glass-card--nested grid min-w-0 content-start gap-4 p-4 sm:p-5" />
              )}
            </div>
            {adminLogin.password && <PasswordResetForm />}
            {adminLogin.password && (
              <details className="mt-6 max-w-3xl border-t border-line pt-4"
                open={access === "invalid" || access === "limited"}>
                <summary className="py-2 font-medium text-accent">Tạo tài khoản và gửi yêu cầu</summary>
                <form action="/api/admin/access-requests" method="post" className="mt-3 grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="action" value="request" />
                  <p className="text-sm text-muted sm:col-span-2">Thời gian xét duyệt dự kiến là 24 giờ.</p>
                  <label className="glass-input-group">
                    <span className="glass-label">Tên đăng nhập mới</span>
                    <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
                      pattern="[a-zA-Z0-9][a-zA-Z0-9_.\-]{2,39}" required minLength={3} maxLength={40}
                      className="glass-input" />
                    <span className="text-xs text-muted">3–40 ký tự. Bắt đầu bằng chữ hoặc số, có thể dùng dấu chấm, gạch dưới và gạch ngang.</span>
                  </label>
                  <label className="glass-input-group">
                    <span className="glass-label">Email nhận kết quả</span>
                    <input name="email" type="email" autoComplete="email" required maxLength={254}
                      className="glass-input" />
                  </label>
                  <label className="glass-input-group">
                    <span className="glass-label">Mật khẩu mới</span>
                    <input name="password" type="password" autoComplete="new-password" required minLength={14} maxLength={256}
                      className="glass-input" />
                  </label>
                  <label className="glass-input-group">
                    <span className="glass-label">Nhập lại mật khẩu</span>
                    <input name="confirmation" type="password" autoComplete="new-password" required minLength={14} maxLength={256}
                      className="glass-input" />
                  </label>
                  <button className="glass-btn glass-btn--primary glass-btn--sm glass-btn--auto justify-self-start sm:col-span-2">Gửi yêu cầu tạo tài khoản</button>
                </form>
              </details>
            )}
          </>
        )}
      </section>
      {canReview && <AccessRequests review={review} />}
      {session?.user && <AdminUpload canManageGitHub={Boolean(process.env.ARCHIVE_GITHUB_TOKEN)} />}
    </main>
  );
}
