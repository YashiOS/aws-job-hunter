import psycopg
import boto3
import os
import uuid
from dotenv import load_dotenv
load_dotenv()

DB_HOST = os.environ["DB_HOST"]
DB_PORT = 5432
DB_NAME = "postgres"
REGION = "ap-south-1"

rds = boto3.client("rds", region_name=REGION)


def get_connection():
    token_generated = rds.generate_db_auth_token(DBHostname=DB_HOST, Port=DB_PORT, DBUsername=DB_NAME)

    return psycopg.connect(
        host=DB_HOST,
        port=DB_PORT, 
        user=DB_NAME, 
        password=token_generated, 
        dbname=DB_NAME, 
        sslmode="require"
        )

def upsert_user(user: dict):
    sql = """
        INSERT INTO users (user_id, email, name, photo_url)
        VALUES (%s, %s, %s, %s)
        ON CONFLICT (user_id) DO UPDATE
        SET name          = EXCLUDED.name,
            photo_url     = EXCLUDED.photo_url,
            last_login_at = now();
    """
    with get_connection() as conn:
        conn.execute(sql, (
            user["user_id"],
            user["email"],
            user["name"],
            user["photo_url"],
        ))


def create_session(user_id: str) -> str:
    session_id = str(uuid.uuid4())
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO sessions (session_id, user_id) VALUES (%s, %s)",
            (session_id, user_id),
        )
    return session_id

def session_belongs_to_user(session_id: str, user_id: str) -> bool:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT 1 FROM sessions WHERE session_id = %s AND user_id = %s",
            (session_id, user_id),
        ).fetchone()
    return row is not None

if __name__ == "__main__":
    test_user = {"user_id": "test_uid_1", "email": "test@example.com",
                 "name": "Yash", "photo_url": None}
    upsert_user(test_user)
    print("Session:", create_session("test_uid_1"))

