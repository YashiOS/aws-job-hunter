from fastapi import FastAPI
from agent import run_agent
app = FastAPI(title="Job Agent")

@app.get("/health")
def health_check():
    return { "status": 200, "message": "working good"}

@app.post("/chat")
def chat_agent(message:str):
    return run_agent(query=message, session_id=985698)