import json
from collections.abc import AsyncIterator

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse

from app.modules.faq.excel import FaqFileError
from app.modules.faq.openrouter import ModelTimedOut, ModelUnavailable
from app.modules.faq.schemas import AnswerResponse, Question
from app.modules.faq.service import AskFaq

router = APIRouter(prefix="/api", tags=["FAQ"])


def _check_limit(request: Request) -> None:
    if wait := request.app.state.limiter.retry_after("ask"):
        raise HTTPException(429, "So‘rovlar ko‘p.", headers={"Retry-After": str(wait)})


@router.post("/ask")
async def ask(data: Question, request: Request) -> AnswerResponse:
    _check_limit(request)
    faq: AskFaq = request.app.state.faq
    try:
        return await faq.execute(data.question, data.history)
    except FaqFileError as exc:
        raise HTTPException(503, "FAQ manbasini o‘qib bo‘lmadi.") from exc
    except ModelTimedOut as exc:
        raise HTTPException(504, "Model javobi vaqtida kelmadi.") from exc
    except ModelUnavailable as exc:
        raise HTTPException(502, "Modeldan tekshirilgan javob olinmadi.") from exc


def _line(**event: object) -> str:
    return json.dumps(event, ensure_ascii=False) + "\n"


@router.post("/ask/stream")
async def ask_stream(data: Question, request: Request) -> StreamingResponse:
    """NDJSON: `delta` (javobning hozirgi matni), oxirida `done` yoki `error`."""
    _check_limit(request)
    faq: AskFaq = request.app.state.faq
    try:
        rows = await faq.rows(data.question, data.history)
    except FaqFileError as exc:
        raise HTTPException(503, "FAQ manbasini o‘qib bo‘lmadi.") from exc

    async def events() -> AsyncIterator[str]:
        try:
            async for event in faq.stream(data.question, rows, data.history):
                if isinstance(event, str):
                    yield _line(type="delta", answer=event)
                else:
                    yield _line(type="done", answer=event.model_dump())
        except ModelTimedOut:
            yield _line(type="error", status=504)
        except ModelUnavailable:
            yield _line(type="error", status=502)

    return StreamingResponse(
        events(),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )
