import os
from dotenv import load_dotenv
from supabase import create_client
from pathlib import Path

load_dotenv(
    Path(__file__).resolve().parents[1] / ".env"
)


def get_supabase_client():

    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_KEY")

    if not url or not key:
        raise ValueError(
            "Supabase credentials are missing."
        )

    return create_client(url, key)


def get_authenticated_client(access_token):

    if not access_token:
        raise ValueError(
            "Authentication required."
        )

    client = get_supabase_client()

    user = client.auth.get_user(
        access_token
    ).user

    if not user:
        raise ValueError(
            "Invalid user session."
        )

    client.postgrest.auth(access_token)

    return client


def get_trusted_backend_client():

    url = os.getenv("SUPABASE_URL")
    secret_key = os.getenv("SUPABASE_SECRET_KEY")

    if not url or not secret_key:
        raise RuntimeError(
            "Trusted backend credentials are missing."
        )

    if not secret_key.startswith("sb_secret_"):
        raise RuntimeError(
            "Invalid backend secret key format."
        )

    return create_client(url, secret_key)