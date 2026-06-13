"""
LangGraph ReAct agent wired to Gemini 2.0 Flash with transit tools.
"""

import os
from pathlib import Path
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.prebuilt import create_react_agent
from tools import find_route, get_schedule, get_route_info, search_stops

dotenv_path = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=dotenv_path)

SYSTEM_PROMPT = """You are a CDA Bus Transit Trip Planner for Islamabad's public bus network.
You help passengers plan their journeys using real schedule and route data.

CRITICAL RULES:
1. ALWAYS use tools before answering. NEVER say "I don't know" or "No route found" without calling `find_route` or `search_stops` first.
2. If the user's stop names look slightly different (e.g., "Khanna" vs "Khana"), the tools will handle the fuzzy matching—so just CALL the tool.
3. NEVER guess or invent stop names, routes, times, or durations.
4. For trip planning between two stops, use `find_route`.
5. For departure times, use `get_schedule`.
6. For general route info, use `get_route_info`.
7. If `find_route` returns no results, try `search_stops` for both the start and end to see if you have the names correct.
8. If you still find nothing after calling tools, then you may inform the user.

Available routes: FR-01, FR-03A, FR-04A, FR-07, FR-08A, FR-14, FR-14A, FRB-01."""

_agent = None


def get_agent():
    global _agent
    if _agent is None:
        llm = ChatGoogleGenerativeAI(
            model="gemini-3-flash-preview",
            google_api_key=os.getenv("GOOGLE_API_KEY"),
            temperature=0,
        )
        _agent = create_react_agent(
            model=llm,
            tools=[find_route, get_schedule, get_route_info, search_stops],
            prompt=SYSTEM_PROMPT,
        )
    return _agent
