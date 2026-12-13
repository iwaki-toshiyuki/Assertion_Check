import { Suspense } from "react";
import Link from "next/link";
import AuthPageLayout from "@/components/auth/AuthPageLayout";
import ResetPasswordConfirmForm from "@/components/auth/ResetPasswordConfirmForm";

// パスワード再設定（新しいパスワードの登録）画面のレイアウトを担当する
export default function PasswordResetConfirmPage() {
  return (
    <AuthPageLayout
      title="新しいパスワードの設定"
      description="メールに届いた確認コードと、新しいパスワードを入力してください。メールが届かない場合は、入力したメールアドレスをご確認ください。"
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
      {/* URLのクエリパラメータ取得が完了するまで待機する */}
      <Suspense
        fallback={<p className="text-center text-gray-800">読み込み中...</p>}
      >
        <ResetPasswordConfirmForm />
      </Suspense>
    </AuthPageLayout>
  );
}
