import { confirmResetPassword, resetPassword } from "aws-amplify/auth";

// パスワード再設定の確認コードを、登録したメールアドレスへ送信する
export async function requestPasswordReset(email: string) {
  return resetPassword({ username: email });
}

// パスワード再設定の確定時に必要な入力情報
type ConfirmPasswordResetInput = {
  email: string;
  confirmationCode: string;
  newPassword: string;
};

// メールで受信した確認コードと新しいパスワードをCognitoに送信する
export async function confirmPasswordReset({
  email,
  confirmationCode,
  newPassword,
}: ConfirmPasswordResetInput) {
  await confirmResetPassword({
    username: email,
    confirmationCode,
    newPassword,
  });
}
