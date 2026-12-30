"""历史记录的业务与事务边界。"""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import History
from app.services.analysis import AnalysisResult


def create_history(
    db: Session,
    *,
    session_id: str,
    text: str,
    result: AnalysisResult,
    created_at: datetime | None = None,
) -> History:
    record = History(
        session_id=session_id,
        text=text,
        score=result.score,
        label=result.label,
        pinyin=result.pinyin,
        created_at=created_at or datetime.now(timezone.utc),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_history(db: Session, *, session_id: str, limit: int = 10) -> list[History]:
    stmt = (
        select(History)
        .where(History.session_id == session_id)
        .order_by(History.created_at.desc(), History.id.desc())
        .limit(limit)
    )
    return list(db.scalars(stmt).all())
