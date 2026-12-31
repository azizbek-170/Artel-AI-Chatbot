import asyncio
from collections.abc import AsyncIterator, Sequence
from pathlib import Path

from app.modules.faq.excel import read_faq
from app.modules.faq.openrouter import ModelAnswer, OpenRouterChat
from app.modules.faq.schemas import AnswerResponse, ChatTurn, FaqRow, Source, TokenUsage
from app.modules.faq.search import select_rows


class AskFaq:
    def __init__(self, excel_path: Path, chat: OpenRouterChat, max_rows: int = 40):
        self.excel_path = excel_path
        self.chat = chat
        self.max_rows = max_rows

    async def rows(self, question: str, history: list[ChatTurn]) -> list[FaqRow]:
        rows = await asyncio.to_thread(read_faq, self.excel_path)
        return select_rows(question, rows, history, self.max_rows)

    async def execute(self, question: str, history: list[ChatTurn]) -> AnswerResponse:
        rows = await self.rows(question, history)
        reply, usage = await self.chat.answer(question, rows, history)
        return _response(reply, rows, usage)

    async def stream(
        self, question: str, rows: Sequence[FaqRow], history: list[ChatTurn]
    ) -> AsyncIterator[str | AnswerResponse]:
        async for event in self.chat.stream(question, rows, history):
            if isinstance(event, str):
                yield event
            else:
                reply, usage = event
                yield _response(reply, rows, usage)


def _response(
    reply: ModelAnswer, rows: Sequence[FaqRow], usage: TokenUsage | None
) -> AnswerResponse:
    rows_by_id = {row.id: row for row in rows}
    cited_rows = [rows_by_id[entry_id] for entry_id in reply.ids]
    return AnswerResponse(
        status="found" if cited_rows else "not_found",
        answer=reply.answer,
        sources=[
            Source(id=row.id, model=row.model, cells=row.cells, url=row.url, section=row.section)
            for row in cited_rows
        ],
        usage=usage,
    )
