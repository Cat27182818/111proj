"""个人主页静态内容（唯一数据源，前端仅保留一份兜底文案）。"""

from app.schemas import FeaturedWorkOut, IdentityOut, ProfileOut

PROFILE = ProfileOut(
    hero_title="把想法，写成可以被验证的文字",
    hero_subtitle=(
        "你好，我是林知远，一名专注前端工程与交互体验的开发者。"
        "喜欢把复杂的问题拆成清晰、好用的小工具，也喜欢在文字里寻找秩序与温度。"
    ),
    featured_work=FeaturedWorkOut(
        kicker="作品 01 · 文本分析",
        title="文字实验室",
        copy_text=(
            "输入一段中文，实时得到带声调的拼音、情感倾向与历史记录。"
            "一个关于语言与情绪的小实验，也是这个站点工程链路的起点。"
        ),
        link_label="进入文字实验室",
    ),
    identity=IdentityOut(
        motto="慢慢来，比较快。把每一件小事做扎实。",
        learning="正在学习：Rust 与 WebAssembly，以及如何写出更耐心的界面。",
    ),
)
