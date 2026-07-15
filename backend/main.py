"""
FastAPI server for the CDA Transit AI Trip Planner.
Exposes POST /api/chat for the React frontend.
"""

import os
import re
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from langchain_core.messages import HumanMessage, AIMessage
from agent import get_agent
import uvicorn

app = FastAPI(title="CDA Transit AI Trip Planner")

app.add_middleware(
    CORSMiddleware,
    # TODO: replace YOUR-VERCEL-APP with your real Vercel domain once deployed,
    # or add it here after your first deploy.
    allow_origins=[
        "http://localhost:3000",
        "https://YOUR-VERCEL-APP.vercel.app",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = []


class ChatResponse(BaseModel):
    reply: str
    route_highlights: list[str] = []
    error: str = None
    error_detail: str = None


def extract_route_ids(text: str) -> list[str]:
    return list(set(re.findall(r"\b(FR-\d+A?|FRB-\d+)\b", text)))


@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    print(f"\n[Incoming Request]: {request.message}")
    agent = get_agent()

    messages = []
    for msg in request.history[-10:]:
        cls = HumanMessage if msg.role == "user" else AIMessage
        messages.append(cls(content=msg.content))
    messages.append(HumanMessage(content=request.message))

    print(f"[Full Context Sent to Agent]:\n{messages}")

    try:
        result = await agent.ainvoke({"messages": messages})
        print(f"\n[Raw Agent Result]:\n{result}")
        
        reply_content = result["messages"][-1].content
        
        # Ensure reply_content is a string (LangChain content can sometimes be a list)
        if isinstance(reply_content, list):
            reply = " ".join([str(part.get("text", part)) if isinstance(part, dict) else str(part) for part in reply_content])
        else:
            reply = str(reply_content)

        return ChatResponse(reply=reply, route_highlights=extract_route_ids(reply))
    except Exception as e:
        error_str = str(e)
        friendly_msg = "I'm having trouble connecting to my brain right now. "
        
        if "429" in error_str or "RESOURCE_EXHAUSTED" in error_str:
            friendly_msg += "I've hit a rate limit. Please try again in a few seconds!"
        elif "quota" in error_str.lower():
            friendly_msg += "The API quota has been exceeded."
        else:
            friendly_msg += "Something went wrong on the server."

        return ChatResponse(
            reply=friendly_msg,
            route_highlights=[],
            error="API_ERROR",
            error_detail=error_str
        )


@app.get("/api/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
