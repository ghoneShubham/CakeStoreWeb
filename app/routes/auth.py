import json
import secrets

from fastapi import APIRouter, Header, HTTPException

from app.database import fetch_rows, get_db
from app.schemas import LoginRequest, ProfileUpdate
from app.security import find_user_by_token, hash_password, hash_token

router = APIRouter(prefix="/api", tags=["auth"])


@router.post("/auth/{mode}")
def authenticate(mode: str, credentials: LoginRequest):
    email = credentials.email.lower()
    raw_token = secrets.token_urlsafe(32)

    with get_db() as conn:
        with conn.transaction():
            conn.execute("SELECT pg_advisory_xact_lock(1)")
            user = next((u for u in fetch_rows(conn, "users") if u["email"] == email), None)

            if mode == "register":
                if user:
                    raise HTTPException(400, "That email is already registered. Log in instead.")
                salt = secrets.token_hex(16)
                user = {
                    "email": email,
                    "salt": salt,
                    "hash": hash_password(credentials.password, salt),
                }
                user["id"] = conn.execute(
                    "INSERT INTO users(data) VALUES('{}') RETURNING id"
                ).fetchone()[0]
            elif mode == "login":
                if not user or not secrets.compare_digest(
                    user["hash"],
                    hash_password(credentials.password, user["salt"]),
                ):
                    raise HTTPException(401, "Wrong email or password.")
            else:
                raise HTTPException(404, "Unknown auth mode.")

            user_id = user.pop("id")
            user["token"] = hash_token(raw_token)
            conn.execute(
                "UPDATE users SET data=%s WHERE id=%s",
                (json.dumps(user), user_id),
            )

    return {"token": raw_token}


@router.get("/me")
def get_profile(x_token: str = Header("")):
    with get_db() as conn:
        user = find_user_by_token(conn, x_token)
        if not user:
            raise HTTPException(401, "Please log in.")
        orders = [o for o in fetch_rows(conn, "orders") if o.get("user_id") == user["id"]]

    profile_fields = ("email", *ProfileUpdate.model_fields)
    return {**{key: user.get(key, "") for key in profile_fields}, "orders": orders}


@router.put("/me")
def update_profile(profile: ProfileUpdate, x_token: str = Header("")):
    with get_db() as conn:
        user = find_user_by_token(conn, x_token)
        if not user:
            raise HTTPException(401, "Please log in.")

        user_id = user.pop("id")
        updated = {**user, **profile.model_dump()}
        conn.execute(
            "UPDATE users SET data=%s WHERE id=%s",
            (json.dumps(updated), user_id),
        )

    return {}
