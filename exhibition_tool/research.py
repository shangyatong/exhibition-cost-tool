from __future__ import annotations

import html
import re
from dataclasses import dataclass
from typing import Iterable
from urllib.parse import quote, urljoin, urlparse

import requests
from bs4 import BeautifulSoup

from exhibition_tool.config import (
    DEFAULT_BASIC_INFO,
    DEFAULT_INDUSTRY_INTRO,
    DEFAULT_INDUSTRY_TEXT,
    DEFAULT_SCOPE_TEXT,
)
from exhibition_tool.models import (
    BasicInfoSection,
    ExhibitionInput,
    JustificationBlock,
    JustificationSection,
    ProductScopeSection,
    ResearchResult,
)


REQUEST_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
    )
}
TIMEOUT = 12
MONTH_PATTERN = (
    r"(January|February|March|April|May|June|July|August|September|October|"
    r"November|December)"
)
DATE_PATTERNS = [
    re.compile(
        r"(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+\d{1,2}\s*"
        r"(?:st|nd|rd|th)?\s+[A-Za-z]+\s*&\s*(?:Monday|Tuesday|Wednesday|Thursday|"
        r"Friday|Saturday|Sunday)?\s*\d{1,2}\s*(?:st|nd|rd|th)?\s+[A-Za-z]+\s+\d{4}",
        re.IGNORECASE,
    ),
    re.compile(
        rf"{MONTH_PATTERN}\s+\d{{1,2}}(?:\s*[-–to]+\s*{MONTH_PATTERN}?\s*\d{{1,2}})?\,?\s+\d{{4}}",
        re.IGNORECASE,
    ),
    re.compile(r"\b\d{1,2}\s+" + MONTH_PATTERN + r"\s+\d{4}\b", re.IGNORECASE),
    re.compile(r"\b20\d{2}\b"),
]
WHITESPACE_RE = re.compile(r"\s+")


@dataclass(slots=True)
class SourceDocument:
    url: str
    title: str
    text: str
    snippet: str = ""


class ResearchError(RuntimeError):
    """Raised when research fails completely."""


def research_exhibition(data: ExhibitionInput) -> ResearchResult:
    sources = collect_source_documents(data)
    basic_info = build_basic_info(data, sources)
    product_scope = build_product_scope(data, sources)
    justification = build_justification(data, basic_info, product_scope)
    return ResearchResult(
        basic_info=basic_info,
        product_scope=product_scope,
        participation_justification=justification,
        sources=[doc.url for doc in sources],
    )


def collect_source_documents(data: ExhibitionInput) -> list[SourceDocument]:
    urls: list[str] = []
    if data.official_url:
        official_url = data.official_url.strip()
        urls.append(official_url)
        urls.extend(discover_official_links(official_url))
    search_queries = build_search_queries(data)
    for query in search_queries:
        urls.extend(search_duckduckgo(query))

    documents: list[SourceDocument] = []
    seen: set[str] = set()
    for raw_url in urls:
        normalized = normalize_url(raw_url)
        if not normalized or normalized in seen:
            continue
        seen.add(normalized)
        document = fetch_document(normalized)
        if document:
            documents.append(document)
        if len(documents) >= 10:
            break

    if not documents:
        raise ResearchError("未能获取任何公开资料页面。")
    return documents


def search_duckduckgo(query: str) -> list[str]:
    url = f"https://duckduckgo.com/html/?q={quote(query)}"
    try:
        response = requests.get(url, headers=REQUEST_HEADERS, timeout=TIMEOUT)
        response.raise_for_status()
    except requests.RequestException:
        return []

    soup = BeautifulSoup(response.text, "html.parser")
    results: list[str] = []
    for anchor in soup.select("a.result__a"):
        href = anchor.get("href", "").strip()
        if href:
            results.append(href)
    return results[:5]


def build_search_queries(data: ExhibitionInput) -> list[str]:
    queries = [
        f"{data.name} official website",
        f"{data.name} exhibitors sectors",
        f"{data.name} conference overview",
        f"{data.name} 展品范围",
        f"{data.name} 展会介绍",
        f"{data.name} 参展行业",
        f"{data.name} 展出内容",
    ]
    if data.official_url:
        domain = urlparse(normalize_url(data.official_url)).netloc
        if domain:
            queries.extend(
                [
                    f"site:{domain} {data.name} exhibitors",
                    f"site:{domain} {data.name} visitor profile",
                ]
            )
    deduped: list[str] = []
    for query in queries:
        if query not in deduped:
            deduped.append(query)
    return deduped


def fetch_document(url: str) -> SourceDocument | None:
    try:
        response = requests.get(url, headers=REQUEST_HEADERS, timeout=TIMEOUT)
        response.raise_for_status()
    except requests.RequestException:
        return None

    content_type = response.headers.get("Content-Type", "")
    if "text/html" not in content_type and "application/xhtml+xml" not in content_type:
        return None

    soup = BeautifulSoup(response.text, "html.parser")
    for tag in soup(["script", "style", "noscript", "header", "nav", "footer"]):
        tag.decompose()

    title = clean_text(soup.title.get_text(" ", strip=True) if soup.title else url)
    text = clean_text(soup.get_text(" ", strip=True))
    snippet = clean_text(" ".join(meta_snippets(soup)))
    if not text:
        return None
    return SourceDocument(url=url, title=title, text=text, snippet=snippet)


def meta_snippets(soup: BeautifulSoup) -> Iterable[str]:
    selectors = [
        ('meta[name="description"]', "content"),
        ('meta[property="og:description"]', "content"),
        ('meta[name="twitter:description"]', "content"),
    ]
    for selector, attr in selectors:
        tag = soup.select_one(selector)
        if tag and tag.get(attr):
            yield tag[attr]


def build_basic_info(data: ExhibitionInput, documents: list[SourceDocument]) -> BasicInfoSection:
    official = pick_best_document(documents, data)
    corpus = " ".join([doc.text for doc in documents] + [doc.snippet for doc in documents])
    full_name = first_non_empty(data.name, official.title)
    country_city = " / ".join(filter(None, [data.country.strip(), data.city.strip()]))
    if not country_city:
        country_city = extract_country_city(corpus) or "待官网确认"

    frequency = extract_frequency(corpus) or DEFAULT_BASIC_INFO["frequency"]
    next_date = data.date_hint.strip() or extract_date(corpus) or DEFAULT_BASIC_INFO["next_date"]
    venue = extract_venue(corpus) or DEFAULT_BASIC_INFO["venue"]
    website = normalize_url(data.official_url) or official.url
    summary = build_summary(
        exhibition_name=data.name,
        country_city=country_city,
        next_date=next_date,
        venue=venue,
        focus=extract_focus_area(corpus),
        industry_text=extract_industry_text(corpus),
    )

    return BasicInfoSection(
        full_name=full_name,
        country_city=country_city,
        frequency=frequency,
        next_date=next_date,
        venue=venue,
        website=website,
        summary=summary,
    )


def build_product_scope(data: ExhibitionInput, documents: list[SourceDocument]) -> ProductScopeSection:
    corpus = " ".join(doc.text for doc in documents)
    scope_text = extract_scope_text(corpus) or DEFAULT_SCOPE_TEXT
    industry_text = extract_industry_text(corpus) or DEFAULT_INDUSTRY_TEXT
    return ProductScopeSection(
        scope_text=localize_research_text(scope_text),
        industry_intro=DEFAULT_INDUSTRY_INTRO,
        industry_text=localize_research_text(industry_text),
    )


def build_justification(
    data: ExhibitionInput,
    basic_info: BasicInfoSection,
    product_scope: ProductScopeSection,
) -> JustificationSection:
    sectors = short_list(product_scope.scope_text, 36)
    audience = short_list(product_scope.industry_text, 36)
    market_region = infer_market_region(data, basic_info)
    location = basic_info.country_city or "当地"
    blocks = [
        JustificationBlock(
            title="匹配目标市场与行业客群",
            paragraphs=[
                (
                    f"{data.name}聚焦{sectors}等方向，和公司现有测绘、空间数据及相关行业解决方案具备较强的场景契合度。"
                    if sectors
                    else f"{data.name}聚焦地理空间及相关数字化应用场景，和公司现有业务方向具备较高匹配度。"
                ),
                (
                    f"从公开资料看，展会覆盖{audience}等参会群体，有利于在较短时间内接触潜在客户、合作伙伴及行业渠道资源。"
                    if audience
                    else "从公开资料看，展会可集中触达专业观众、集成商及行业项目相关方，便于提升沟通效率。"
                ),
                f"若公司计划拓展{market_region}市场，该展会可作为前期市场验证、客户建联与渠道筛选的重要触点。",
            ],
        ),
        JustificationBlock(
            title="具备区域市场拓展价值",
            paragraphs=[
                f"展会在{location}举办，能够作为进入或深耕{market_region}及周边市场的重要窗口，便于了解区域项目需求、渠道生态与采购节奏。",
                "对拟拓展海外业务的团队而言，现场沟通比纯线上触达更容易建立初步信任，也更便于筛选具备实际合作可能性的客户与伙伴。",
                "如果公司后续有本地代理、分销、项目合作或联合推广计划，参展能够提高渠道对接效率，缩短前期陌生开发周期。",
            ],
        ),
        JustificationBlock(
            title="有助于品牌展示与竞品观察",
            paragraphs=[
                "通过实物展示、方案讲解和现场交流，可以更直观地传达产品能力、应用效率及服务成熟度，提升品牌专业形象。",
                "同时可观察同类厂商的展示重点、解决方案组合和市场传播方式，为后续产品定位、价格策略和推广动作提供参考。",
                "对于需要现场 Demo、样机体验或场景讲解的产品线，展会环境更有利于验证客户关注点和接受度。",
            ],
        ),
        JustificationBlock(
            title="便于收集一线市场信息并推动后续转化",
            paragraphs=[
                f"结合展会时间{basic_info.next_date}与现场交流机会，可同步收集行业热点、应用场景、客户关注点及合作模式等一线信息。",
                "若现场接触到明确需求方或渠道商，展后可更高效地衔接样机演示、技术交流、项目跟进与商务转化工作。",
                "相关信息也可反向支持公司优化产品资料、演示重点、报价策略与展后跟进路径。",
            ],
        ),
        JustificationBlock(
            title="有利于推动展后转化与内部决策",
            paragraphs=[
                "参展期间形成的客户线索、竞品情报和渠道反馈，可为后续评估投入产出、区域优先级和产品适配策略提供依据。",
                "对于需要走内部报名审批的场景，先行输出标准化展会资料，也有助于预算、人员安排、展品规划和预期收益的后续补充。",
            ],
        ),
    ]
    return JustificationSection(blocks=blocks)


def pick_best_document(documents: list[SourceDocument], data: ExhibitionInput) -> SourceDocument:
    if data.official_url:
        official_url = normalize_url(data.official_url)
        for document in documents:
            if normalize_url(document.url) == official_url:
                return document
    return documents[0]


def extract_country_city(text: str) -> str | None:
    patterns = [
        re.compile(r"(Singapore|新加坡)(?:\s*[,/-]\s*([A-Za-z\u4e00-\u9fff ]+))?", re.IGNORECASE),
        re.compile(r"(in|at)\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*)"),
    ]
    for pattern in patterns:
        match = pattern.search(text)
        if match:
            groups = [clean_text(group) for group in match.groups() if group]
            return " / ".join(dict.fromkeys(groups))
    return None


def extract_frequency(text: str) -> str | None:
    patterns = [
        re.compile(r"(Once a year|Annual|Annually)", re.IGNORECASE),
        re.compile(r"(一年一届|每年举办)"),
        re.compile(r"(Biennial|Two-yearly)", re.IGNORECASE),
    ]
    for pattern in patterns:
        match = pattern.search(text)
        if match:
            return clean_text(match.group(1))
    return None


def extract_date(text: str) -> str | None:
    for pattern in DATE_PATTERNS:
        match = pattern.search(text)
        if match:
            return normalize_date_text(match.group(0))
    return None


def extract_venue(text: str) -> str | None:
    venue_match = re.search(
        r"(Sands Expo\s*&\s*Convention Centre(?:,\s*Singapore)?)",
        text,
        re.IGNORECASE,
    )
    if venue_match:
        return clean_text(venue_match.group(1))
    for sentence in split_sentences(text):
        if any(
            keyword.lower() in sentence.lower()
            for keyword in ["venue", "held at", "Marina Bay Sands", "Convention Centre", "Exhibition Centre", "展馆", "会展中心"]
        ):
            return trim_sentence(sentence, 80)
    return None


def extract_focus_area(text: str) -> str | None:
    keywords = ["geospatial", "mapping", "survey", "GIS", "digital construction", "无人机", "测绘", "地理空间"]
    hits = [keyword for keyword in keywords if keyword.lower() in text.lower()]
    if hits:
        return "、".join(dict.fromkeys(hits[:4]))
    return None


def extract_scope_text(text: str) -> str | None:
    phrase_patterns = [
        re.compile(
            r"(?:successful and unique )?combination of\s+(.+?)(?:\.|Welcome|Borgeby|$)",
            re.IGNORECASE,
        ),
        re.compile(
            r"(?:the event|fair|show)\s+(?:features|includes|offers)\s+(.+?)(?:\.|Visitors|Audience|$)",
            re.IGNORECASE,
        ),
        re.compile(
            r"(展品范围|展出内容|主要展品|展览范围)[:：]?\s*(.+?)(?:参展行业|观众范围|$)",
            re.IGNORECASE,
        ),
    ]
    for pattern in phrase_patterns:
        match = pattern.search(text)
        if match:
            value = clean_text(match.group(match.lastindex or 0))
            if value:
                return trim_sentence(value, 180)

    exhibitor_profiles = re.search(
        r"Exhibitor Profiles?\s+(.+?)\s+Why Exhibit",
        text,
        re.IGNORECASE,
    )
    if exhibitor_profiles:
        value = collapse_list_block(exhibitor_profiles.group(1), 10)
        if value:
            return value

    targeted_patterns = [
        re.compile(
            r"geospatial,\s*positioning,\s*remote sensing\s*and\s*drone solutions markets",
            re.IGNORECASE,
        ),
        re.compile(
            r"focus include[s]?\s+(.+?)(?:Information|Learn More|REGISTER|$)",
            re.IGNORECASE,
        ),
    ]
    for pattern in targeted_patterns:
        match = pattern.search(text)
        if match:
            value = clean_text(match.group(0 if pattern.groups == 0 else 1))
            if value:
                return trim_sentence(value, 180)
    for sentence in split_sentences(text):
        if any(keyword in sentence.lower() for keyword in ["showcase", "sectors", "covers", "includes", "无人机", "测绘", "地理空间", "gis"]):
            if 18 <= len(sentence) <= 220:
                return trim_sentence(sentence, 180)
    return None


def extract_industry_text(text: str) -> str | None:
    chinese_patterns = [
        re.compile(r"(参展行业|观众范围|主要观众|适用行业)[:：]?\s*(.+?)(?:展馆|展品范围|$)", re.IGNORECASE),
    ]
    for pattern in chinese_patterns:
        match = pattern.search(text)
        if match:
            value = clean_text(match.group(match.lastindex or 0))
            if value:
                return trim_sentence(value, 180)

    visitor_profile = re.search(
        r"Visitor ProfileS?\s+(.+?)\s+Job Titles",
        text,
        re.IGNORECASE,
    )
    if visitor_profile:
        value = collapse_list_block(visitor_profile.group(1), 10)
        if value:
            return value
    keywords = ["visitors", "attendees", "audience", "industry", "utilities", "transport", "smart city", "construction"]
    candidates = []
    for sentence in split_sentences(text):
        if any(keyword in sentence.lower() for keyword in keywords):
            if 18 <= len(sentence) <= 220:
                candidates.append(trim_sentence(sentence, 180))
    if candidates:
        return "；".join(dict.fromkeys(candidates[:2]))
    visitors_include = re.search(r"Visitors?\s+include\s+(.+?)(?:\.|$)", text, re.IGNORECASE)
    if visitors_include:
        return clean_text(visitors_include.group(1))
    if "professional farmers" in text.lower():
        return "专业农户、农业企业、农业顾问、供应商、经销商及农业相关决策人员"
    return None


def build_summary(
    exhibition_name: str,
    country_city: str,
    next_date: str,
    venue: str,
    focus: str | None,
    industry_text: str | None,
) -> str:
    intro = (
        f"{exhibition_name}将于{next_date}在{country_city}{venue_phrase(venue)}举行。"
        if next_date != "待官网确认"
        else f"{exhibition_name}为{country_city}相关行业展会，具体举办时间待官网进一步确认。"
    )

    if focus:
        focus_sentence = (
            f"根据公开资料，展会重点覆盖{expand_focus_text(focus)}等领域，"
            "聚焦行业应用、产品展示与技术交流。"
        )
    else:
        focus_sentence = (
            "根据公开资料，展会围绕行业应用场景、产品展示、技术交流与业务合作展开，"
            "适合作为了解市场动态和行业需求的重要窗口。"
        )

    audience_text = concise_audience_text(industry_text)
    if audience_text:
        audience_sentence = (
            f"展会面向{audience_text}等相关行业机构与专业群体，"
            "有利于企业集中接触潜在客户、渠道伙伴及项目资源。"
        )
    else:
        audience_sentence = (
            "展会通常汇集行业企业、专业观众及相关决策人员，"
            "可为参展企业提供品牌展示、客户沟通与合作洽谈的平台。"
        )

    closing_sentence = (
        "整体来看，该展会具备较强的行业交流与商务对接属性，"
        "适合作为内部报名审批时参考的基础展会信息。"
    )
    return intro + focus_sentence + audience_sentence + closing_sentence


def venue_phrase(venue: str) -> str:
    if not venue or venue == "待官网确认":
        return ""
    return f"举办，地点为{venue}"


def expand_focus_text(focus: str) -> str:
    mapped = {
        "geospatial": "地理空间",
        "mapping": "测绘与地图",
        "survey": "测量测绘",
        "gis": "GIS 软件与服务",
        "digital construction": "数字建造",
        "无人机": "无人机",
        "测绘": "测绘",
        "地理空间": "地理空间",
    }
    parts = []
    for item in re.split(r"[、,，;/；]", clean_text(focus)):
        key = item.strip().lower()
        if not key:
            continue
        parts.append(mapped.get(key, item.strip()))
    deduped: list[str] = []
    for item in parts:
        if item not in deduped:
            deduped.append(item)
    return "、".join(deduped[:5]) if deduped else "相关专业"


def concise_audience_text(industry_text: str | None) -> str:
    if not industry_text:
        return ""
    cleaned = clean_text(industry_text)
    if not cleaned:
        return ""
    separators = ["、", "，", ",", "；", ";", "/"]
    if len(cleaned) > 60 and all(sep not in cleaned for sep in separators):
        return ""
    if cleaned.count(" ") > 6 and all(sep not in cleaned for sep in separators):
        return ""
    lowered = cleaned.lower()
    if any(token in lowered for token in [" is ", " include ", " includes ", " visitors ", " attendees "]):
        return ""
    return short_list(cleaned, 28)


def localize_research_text(text: str) -> str:
    cleaned = clean_text(text)
    if not cleaned or re.search(r"[\u4e00-\u9fff]", cleaned):
        return cleaned

    replacements = [
        ("visitors include", ""),
        ("visitor profile", ""),
        ("includes", ""),
        ("include", ""),
        ("demonstration crops", "示范作物种植"),
        ("demo cultivations", "示范种植区"),
        ("companies and experts", "参展企业与行业专家"),
        ("machine demonstrations in practice", "农业机械实操演示"),
        ("practical demonstrations of machinery", "农业机械现场演示"),
        ("field demonstrations", "田间演示"),
        ("seminars", "专题研讨与讲座"),
        ("machinery", "农业机械"),
        ("crop production", "作物生产"),
        ("plant protection", "植保与农资"),
        ("inputs", "农业投入品"),
        ("cultivation technology", "种植技术"),
        ("business meetings", "商务洽谈"),
        ("professional farmers", "专业农户"),
        ("industry professionals", "行业专业人士"),
        ("advisors", "农业顾问"),
        ("suppliers", "供应商"),
        ("distributors", "经销商"),
        ("decision makers", "决策人员"),
        ("visitors", "观众"),
        ("attendees", "参会人员"),
        ("agricultural", "农业"),
    ]
    localized = cleaned
    for source, target in replacements:
        localized = re.sub(re.escape(source), target, localized, flags=re.IGNORECASE)
    localized = localized.replace(" and ", "、")
    localized = localized.replace(", ", "、")
    localized = localized.replace(";", "；")
    localized = re.sub(r"\s+", " ", localized).strip()
    return localized.strip(" .;；,，")


def split_sentences(text: str) -> list[str]:
    chunks = re.split(r"(?<=[。.!?;:])\s+|\s{2,}", text)
    return [clean_text(chunk) for chunk in chunks if clean_text(chunk)]


def trim_sentence(text: str, limit: int) -> str:
    cleaned = clean_text(text)
    return cleaned if len(cleaned) <= limit else cleaned[: limit - 1].rstrip(" ,;，；") + "…"


def short_list(text: str, limit: int) -> str:
    items = re.split(r"[、,，;/；]", clean_text(text))
    picked = []
    current_length = 0
    for item in items:
        item = item.strip()
        if not item:
            continue
        if current_length + len(item) > limit and picked:
            break
        picked.append(item)
        current_length += len(item)
    return "、".join(picked)


def collapse_list_block(text: str, max_items: int) -> str:
    items: list[str] = []
    for item in re.split(r"[\u2022|]", clean_text(text)):
        cleaned = clean_text(item)
        if not cleaned or len(cleaned) < 3:
            continue
        if cleaned.lower() in {"job titles", "learn more", "overview"}:
            continue
        items.append(cleaned)

    deduped: list[str] = []
    seen: set[str] = set()
    for item in items:
        lowered = item.lower()
        if lowered in seen:
            continue
        deduped.append(item)
        seen.add(lowered)
        if len(deduped) >= max_items:
            break
    return "、".join(deduped)


def infer_market_region(data: ExhibitionInput, basic_info: BasicInfoSection) -> str:
    combined = " ".join(
        value for value in [data.country, data.city, basic_info.country_city, data.name] if value
    ).lower()
    if any(keyword in combined for keyword in ["singapore", "新加坡", "asean", "东南亚", "southeast asia"]):
        return "东南亚"
    if any(keyword in combined for keyword in ["middle east", "dubai", "uae", "阿联酋", "中东"]):
        return "中东"
    if any(keyword in combined for keyword in ["germany", "frankfurt", "berlin", "德国", "欧洲", "europe"]):
        return "欧洲"
    if any(keyword in combined for keyword in ["usa", "united states", "美国", "north america", "北美"]):
        return "北美"
    return "区域"


def normalize_url(url: str) -> str:
    url = clean_text(url)
    if not url:
        return ""
    if not url.startswith(("http://", "https://")):
        url = "https://" + url
    try:
        parsed = urlparse(url)
    except ValueError:
        return ""
    if not parsed.netloc:
        return ""
    return parsed.geturl()


def discover_official_links(official_url: str) -> list[str]:
    normalized = normalize_url(official_url)
    if not normalized:
        return []
    try:
        response = requests.get(normalized, headers=REQUEST_HEADERS, timeout=TIMEOUT)
        response.raise_for_status()
    except requests.RequestException:
        return []

    soup = BeautifulSoup(response.text, "html.parser")
    base = f"{urlparse(normalized).scheme}://{urlparse(normalized).netloc}"
    candidates: list[str] = []
    keywords = ("about", "visit", "products", "exhibitors", "overview")
    for anchor in soup.select("a[href]"):
        href = anchor.get("href", "").strip()
        if not href or href.startswith("#"):
            continue
        absolute = normalize_url(urljoin(base, href))
        if absolute and urlparse(absolute).netloc == urlparse(base).netloc and any(keyword in absolute.lower() for keyword in keywords):
            candidates.append(absolute)

    deduped: list[str] = []
    seen: set[str] = set()
    for candidate in candidates:
        if candidate not in seen:
            deduped.append(candidate)
            seen.add(candidate)
        if len(deduped) >= 4:
            break
    return deduped


def normalize_date_text(text: str) -> str:
    cleaned = clean_text(text)
    cleaned = re.sub(r"\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"(\d)\s*(st|nd|rd|th)\b", r"\1", cleaned, flags=re.IGNORECASE)
    cleaned = cleaned.replace("&", "-")
    cleaned = WHITESPACE_RE.sub(" ", cleaned).strip(" ,")
    return cleaned


def clean_text(text: str) -> str:
    text = html.unescape(text or "")
    text = WHITESPACE_RE.sub(" ", text)
    return text.strip()


def first_non_empty(*values: str) -> str:
    for value in values:
        if value and value.strip():
            return value.strip()
    return ""
