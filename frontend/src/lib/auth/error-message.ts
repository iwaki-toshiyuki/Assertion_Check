type AuthAction =
  | "login"
  | "signUp"
  | "confirmSignUp"
  | "resendCode"
  | "resetPassword"
  | "confirmResetPassword";

const invalidCredentials = "メールアドレスまたはパスワードが正しくありません。";
const tooManyAttempts = "試行回数が上限に達しました。しばらく時間をおいてから、もう一度お試しください。";

// どの操作でも同じ意味になるエラー
const commonMessages: Record<string, string> = {
  NetworkError: "通信に失敗しました。インターネット接続を確認して、もう一度お試しください。",
  LimitExceededException: tooManyAttempts,
  TooManyRequestsException: tooManyAttempts,
  TooManyFailedAttemptsException: tooManyAttempts,
};

// 同じエラー名でも操作によって意味が変わるため、操作ごとに文言を分ける
const actionMessages: Record<AuthAction, Record<string, string>> = {
  login: {
    // 登録の有無を推測されないよう、未登録とパスワード誤りを同じ文言にする
    NotAuthorizedException: invalidCredentials,
    UserNotFoundException: invalidCredentials,
    InvalidParameterException: invalidCredentials,
    PasswordResetRequiredException: "パスワードの再設定が必要です。「パスワードをお忘れの方」から再設定してください。",
    UserAlreadyAuthenticatedException: "すでにログインしています。ページを再読み込みしてください。",
  },
  signUp: {
    UsernameExistsException: "このメールアドレスはすでに登録されています。ログインしてください。",
    InvalidPasswordException: "パスワードは8文字以上で、大文字・小文字・数字・記号を含めてください。",
    InvalidParameterException: "入力内容の形式が正しくありません。メールアドレスとパスワードを確認してください。",
    CodeDeliveryFailureException: "確認コードを送信できませんでした。メールアドレスを確認してください。",
  },
  confirmSignUp: {
    CodeMismatchException: "確認コードが正しくありません。メールに記載されたコードを確認してください。",
    ExpiredCodeException: "確認コードが無効か、有効期限が切れています。「確認コードを再送」から新しいコードを受け取ってください。",
    InvalidParameterException: "確認コードの形式が正しくありません。",
    NotAuthorizedException: "メール認証を完了できませんでした。すでに認証済みの場合は、ログインしてください。",
    AliasExistsException: "このメールアドレスは、別のアカウントですでに使われています。",
  },
  resendCode: {
    // Cognitoは、認証済みのアカウントへの再送をこのエラーで拒否する
    InvalidParameterException: "確認コードを再送できませんでした。すでに認証済みの場合は、ログインしてください。",
    CodeDeliveryFailureException: "確認コードを送信できませんでした。メールアドレスを確認してください。",
  },
  resetPassword: {
    // Cognitoは、メール認証が済んでいないアカウントやGoogleのみのアカウントをこのエラーで拒否する
    InvalidParameterException: "このアカウントではパスワードを再設定できません。メール認証が済んでいるか、Googleでログインできないかをご確認ください。",
    NotAuthorizedException: "このアカウントではパスワードを再設定できません。",
    CodeDeliveryFailureException: "確認コードを送信できませんでした。メールアドレスを確認してください。",
  },
  confirmResetPassword: {
    CodeMismatchException: "確認コードが正しくありません。メールに記載されたコードを確認してください。",
    ExpiredCodeException: "確認コードが無効か、有効期限が切れています。「確認コードを再送」から新しいコードを受け取ってください。",
    InvalidPasswordException: "パスワードは8文字以上で、大文字・小文字・数字・記号を含めてください。",
    InvalidParameterException: "入力内容の形式が正しくありません。確認コードとパスワードを確認してください。",
    // 未登録のメールアドレスでも、コード誤りと同じ文言にして登録の有無を推測されないようにする
    UserNotFoundException: "確認コードが正しくありません。メールに記載されたコードを確認してください。",
  },
};

const fallbackMessages: Record<AuthAction, string> = {
  login: "ログインに失敗しました。時間をおいて、もう一度お試しください。",
  signUp: "新規登録に失敗しました。時間をおいて、もう一度お試しください。",
  confirmSignUp: "メール認証に失敗しました。時間をおいて、もう一度お試しください。",
  resendCode: "確認コードを再送できませんでした。時間をおいて、もう一度お試しください。",
  resetPassword: "確認コードを送信できませんでした。時間をおいて、もう一度お試しください。",
  confirmResetPassword: "パスワードを再設定できませんでした。時間をおいて、もう一度お試しください。",
};

// Cognitoの英語のエラーを、画面に表示する日本語の文言に変換する
export function getAuthErrorMessage(error: unknown, action: AuthAction): string {
  if (!(error instanceof Error)) return fallbackMessages[action];

  // ログインの連続失敗は専用のエラー名がなく、パスワード誤りと同じ名前で返される
  if (
    error.name === "NotAuthorizedException" &&
    error.message.startsWith("Password attempts exceeded")
  ) {
    return tooManyAttempts;
  }

  return (
    actionMessages[action][error.name] ??
    commonMessages[error.name] ??
    fallbackMessages[action]
  );
}
