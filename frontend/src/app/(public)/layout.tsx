import Link from "next/link";

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col bg-emerald-50 text-slate-900">
      <header className="border-b border-emerald-100 bg-white">
        <nav aria-label="サイトメニュー" className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link href="/" className="font-bold text-emerald-900 hover:underline">🍀 アサーションCheck</Link>
          <Link href="/login" className="rounded-lg border border-emerald-700 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
            ログイン
          </Link>
        </nav>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t border-emerald-100 bg-white">
        <nav aria-label="サービス情報" className="mx-auto flex max-w-4xl flex-wrap gap-x-6 gap-y-3 px-5 py-6 text-sm text-emerald-800">
          <Link href="/assertion-guide" className="underline">アサーションとは</Link>
          <Link href="/privacy" className="underline">プライバシーポリシー</Link>
          <Link href="/terms" className="underline">利用規約</Link>
        </nav>
      </footer>
    </div>
  );
}
