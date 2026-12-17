"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  confirmPasswordReset,
  requestPasswordReset,
} from "@/lib/auth/reset-password";
import { getAuthErrorMessage } from "@/lib/auth/error-message";
import PasswordInput from "@/components/auth/PasswordInput";

// 確認コードと新しいパスワードを受け付け、パスワード再設定を確定する
export default function ResetPasswordConfirmForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // パスワード再設定画面から渡されたメールアドレスを取得する
  const email = searchParams.get("email") ?? "";

  const [confirmationCode, setConfirmationCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // 確認コードの再送処理の状態と、完了メッセージを管理する
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading || isResending) return;

    setError("");
    setResendMessage("");
    setConfirmPasswordError("");

    // パスワードが一致しない場合は、送信せず確認欄へ移動する
    if (newPassword !== confirmPassword) {
      setConfirmPasswordError("パスワードが一致しません。");
      document.getElementById("confirm-new-password")?.focus();
      return;
    }

    setIsLoading(true);

    try {
      await confirmPasswordReset({ email, confirmationCode, newPassword });

      // 新しいパスワードでログインしてもらうため、完了を伝えてログイン画面へ移動する
      router.replace("/login?passwordReset=done");
    } catch (error) {
      console.error("パスワードの再設定に失敗しました:", error);
      setError(getAuthErrorMessage(error, "confirmResetPassword"));
    } finally {
      setIsLoading(false);
    }
  };

  // 確認コードを再送し、古いコードの入力を消す
  const handleResend = async () => {
    if (isLoading || isResending) return;

    setIsResending(true);
    setError("");
    setResendMessage("");

    const resendDone = () => {
      setConfirmationCode("");
      setResendMessage(
        "入力したメールアドレスが登録されている場合は、確認コードを再送しました。メールに届いた新しいコードを入力してください。",
      );
    };

    try {
      await requestPasswordReset(email);
      resendDone();
    } catch (error) {
      // 登録の有無を推測されないよう、未登録でも再送できた場合と同じ表示にする
      if (error instanceof Error && error.name === "UserNotFoundException") {
        resendDone();
        return;
      }

      console.error("確認コードの再送に失敗しました:", error);
      setError(getAuthErrorMessage(error, "resetPassword"));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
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

      <PasswordInput
        id="new-password"
        label="新しいパスワード"
        value={newPassword}
        onChange={setNewPassword}
        autoComplete="new-password"
        minLength={8}
        hint="8文字以上で、大文字・小文字・数字・記号を含めてください。"
      />

      <PasswordInput
        id="confirm-new-password"
        label="新しいパスワード（確認）"
        value={confirmPassword}
        onChange={setConfirmPassword}
        autoComplete="new-password"
        minLength={8}
        hint="同じパスワードをもう一度入力してください。"
        error={confirmPasswordError}
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {resendMessage && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
        >
          {resendMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading || isResending || !email}
        className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
      >
        {isLoading ? "再設定中..." : "パスワードを再設定"}
      </button>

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
