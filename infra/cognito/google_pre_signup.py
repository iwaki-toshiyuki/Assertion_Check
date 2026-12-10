"""Cognito pre-sign-up guard for Google in a pool with email sign-in."""

import json
import os

import boto3
from botocore.exceptions import ClientError

cognito = boto3.client("cognito-idp")
# 設定がある環境では、限定テスト用にGoogleでの新規登録先を絞る。
tester_allowlist = os.environ.get("GOOGLE_SIGNUP_ALLOWED_EMAILS")
allowed_emails = None if tester_allowlist is None else {
    email.strip().lower() for email in tester_allowlist.split(",") if email.strip()
}


def handler(event, _context):
    # Googleからの初回登録だけを検査し、通常のメール登録やほかの認証元には適用しない。
    if event["triggerSource"] != "PreSignUp_ExternalProvider":
        return event
    if not event["userName"].lower().startswith("google_"):
        return event

    attributes = event["request"]["userAttributes"]
    email = attributes.get("email", "").strip()
    # メールの所有確認が済んだGoogleアカウントだけを照合対象にする。
    if not email or attributes.get("email_verified") != "true":
        raise ValueError("Google account email verification is required.")

    # Both Assertion Check pools accept email as a sign-in alias and ignore case.
    # AdminGetUser avoids the replication delay of ListUsers.
    try:
        existing = cognito.admin_get_user(UserPoolId=event["userPoolId"], Username=email)
    except ClientError as error:
        if error.response["Error"]["Code"] == "UserNotFoundException":
            # テスト用の許可リストは、Cognitoにユーザーがいない新規登録に適用する。
            if allowed_emails is not None and email.lower() not in allowed_emails:
                raise ValueError("Google signup is limited to test accounts.") from None
            return event
        # 照会エラー時は、既存ユーザーの有無を判断できないため登録を止める。
        raise RuntimeError("Account verification is temporarily unavailable.") from None
    # 登録済みユーザーは、すでに紐づけたGoogleの識別子と一致する場合だけ通す。
    existing_attributes = {item["Name"]: item["Value"] for item in existing["UserAttributes"]}
    google_sub = event["userName"].split("_", 1)[1]
    identities = json.loads(existing_attributes.get("identities", "[]"))
    if any(identity.get("providerName") == "Google" and identity.get("userId") == google_sub
           for identity in identities):
        return event

    # 同じメールがあっても自動で連携せず、既存アカウントの本人確認に誘導する。
    raise ValueError("Sign in with email first to request Google account linking.")
