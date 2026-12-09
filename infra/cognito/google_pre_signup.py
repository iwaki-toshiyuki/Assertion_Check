"""Cognito pre-sign-up guard for Google in a pool with email sign-in."""

import os

import boto3
from botocore.exceptions import ClientError

cognito = boto3.client("cognito-idp")
tester_allowlist = os.environ.get("GOOGLE_SIGNUP_ALLOWED_EMAILS")
allowed_emails = None if tester_allowlist is None else {
    email.strip().lower() for email in tester_allowlist.split(",") if email.strip()
}


def handler(event, _context):
    if event["triggerSource"] != "PreSignUp_ExternalProvider":
        return event
    if not event["userName"].lower().startswith("google_"):
        return event

    attributes = event["request"]["userAttributes"]
    email = attributes.get("email", "").strip()
    if not email or attributes.get("email_verified") != "true":
        raise ValueError("Google account email verification is required.")

    if allowed_emails is not None and email.lower() not in allowed_emails:
        raise ValueError("Google signup is limited to test accounts.")

    # Both Assertion Check pools accept email as a sign-in alias and ignore case.
    # AdminGetUser avoids the replication delay of ListUsers.
    try:
        cognito.admin_get_user(UserPoolId=event["userPoolId"], Username=email)
    except ClientError as error:
        if error.response["Error"]["Code"] == "UserNotFoundException":
            return event
        raise RuntimeError("Account verification is temporarily unavailable.") from None
    raise ValueError("Sign in with email first to request Google account linking.")
