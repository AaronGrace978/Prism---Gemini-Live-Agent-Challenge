"""PRISM Backend — FastAPI + ADK Streaming server."""

from __future__ import annotations

import asyncio
import base64
import json
import logging
import os
import traceback

from dotenv import load_dotenv
load_dotenv()

from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from google.adk.runners import Runner
from google.adk.agents.run_config import RunConfig, StreamingMode
from google.adk.agents.live_request_queue import LiveRequestQueue
from google.adk.sessions import InMemorySessionService
from google.genai import types

from app.config import APP_NAME, FRONTEND_URL, BACKEND_PORT
from app.prism_agent.agent import create_agent
from app.models.gemini_models import AVAILABLE_MODELS, DEFAULT_MODEL
from app.api.cases import router as cases_router
from app.services.case_service import case_service

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("prism")

session_service = InMemorySessionService()

_runners: dict[str, Runner] = {}


def get_runner(model_id: str | None = None) -> Runner:
    """Get or create a Runner for the given model."""
    mid = model_id or DEFAULT_MODEL
    if mid not in _runners:
        agent = create_agent(mid)
        _runners[mid] = Runner(
            app_name=APP_NAME,
            agent=agent,
            session_service=session_service,
        )
    return _runners[mid]


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("PRISM backend starting up")
    yield
    logger.info("PRISM backend shutting down")


app = FastAPI(
    title="PRISM — Investigative Intelligence Platform",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cases_router)


@app.get("/api/health")
async def health():
    return {"status": "ok", "agent": "prism"}


@app.get("/api/models")
async def list_models():
    return {"models": AVAILABLE_MODELS, "default": DEFAULT_MODEL}


# ── WebSocket streaming endpoint ──────────────────────────────────────


@app.websocket("/ws/{user_id}/{session_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str, session_id: str, model: str | None = None):
    await websocket.accept()
    runner = get_runner(model)
    logger.info(f"WS connected: user={user_id} session={session_id} model={model or DEFAULT_MODEL}")

    run_config = RunConfig(
        streaming_mode=StreamingMode.BIDI,
        response_modalities=["AUDIO"],
        input_audio_transcription=types.AudioTranscriptionConfig(),
        output_audio_transcription=types.AudioTranscriptionConfig(),
        session_resumption=types.SessionResumptionConfig(),
    )

    session = await session_service.get_session(
        app_name=APP_NAME, user_id=user_id, session_id=session_id,
    )
    if not session:
        await session_service.create_session(
            app_name=APP_NAME, user_id=user_id, session_id=session_id,
        )

    live_request_queue = LiveRequestQueue()

    async def upstream():
        """Read messages from the WebSocket client and feed them into the ADK queue."""
        try:
            while True:
                raw = await websocket.receive()

                if raw.get("text"):
                    data = json.loads(raw["text"])
                    msg_type = data.get("type", "text")

                    if msg_type == "text":
                        content = types.Content(
                            parts=[types.Part(text=data.get("text", ""))],
                        )
                        live_request_queue.send_content(content)

                    elif msg_type == "audio":
                        audio_bytes = base64.b64decode(data["data"])
                        blob = types.Blob(
                            mime_type="audio/pcm;rate=16000",
                            data=audio_bytes,
                        )
                        live_request_queue.send_realtime(blob)

                    elif msg_type == "image":
                        image_bytes = base64.b64decode(data["data"])
                        mime = data.get("mime_type", "image/jpeg")
                        blob = types.Blob(mime_type=mime, data=image_bytes)
                        live_request_queue.send_realtime(blob)

                elif raw.get("bytes"):
                    blob = types.Blob(
                        mime_type="audio/pcm;rate=16000",
                        data=raw["bytes"],
                    )
                    live_request_queue.send_realtime(blob)

        except WebSocketDisconnect:
            logger.info(f"WS disconnected: user={user_id}")
        except Exception as exc:
            logger.error(f"Upstream error: {exc}\n{traceback.format_exc()}")

    async def downstream():
        """Read ADK events and push them to the WebSocket client."""
        try:
            async for event in runner.run_live(
                user_id=user_id,
                session_id=session_id,
                live_request_queue=live_request_queue,
                run_config=run_config,
            ):
                try:
                    # Build a JSON payload from the event
                    event_dict = json.loads(
                        event.model_dump_json(exclude_none=True, by_alias=True)
                    )

                    # If the agent called a tool, broadcast the case state update
                    if _has_tool_calls(event_dict):
                        active = case_service.active_case
                        if active:
                            event_dict["_case_update"] = json.loads(
                                active.model_dump_json(exclude_none=True)
                            )

                    await websocket.send_text(json.dumps(event_dict))
                except Exception as send_err:
                    logger.error(f"Send error: {send_err}")
                    break
        except Exception as exc:
            logger.error(f"Downstream error: {exc}\n{traceback.format_exc()}")

    try:
        await asyncio.gather(upstream(), downstream(), return_exceptions=True)
    finally:
        live_request_queue.close()
        logger.info(f"WS session ended: user={user_id} session={session_id}")


def _has_tool_calls(event_dict: dict) -> bool:
    parts = event_dict.get("content", {}).get("parts", [])
    return any("functionCall" in p or "function_call" in p for p in parts)


# ── Text-only WebSocket for non-audio mode ────────────────────────────


@app.websocket("/ws/text/{user_id}/{session_id}")
async def text_websocket_endpoint(websocket: WebSocket, user_id: str, session_id: str, model: str | None = None):
    await websocket.accept()
    runner = get_runner(model)
    logger.info(f"Text WS connected: user={user_id} session={session_id} model={model or DEFAULT_MODEL}")

    run_config = RunConfig(
        streaming_mode=StreamingMode.BIDI,
        response_modalities=["TEXT"],
    )

    session = await session_service.get_session(
        app_name=APP_NAME, user_id=user_id, session_id=session_id,
    )
    if not session:
        await session_service.create_session(
            app_name=APP_NAME, user_id=user_id, session_id=session_id,
        )

    live_request_queue = LiveRequestQueue()

    async def upstream():
        try:
            while True:
                raw = await websocket.receive_text()
                data = json.loads(raw)

                if data.get("type") == "text":
                    content = types.Content(
                        parts=[types.Part(text=data.get("text", ""))],
                    )
                    live_request_queue.send_content(content)

                elif data.get("type") == "image":
                    image_bytes = base64.b64decode(data["data"])
                    mime = data.get("mime_type", "image/jpeg")
                    content = types.Content(
                        parts=[types.Part(inline_data=types.Blob(mime_type=mime, data=image_bytes))],
                    )
                    live_request_queue.send_content(content)

        except WebSocketDisconnect:
            pass
        except Exception as exc:
            logger.error(f"Text upstream error: {exc}")

    async def downstream():
        try:
            async for event in runner.run_live(
                user_id=user_id,
                session_id=session_id,
                live_request_queue=live_request_queue,
                run_config=run_config,
            ):
                try:
                    event_dict = json.loads(
                        event.model_dump_json(exclude_none=True, by_alias=True)
                    )
                    if _has_tool_calls(event_dict):
                        active = case_service.active_case
                        if active:
                            event_dict["_case_update"] = json.loads(
                                active.model_dump_json(exclude_none=True)
                            )
                    await websocket.send_text(json.dumps(event_dict))
                except Exception:
                    break
        except Exception as exc:
            logger.error(f"Text downstream error: {exc}")

    try:
        await asyncio.gather(upstream(), downstream(), return_exceptions=True)
    finally:
        live_request_queue.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=BACKEND_PORT, reload=True)
