"""个人主页信息接口。"""

from fastapi import APIRouter

from app.schemas import ProfileOut
from app.services.profile import PROFILE

router = APIRouter()


@router.get("/profile", response_model=ProfileOut, summary="个人主页信息")
def read_profile() -> ProfileOut:
    return PROFILE
