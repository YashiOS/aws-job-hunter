import os
from fastapi import Header, HTTPException
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from dotenv import load_dotenv

load_dotenv()

FIREBASE_PROJECT_ID = os.environ["FIREBASE_PROJECT_ID"]
_request = google_requests.Request()


def verify_token(token: str) -> dict:
    """Firebase ID token verify karo (Google public certs se, koi key file nahi chahiye)."""
    decoded = id_token.verify_firebase_token(token, _request, audience=FIREBASE_PROJECT_ID)
    if decoded.get("iss") != f"https://securetoken.google.com/{FIREBASE_PROJECT_ID}":
        raise ValueError("Wrong token issuer")
    return {
        "user_id": decoded["sub"],
        "email": decoded.get("email"),
        "name": decoded.get("name"),
        "photo_url": decoded.get("picture"),
    }


def get_current_user(authorization: str = Header(...)) -> dict:
    """FastAPI dependency: header se token nikalo, verify karo, user do."""
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")

    token = authorization.removeprefix("Bearer ").strip()
    try:
        return verify_token(token)
    except Exception as e:
        print("Token verify failed:", e)
        detail = "Token expired" if "expired" in str(e).lower() else "Invalid token"
        raise HTTPException(status_code=401, detail=detail)
