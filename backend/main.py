from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum
from agent import run_agent
from auth import get_current_user
from db import upsert_user, create_session, session_belongs_to_user

app = FastAPI(title="Job Agent")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str
    session_id: str


class ChatResponse(BaseModel):
    reply: str
    session_id: str


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/auth/login")
def login(user: dict = Depends(get_current_user)):
    upsert_user(user)
    session_id = create_session(user["user_id"])
    return {"user_id": user["user_id"], "name": user["name"], "session_id": session_id}


@app.post("/chat", response_model=ChatResponse)
def chat_agent(req: ChatRequest, user: dict = Depends(get_current_user)):
    if not session_belongs_to_user(req.session_id, user["user_id"]):
        raise HTTPException(status_code=403, detail="Not your session")

    try:
        reply = run_agent(query=req.message, session_id=req.session_id)
    except Exception as e:
        print("Agent error:", e)
        raise HTTPException(status_code=502, detail="Agent failed")

    return ChatResponse(reply=reply, session_id=req.session_id)


handler = Mangum(app)
