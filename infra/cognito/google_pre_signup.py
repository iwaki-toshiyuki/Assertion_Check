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


def find_user(pool_id, email):
    # メールのサインインエイリアスを照合し、ListUsersの反映遅延を避ける。
    try:
        return cognito.admin_get_user(UserPoolId=pool_id, Username=email)
    except ClientError as error:
        if error.response["Error"]["Code"] == "UserNotFoundException":
            return None
        raise RuntimeError("Account verification is temporarily unavailable.") from None


def has_google_registration(pool_id, email):
    # Google の単独ユーザーはメールエイリアスで AdminGetUser できない場合がある。
    # Gmail のアドレスは大文字小文字を区別せず、Google からは小文字で保存される。
    escaped_email = email.lower().replace("\\", "\\\\").replace('"', '\\"')
    pages = cognito.get_paginator("list_users").paginate(
        UserPoolId=pool_id, Filter=f'email = "{escaped_email}"',
    )
    try:
        return any(
            user.get("UserStatus") == "EXTERNAL_PROVIDER"
            and user["Username"].lower().startswith("google_")
            for page in pages
            for user in page["Users"]
        )
    except ClientError:
        raise RuntimeError("Account verification is temporarily unavailable.") from None


def handler(event, _context):
    trigger = event["triggerSource"]
    if trigger not in ("PreSignUp_SignUp", "PreSignUp_ExternalProvider"):
        return event
    is_google_signup = trigger == "PreSignUp_ExternalProvider"
    if is_google_signup and not event["userName"].lower().startswith("google_"):
        return event

    attributes = event["request"]["userAttributes"]
    email = attributes.get("email", "").strip()
    if is_google_signup and (not email or attributes.get("email_verified") != "true"):
        raise ValueError("Google account email verification is required.")
    if not email:
        return event

    if not is_google_signup:
        if email.lower().endswith("@gmail.com") and has_google_registration(event["userPoolId"], email):
            raise ValueError("GOOGLE_ACCOUNT_ALREADY_REGISTERED")
        return event

    existing = find_user(event["userPoolId"], email)
    if existing is None:
        if allowed_emails is not None and email.lower() not in allowed_emails:
            raise ValueError("Google signup is limited to test accounts.")
        return event

    # 登録済みユーザーは、すでに紐づけたGoogleの識別子と一致する場合だけ通す。
    existing_attributes = {item["Name"]: item["Value"] for item in existing["UserAttributes"]}
    google_sub = event["userName"].split("_", 1)[1]
    identities = json.loads(existing_attributes.get("identities", "[]"))
    if any(identity.get("providerName") == "Google" and identity.get("userId") == google_sub
           for identity in identities):
        return event

    # 同じメールがあっても自動で連携せず、既存アカウントの本人確認に誘導する。
    raise ValueError("Sign in with email first to request Google account linking.")
