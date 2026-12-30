"""纯函数：情感打分、标签映射与带声调拼音。"""

import re
from dataclasses import dataclass
from typing import Literal

from pypinyin import Style, lazy_pinyin
from snownlp import SnowNLP

POSITIVE_THRESHOLD = 0.6
NEGATIVE_THRESHOLD = 0.4

SentimentLabel = Literal["偏积极", "偏消极", "中性"]
LABEL_POSITIVE: SentimentLabel = "偏积极"
LABEL_NEGATIVE: SentimentLabel = "偏消极"
LABEL_NEUTRAL: SentimentLabel = "中性"


@dataclass(frozen=True)
class AnalysisResult:
    score: float
    label: SentimentLabel
    pinyin: str


def label_for_score(score: float) -> SentimentLabel:
    if score >= POSITIVE_THRESHOLD:
        return LABEL_POSITIVE
    if score <= NEGATIVE_THRESHOLD:
        return LABEL_NEGATIVE
    return LABEL_NEUTRAL


def sentiment_score(text: str) -> float:
    return round(float(SnowNLP(text).sentiments), 2)


def to_pinyin(text: str) -> str:
    return " ".join(lazy_pinyin(text, style=Style.TONE))


def analyze_text(text: str) -> AnalysisResult:
    score = sentiment_score(text)
    return AnalysisResult(score=score, label=label_for_score(score), pinyin=to_pinyin(text))
