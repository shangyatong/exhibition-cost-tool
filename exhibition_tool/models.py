from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(slots=True)
class ExhibitionInput:
    name: str
    official_url: str = ""
    country: str = ""
    city: str = ""
    date_hint: str = ""
    organizer_hint: str = ""
    notes: str = ""


@dataclass(slots=True)
class BasicInfoSection:
    full_name: str
    country_city: str
    frequency: str
    next_date: str
    venue: str
    website: str
    summary: str


@dataclass(slots=True)
class ProductScopeSection:
    scope_text: str
    industry_intro: str
    industry_text: str


@dataclass(slots=True)
class JustificationBlock:
    title: str
    paragraphs: list[str]


@dataclass(slots=True)
class JustificationSection:
    blocks: list[JustificationBlock] = field(default_factory=list)


@dataclass(slots=True)
class ResearchResult:
    basic_info: BasicInfoSection
    product_scope: ProductScopeSection
    participation_justification: JustificationSection
    sources: list[str] = field(default_factory=list)
