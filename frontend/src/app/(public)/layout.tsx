import Link from "next/link";
import { Suspense } from "react";
import InformationBackLink from "@/components/layout/InformationBackLink";

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col bg-emerald-50 text-slate-900">
      <header className="border-b border-emerald-100 bg-white">
        <nav aria-label="サイトメニュー" className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link href="/login" className="font-bold text-emerald-900 hover:underline">🍀 アサーションCheck</Link>
          <Link href="/login" className="rounded-lg border border-emerald-700 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
            ログイン
          </Link>
        </nav>
      </header>
      <div className="flex-1">
        <div className="mx-auto max-w-2xl px-4 pt-6 sm:px-6">
          <Suspense fallback={<Link href="/login" className="text-sm font-semibold text-emerald-800">← ログイン画面に戻る</Link>}>
            <InformationBackLink />
          </Suspense>
        </div>
        {children}
      </div>
    </div>
  );
}
