import { Suspense } from "react";
import Link from "next/link";
import AuthPageLayout from "@/components/auth/AuthPageLayout";
import ResetPasswordConfirmForm from "@/components/auth/ResetPasswordConfirmForm";

// パスワード再設定（新しいパスワードの登録）画面のレイアウトを担当する
export default function PasswordResetConfirmPage() {
  return (
    <AuthPageLayout
      title="新しいパスワードの設定"
      description="入力したメールアドレスが登録されている場合は、確認コードを送信しました。メールに届いた確認コードと新しいパスワードを入力してください。"
      footer={
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          <Link
            href="/password-reset"
            className="font-semibold text-emerald-700 hover:underline"
          >
            メールアドレスを入力し直す
          </Link>
          <Link
            href="/login"
            className="font-semibold text-emerald-700 hover:underline"
          >
            ログイン画面へ
          </Link>
        </div>
      }
    >
      <aside className="mb-6 rounded-lg border border-emerald-200 bg-emerald-100/60 px-4 py-3 text-sm leading-6 text-emerald-900">
        <p>
          <span aria-hidden="true">💡 </span>
          メールが届かない場合は、以下をご確認ください。
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>入力したメールアドレスに間違いがないか</li>
          <li>迷惑メールフォルダに届いていないか</li>
          <li>このメールアドレスで新規登録を済ませているか</li>
        </ul>
      </aside>
      {/* URLのクエリパラメータ取得が完了するまで待機する */}
      <Suspense
        fallback={<p className="text-center text-gray-800">読み込み中...</p>}
      >
        <ResetPasswordConfirmForm />
      </Suspense>
    </AuthPageLayout>
  );
}
