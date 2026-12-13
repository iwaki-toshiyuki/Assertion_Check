import Link from "next/link";
import AuthPageLayout from "@/components/auth/AuthPageLayout";
import ResetPasswordRequestForm from "@/components/auth/ResetPasswordRequestForm";

// パスワード再設定（確認コードの送信）画面のレイアウトを担当する
export default function PasswordResetPage() {
  return (
    <AuthPageLayout
      title="パスワードの再設定"
      description="登録したメールアドレスを入力してください。パスワード再設定用の確認コードを送信します。"
      footer={
        <Link
          href="/login"
          className="font-semibold text-emerald-700 hover:underline"
        >
          ログイン画面へ戻る
        </Link>
      }
    >
      <ResetPasswordRequestForm />
    </AuthPageLayout>
  );
}
