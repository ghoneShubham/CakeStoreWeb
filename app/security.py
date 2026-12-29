import hashlib
import secrets

from fastapi import Header, HTTPException

from app.config import ADMIN_KEY
from app.database import fetch_rows


def hash_password(password: str, salt: str) -> str:
    """Hash a password with PBKDF2-HMAC-SHA256 using a hex-encoded salt."""
    return hashlib.pbkdf2_hmac(
        "sha256",
        password.encode(),
        bytes.fromhex(salt),
        200_000,
    ).hex()


def hash_token(token: str) -> str:
    """Return the SHA-256 hex digest used to store session tokens."""
    return hashlib.sha256(token.encode()).hexdigest()


def find_user_by_token(conn, token: str) -> dict | None:
    """Look up a user matching the raw session token, or None if missing/invalid."""
    if not token:
        return None
    token_hash = hash_token(token)
    return next(
        (user for user in fetch_rows(conn, "users") if user.get("token") == token_hash),
        None,
    )


def require_admin(x_admin_key: str = Header("")) -> None:
    """FastAPI dependency that validates the X-Admin-Key header."""
    if not ADMIN_KEY or not secrets.compare_digest(
        x_admin_key.encode(),
        ADMIN_KEY.encode(),
    ):
        raise HTTPException(401, "Wrong admin key")
