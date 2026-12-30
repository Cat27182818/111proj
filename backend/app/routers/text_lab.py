"""文字实验室接口：分析文本、查询当前会话历史。"""

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy.orm import Session

from app.db import get_db
from app.schemas import AnalyzeOut, AnalyzeRequest, HistoryItemOut
from app.services.analysis import analyze_text
from app.services.history import create_history, list_history
from app.session import read_session_id, resolve_session, set_session_cookie

router = APIRouter()


@router.post("/analyze", response_model=AnalyzeOut, summary="分析文本并保存历史")
def analyze(
    payload: AnalyzeRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AnalyzeOut:
    text = payload.text
    if not text.strip():
        raise HTTPException(status_code=400, detail="文本不能为空，请输入需要分析的内容")

    session_id, is_new = resolve_session(request)
    result = analyze_text(text)
    record = create_history(db, session_id=session_id, text=text, result=result)
    if is_new:
        set_session_cookie(response, session_id)
    return AnalyzeOut.model_validate(record)


@router.get("/history", response_model=list[HistoryItemOut], summary="当前会话的历史记录")
def history(
    request: Request,
    limit: int = Query(default=10, ge=1, le=50, description="返回条数，1~50"),
    db: Session = Depends(get_db),
) -> list[HistoryItemOut]:
    session_id = read_session_id(request)
    if session_id is None:
        return []
    rows = list_history(db, session_id=session_id, limit=limit)
    return [HistoryItemOut.model_validate(row) for row in rows]
