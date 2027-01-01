from pathlib import Path
from types import SimpleNamespace

import pytest
from aiogram import Bot
from aiogram.client.session.base import BaseSession
from aiogram.methods import SendChatAction
from aiogram.types import Chat, Message, Update, User, Voice

from app.modules.bot.handlers import create_router
from app.modules.bot.history import History
from app.modules.bot.pronunciation import spoken_answer
from app.modules.faq.schemas import ChatTurn

pytestmark = pytest.mark.anyio
CHAT = Chat(id=7, type="private")


@pytest.fixture
def anyio_backend():
    return "asyncio"


class RecordingSession(BaseSession):
    """Telegram’ga chiqmaydi: yuborilgan metodlarni tartib bilan yozib boradi."""

    def __init__(self) -> None:
        super().__init__()
        self.calls: list[tuple[str, dict]] = []

    async def make_request(self, bot, method, timeout=None):
        self.calls.append((type(method).__name__, method.model_dump(exclude_none=True)))
        if isinstance(method, SendChatAction):
            return True
        return Message(message_id=1, date=0, chat=CHAT, text="ok")

    async def stream_content(self, *args, **kwargs):  # pragma: no cover
        raise NotImplementedError

    async def close(self) -> None:
        pass


class FakeFaq:
    def __init__(self) -> None:
        self.seen: list[tuple[str, list[ChatTurn]]] = []

    async def execute(self, question: str, history: list[ChatTurn]):
        self.seen.append((question, list(history)))
        return SimpleNamespace(
            answer=f"Javob: {question}", sources=[SimpleNamespace(model="HD-316FN")]
        )


class FakeSpeech:
    def __init__(self, text: str = "HD-316FN necha litr") -> None:
        self.text = text
        self.spoken: list[str] = []

    async def transcribe(self, audio: bytes) -> str:
        return self.text

    async def synthesize(self, text: str) -> bytes:
        self.spoken.append(text)
        return b"ogg"


async def feed(router_args, message: Message) -> RecordingSession:
    from aiogram import Dispatcher

    session = RecordingSession()
    bot = Bot("123456:TEST", session=session)
    dispatcher = Dispatcher()
    dispatcher.include_router(create_router(*router_args))
    await dispatcher.feed_update(bot, Update(update_id=1, message=message))
    return session


def message(**fields) -> Message:
    return Message(
        message_id=1, date=0, chat=CHAT, from_user=User(id=7, is_bot=False, first_name="T"), **fields
    )


@pytest.fixture
async def history(tmp_path: Path):
    opened = await History.open(tmp_path / "history.sqlite3")
    yield opened
    await opened.close()


async def test_voice_message_replies_with_text_then_voice(history, monkeypatch):
    faq, speech = FakeFaq(), FakeSpeech()
    voice = Voice(file_id="f", file_unique_id="u", duration=3, file_size=1000)
    monkeypatch.setattr(
        Bot, "get_file", lambda self, file_id: _async(SimpleNamespace(file_size=1000, file_path="p"))
    )
    monkeypatch.setattr(Bot, "download_file", _download)

    session = await feed((faq, history, speech, None), message(voice=voice))

    sent = [name for name, _ in session.calls if name != "SendChatAction"]
    assert sent == ["SendMessage", "SendVoice"], "avval matn, keyin ovoz"
    assert faq.seen[0][0] == "HD-316FN necha litr"
    # Modeli nomi o‘qilishi uchun harflar bilan yoziladi.
    assert "HD-316FN" not in speech.spoken[0]
    assert [t.question for t in await history.get(7)] == ["HD-316FN necha litr"]


async def test_text_message_gets_text_only_and_history_is_passed(history):
    faq, speech = FakeFaq(), FakeSpeech()
    await feed((faq, history, speech, None), message(text="HD-316FN necha litr?"))
    session = await feed((faq, history, speech, None), message(text="Narxi qancha?"))

    assert [name for name, _ in session.calls if name != "SendChatAction"] == ["SendMessage"]
    assert speech.spoken == []
    assert [t.question for t in faq.seen[1][1]] == ["HD-316FN necha litr?"]


async def test_reset_clears_history(history):
    faq, speech = FakeFaq(), FakeSpeech()
    await feed((faq, history, speech, None), message(text="Savol"))
    await feed((faq, history, speech, None), message(
        text="/reset", entities=[{"type": "bot_command", "offset": 0, "length": 6}]
    ))
    assert await history.get(7) == []


async def test_too_long_voice_is_rejected_before_download(history):
    faq, speech = FakeFaq(), FakeSpeech()
    voice = Voice(file_id="f", file_unique_id="u", duration=61)
    session = await feed((faq, history, speech, None), message(voice=voice))
    assert faq.seen == []
    assert "60 soniya" in session.calls[0][1]["text"]


async def test_chat_over_the_limit_does_not_reach_the_model(history):
    from aiogram import Dispatcher

    faq = FakeFaq()
    session = RecordingSession()
    bot = Bot("123456:TEST", session=session)
    dispatcher = Dispatcher()
    dispatcher.include_router(create_router(faq, history, FakeSpeech(), None))
    for number in range(11):
        update = Update(update_id=number, message=message(text="Savol"))
        await dispatcher.feed_update(bot, update)
    assert len(faq.seen) == 10
    assert "Xabarlar ko‘p" in session.calls[-1][1]["text"]


async def test_voice_message_without_speech_models_asks_for_text(history):
    faq = FakeFaq()
    voice = Voice(file_id="f", file_unique_id="u", duration=3)
    session = await feed((faq, history, None, None), message(voice=voice))
    assert faq.seen == []
    assert "yozib yuboring" in session.calls[0][1]["text"]


async def test_history_keeps_last_ten_turns(history):
    for number in range(12):
        await history.add(1, f"q{number}", f"a{number}")
    assert [t.question for t in await history.get(1)] == [f"q{n}" for n in range(2, 12)]
    await history.clear(1)
    assert await history.get(1) == []


def test_model_codes_are_spelled_out_for_tts():
    spoken = spoken_answer("HD-316FN sig‘imi 243 litr.", ["HD-316FN"])
    assert "HD" not in spoken and "316" not in spoken
    assert "243 litr" in spoken


async def _async(value):
    return value


async def _download(self, file, destination=None, **kwargs):
    destination.write(b"voice-bytes")
