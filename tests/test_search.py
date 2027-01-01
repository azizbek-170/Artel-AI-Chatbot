import json

import pytest

from app.modules.faq.excel import read_faq
from app.modules.faq.schemas import ChatTurn
from app.modules.faq.search import select_rows
from app.settings import PROJECT_ROOT

ROWS = read_faq(PROJECT_ROOT / "data/artel-faq.xlsx")
CASES = json.loads((PROJECT_ROOT / "tests/eval_questions.json").read_text(encoding="utf-8"))


def ids(question, history=(), limit=40):
    return [row.id for row in select_rows(question, ROWS, list(history), limit)]


@pytest.mark.parametrize(("question", "expected"), CASES)
def test_control_question_finds_its_row(question, expected):
    selected = ids(question)
    assert expected in selected
    assert len(selected) <= 40


def test_follow_up_keeps_the_model_from_history():
    history = [ChatTurn(question="HD-316FN necha litr?", answer="HD 316FN 243 litr.")]
    assert "PRICE-01" in ids("Narxi qancha?", history)


def test_unmatched_question_and_zero_limit_send_the_whole_table():
    assert len(ids("???")) == len(ROWS)
    assert len(ids("HD-316FN", limit=0)) == len(ROWS)
