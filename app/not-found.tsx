import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:py-20">
      <section className="glass-card glass-card--glow p-5 sm:p-8">
        <h1 className="text-2xl font-bold">Không tìm thấy trang</h1>
        <Link href="/" className="glass-btn glass-btn--primary glass-btn--sm glass-btn--auto mt-5">
          Về kho lưu trữ
        </Link>
      </section>
    </main>
  );
}
