import redis
import json

r = redis.Redis("localhost", port=6379, decode_responses=True)
TTL_SECONDS=3600

def save_history(session_id, messages):
    key = f"chat:{session_id}"
    value = json.dumps(messages)
    r.set(key, value, ex=TTL_SECONDS)

def get_history(session_id):
    key = f"chat:{session_id}"
    value = r.get(key)

    if value is None:
        return []

    return json.loads(value)

