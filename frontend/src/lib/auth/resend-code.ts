import { resendSignUpCode } from "aws-amplify/auth";

// 新規登録の確認コードを、登録したメールアドレスへ再送する
export async function resendConfirmationCode(email: string) {
  await resendSignUpCode({ username: email });
}
