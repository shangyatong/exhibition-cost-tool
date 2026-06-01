from __future__ import annotations

from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent
TEMPLATE_PATH = BASE_DIR / "template-source.docx"
OUTPUT_DIR = BASE_DIR / "generated"

DOCUMENT_TITLE_SUFFIX = "展会资料"

SECTION_TITLES = {
    "basic": "一、 展会基本信息",
    "product": "二、 主要展品范围",
    "cost": "三、参展费用",
    "staff": "四、参展人员",
    "product_blank": "五、参展产品",
    "benefit": "六、参展收益",
    "reason": "七、参展原因和必要性",
}

FIELD_LABELS = {
    "full_name": "展会全称： ",
    "country_city": "主办国家/城市： ",
    "frequency": "举办周期： ",
    "next_date": "下一届日期： ",
    "venue": "举办展馆： ",
    "website": "官方网站：",
}

DEFAULT_BASIC_INFO = {
    "frequency": "待官网确认",
    "next_date": "待官网确认",
    "venue": "待官网确认",
}

DEFAULT_SCOPE_TEXT = "待官网或主办方公开资料确认。"
DEFAULT_INDUSTRY_INTRO = "主要参展行业/观众群体："
DEFAULT_INDUSTRY_TEXT = "待官网或主办方公开资料确认。"
