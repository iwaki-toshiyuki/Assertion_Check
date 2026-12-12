"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { confirmUserSignUp } from "@/lib/auth/confirm-signup";
import { autoLoginUser } from "@/lib/auth/auto-login";
import { getAuthErrorMessage } from "@/lib/auth/error-message";
import { resendConfirmationCode } from "@/lib/auth/resend-code";
import { syncDbUser } from "@/lib/api/users";

// メール認証フォームの表示・入力管理・送信処理を担当する
export default function ConfirmSignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // 新規登録画面から渡されたメールアドレスを取得する
  const email = searchParams.get("email") ?? "";

  // 確認コード・認証処理の状態・エラーを管理する
  const [confirmationCode, setConfirmationCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // 確認コードの再送処理の状態と、完了メッセージを管理する
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  // メール認証ボタンを押したときの処理
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading || isResending) return;

    setIsLoading(true);
    setError("");
    setResendMessage("");

    try {
    // Cognitoに確認コードを送信する
    const result = await confirmUserSignUp({
      email,
      confirmationCode,
    });

    // メール認証が完了していない場合はエラーを表示する
    if (!result.isSignUpComplete) {
      setError("メール認証を完了できませんでした。");
      return;
    }

    // 自動ログインが必要な場合
    if (result.nextStep.signUpStep === "COMPLETE_AUTO_SIGN_IN") {
      try {
        // Cognitoの自動ログイン処理を実行する
        const signInResult = await autoLoginUser();

        // 自動ログイン成功後、DBユーザーを取得・作成する
        if (signInResult.isSignedIn) {
          try {
            await syncDbUser();
          } catch (dbError) {
            // メール認証・Cognitoログインは成功しているため、
            // DB連携の失敗を自動ログイン失敗として扱わない
            console.error("DBユーザーの連携に失敗しました:", dbError);
            setError("メール認証は完了しましたが、ユーザー情報の連携に失敗しました。");
            return;
          }

  // DB連携完了後にホーム画面へ遷移する
  router.replace("/");
  return;
}
      } catch (autoLoginError) {
        // 自動ログインに失敗してもメール認証は完了している
        console.error("自動ログインに失敗しました", autoLoginError);
      }
    }
    // 自動ログインできなかった場合は通常のログイン画面へ移動する
    router.replace("/login");
  } catch (error) {
    console.error("メール認証に失敗しました:", error);

    // メール認証処理のエラーを日本語にして画面に表示する
    setError(getAuthErrorMessage(error, "confirmSignUp"));
  } finally {
    // 認証処理の終了後、ローディング状態を解除する
    setIsLoading(false);
  }
};

  // 確認コードを再送し、古いコードの入力を消す
  const handleResend = async () => {
    if (isLoading || isResending) return;

    setIsResending(true);
    setError("");
    setResendMessage("");

    try {
      await resendConfirmationCode(email);
      setConfirmationCode("");
      setResendMessage("確認コードを再送しました。メールに届いた新しいコードを入力してください。");
    } catch (error) {
      console.error("確認コードの再送に失敗しました:", error);
      setError(getAuthErrorMessage(error, "resendCode"));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* 認証対象のメールアドレス */}
      <div>
        <label
          htmlFor="email"
          className="mb-2 block text-sm font-semibold text-gray-800"
        >
          メールアドレス
        </label>
        <input
          id="email"
          type="email"
          value={email}
          readOnly
          className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2.5 text-gray-800 outline-none"
        />
      </div>

      {/* メールで受信した確認コード */}
      <div>
        <label
          htmlFor="confirmationCode"
          className="mb-2 block text-sm font-semibold text-gray-800"
        >
          確認コード
        </label>
        <input
          id="confirmationCode"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          value={confirmationCode}
          onChange={(event) => setConfirmationCode(event.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />
      </div>

      {/* エラーメッセージ */}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {/* 再送の完了メッセージ */}
      {resendMessage && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
        >
          {resendMessage}
        </p>
      )}

      {/* メール認証ボタン */}
      <button
        type="submit"
        disabled={isLoading || isResending || !email}
        className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
      >
        {isLoading ? "認証中..." : "メール認証"}
      </button>

      {/* 確認コードの再送ボタン */}
      <button
        type="button"
        onClick={handleResend}
        disabled={isLoading || isResending || !email}
        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-900 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isResending ? "再送中..." : "確認コードを再送"}
      </button>
    </form>
  );
}