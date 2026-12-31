"""Pydantic 请求 / 响应模型。出参只列出允许暴露的字段。"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.services.analysis import SentimentLabel


class HealthOut(BaseModel):
    status: Literal["ok"] = "ok"


class AnalyzeRequest(BaseModel):
    # 空字符串留给路由返回 400；超过 5000 字由校验返回 422。
    text: str = Field(max_length=5000, description="待分析的中文文本")


class AnalyzeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    text: str
    score: float
    label: SentimentLabel
    pinyin: str
    created_at: datetime

    @field_validator("score", mode="before")
    @classmethod
    def _round_score(cls, value: object) -> float:
        # 数据库列是 REAL（float4），读回后可能有二进制误差，出参统一还原为两位小数。
        return round(float(value), 2)


class HistoryItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    text: str
    score: float
    label: SentimentLabel
    created_at: datetime

    @field_validator("score", mode="before")
    @classmethod
    def _round_score(cls, value: object) -> float:
        return round(float(value), 2)
