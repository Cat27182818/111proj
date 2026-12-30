"""纯函数测试：标签边界、拼音、情感分数。"""

import re

import pytest

from app.services.analysis import (
    LABEL_NEGATIVE,
    LABEL_NEUTRAL,
    LABEL_POSITIVE,
    analyze_text,
    label_for_score,
    sentiment_score,
    to_pinyin,
)


@pytest.mark.parametrize(
    ("score", "expected"),
    [
        (1.0, LABEL_POSITIVE),
        (0.99, LABEL_POSITIVE),
        (0.61, LABEL_POSITIVE),
        (0.6, LABEL_POSITIVE),
        (0.59, LABEL_NEUTRAL),
        (0.5, LABEL_NEUTRAL),
        (0.41, LABEL_NEUTRAL),
        (0.4, LABEL_NEGATIVE),
        (0.39, LABEL_NEGATIVE),
        (0.01, LABEL_NEGATIVE),
        (0.0, LABEL_NEGATIVE),
    ],
)
def test_score_label_boundaries(score: float, expected: str) -> None:
    assert label_for_score(score) == expected


def test_pinyin_is_tone_marked_and_space_separated() -> None:
    # 与契约一致：直接对 lazy_pinyin(..., style=Style.TONE) 的结果做空格拼接
    pinyin = to_pinyin("你好，世界")
    assert pinyin == "nǐ hǎo ， shì jiè"
    tokens = pinyin.split(" ")
    assert tokens == ["nǐ", "hǎo", "，", "shì", "jiè"]
    assert re.search(r"[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]", pinyin)


def test_pinyin_strips_nothing_and_handles_plain_sentence() -> None:
    pinyin = to_pinyin("今天天气真好")
    assert pinyin == "jīn tiān tiān qì zhēn hǎo"
    assert len(pinyin.split(" ")) == 6


def test_pinyin_keeps_non_chinese_tokens() -> None:
    pinyin = to_pinyin("我爱 Python 编程")
    tokens = pinyin.split(" ")
    assert "Python" in tokens
    assert "wǒ" in tokens
    assert "biān chéng" in pinyin


def test_analyze_text_score_is_rounded_and_label_matches() -> None:
    result = analyze_text("今天天气真好，我很开心")
    assert 0.0 <= result.score <= 1.0
    assert result.score == round(result.score, 2)
    assert result.label == label_for_score(result.score)
    assert result.pinyin == to_pinyin("今天天气真好，我很开心")
    assert " " in result.pinyin


def test_sentiment_score_rounds_to_two_decimals() -> None:
    positive = sentiment_score("今天天气真好，我很开心")
    negative = sentiment_score("这家店的服务态度太差了，非常失望。")
    assert positive == round(positive, 2)
    assert negative == round(negative, 2)
    assert 0.0 <= positive <= 1.0
    assert 0.0 <= negative <= 1.0
    assert positive > negative
