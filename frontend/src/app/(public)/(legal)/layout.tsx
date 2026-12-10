import Link from "next/link";

export default function LegalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      {children}
      <footer className="border-t border-emerald-100 bg-white">
        <nav aria-label="サービス情報" className="mx-auto flex max-w-4xl flex-wrap gap-x-6 gap-y-3 px-5 py-6 text-sm text-emerald-800">
          <Link href="/assertion-guide" className="underline">アサーションとは</Link>
          <Link href="/privacy" className="underline">プライバシーポリシー</Link>
          <Link href="/terms" className="underline">利用規約</Link>
        </nav>
      </footer>
    </>
  );
}
