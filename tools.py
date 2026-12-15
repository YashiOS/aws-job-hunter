import requests
import redis
import json
from pydantic import BaseModel, Field

class JobsModel(BaseModel):
    id: int
    title: str
    company: str = Field(alias="company_name")
    location: str = Field(alias="candidate_required_location")
    job_type: str
    salary: str
    tags: list[str]
    posted: str = Field(alias="publication_date")
    url: str
    source: str = "Remotive"

r = redis.Redis(host='localhost', port=6379, db=0)


def fetch_remotive_jobs():
    url = "https://remotive.com/api/remote-jobs?category=software-dev"
    response = requests.get(url)
    response.raise_for_status()
    return response.json()

def clean_jobs():
    data = fetch_remotive_jobs()
    raw_jobs = data["jobs"]

    cleaned = []

    for raw in raw_jobs:
        jobs = JobsModel.model_validate(raw)
        cleaned.append(jobs.model_dump())

    return cleaned


def get_jobs():
    cached = r.get("remotive")
    if cached:
        return json.loads(cached)
    
    jobs = clean_jobs()
    r.set("remotive", json.dumps(jobs), ex=6 * 60 * 60)
    return jobs


def search_remote_jobs(query: str, location: str | None = None, limit: int = 5) -> list[dict]:
    jobs = get_jobs()
    split_query = query.lower().split()
    matches = []

    for job in jobs:
        text = (job["title"] + " " + " ".join(job["tags"])).lower()

        score = sum(1 for w in split_query if w in text)

        if score == 0:
            continue

        if location:
            job_loc = job["location"].lower()
            if location.lower() not in job_loc and "worldwide" not in job_loc:
                continue


        matches.append((score, job))    

    matches.sort(key=lambda m: m[0], reverse=True)    

    return [job for score, job in matches[:limit]]



if __name__ == "__main__":
    results = search_remote_jobs("python")
    if not results:
        print("No matching jobs")
    for job in results:
        print(job["title"], "|", job["location"], "|", job["url"])


