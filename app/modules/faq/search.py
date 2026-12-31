"""Savolga mos FAQ satrlarini tanlaydi, shunda modelga butun jadval yuborilmaydi."""

import math
import re
from collections import Counter
from collections.abc import Sequence

from app.modules.faq.schemas import ChatTurn, FaqRow

STEM = 5
# Har bir savolda uchraydigan, satrni ajratishga yordam bermaydigan so‘zlar.
_COMMON = """
artel haqid malum ber bering bormi necha nechc nechi qanch qanda qanaq qaysi qayer
model mahsu kerak uchun bilan menga ayting salom rahma
"""
STOPWORDS = frozenset(_COMMON.split())
SYNONYMS = {
    "tv": "telev", "holod": "sovit", "xolod": "sovit", "kondi": "kondi", "kondo": "kondi",
    "pilis": "chang", "plita": "plita", "utyug": "dazmo", "chayn": "choyn",
}


def _plain(text: str) -> str:
    return re.sub(r"[’‘ʼʻ'`]", "", text.lower())


def _terms(text: str) -> set[str]:
    stems = (word[:STEM] for word in re.findall(r"[^\W_]+", _plain(text)))
    return {SYNONYMS.get(stem, stem) for stem in stems if len(stem) > 1} - STOPWORDS


def _compact(text: str) -> str:
    return "".join(re.findall(r"[^\W_]+", _plain(text)))


def _named(model: str, compact_text: str) -> bool:
    code = _compact(model)
    return len(code) >= 4 and any(char.isdigit() for char in code) and code in compact_text


def select_rows(
    question: str, rows: Sequence[FaqRow], history: Sequence[ChatTurn], limit: int
) -> list[FaqRow]:
    """Eng mos `limit` ta satr. Hech narsa mos kelmasa butun jadval qaytadi."""
    if limit <= 0 or len(rows) <= limit:
        return list(rows)

    # Oldingi savollar “Narxi qancha?” kabi davom savollarini modelga bog‘laydi.
    previous = " ".join(f"{turn.question} {turn.answer}" for turn in history[-2:])
    weights = dict.fromkeys(_terms(" ".join(turn.question for turn in history[-2:])), 0.4)
    weights.update(dict.fromkeys(_terms(question), 1.0))
    now, before = _compact(question), _compact(previous)

    row_terms = [_terms(f"{r.category} {r.model} {r.question} {r.answer}") for r in rows]
    headings = [_terms(f"{r.category} {r.model} {r.question}") for r in rows]
    frequency = Counter(term for terms in row_terms for term in terms)

    scored = []
    for index, row in enumerate(rows):
        score = sum(
            weight * math.log(len(rows) / frequency[term]) * (3 if term in headings[index] else 1)
            for term, weight in weights.items()
            if term in row_terms[index]
        )
        if _named(row.model, now):
            score += 1000
        elif _named(row.model, before):
            score += 100
        if score > 0:
            scored.append((-score, index))

    if not scored:
        return list(rows)
    return [rows[index] for index in sorted(index for _, index in sorted(scored)[:limit])]
