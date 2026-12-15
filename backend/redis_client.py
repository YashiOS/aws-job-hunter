import os
import redis
from dotenv import load_dotenv

load_dotenv()

# Upstash needs TLS, so REDIS_URL should start with rediss://
r = redis.Redis.from_url(os.environ["REDIS_URL"], decode_responses=True)
