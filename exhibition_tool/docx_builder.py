from __future__ import annotations

from copy import deepcopy
from io import BytesIO
from pathlib import Path
import xml.etree.ElementTree as ET
import zipfile

from exhibition_tool.config import DOCUMENT_TITLE_SUFFIX, FIELD_LABELS, SECTION_TITLES, TEMPLATE_PATH
from exhibition_tool.models import ExhibitionInput, ResearchResult


W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
XML_NS = "http://www.w3.org/XML/1998/namespace"
NS = {"w": W_NS}
ET.register_namespace("w", W_NS)


class DocxTemplateError(RuntimeError):
    """Raised when the source template cannot be parsed."""


def build_document_bytes(data: ExhibitionInput, research: ResearchResult, template_path: Path = TEMPLATE_PATH) -> bytes:
    if not template_path.exists():
        raise DocxTemplateError(f"模板文件不存在：{template_path}")

    with zipfile.ZipFile(template_path, "r") as source_zip:
        document_root = ET.fromstring(source_zip.read("word/document.xml"))
        body = document_root.find("w:body", NS)
        if body is None:
            raise DocxTemplateError("模板中未找到文档正文。")

        body_children = list(body)
        prototypes = _extract_prototypes(body_children)
        sect_pr = body_children[-1] if body_children and _local_name(body_children[-1]) == "sectPr" else None

        for child in list(body):
            body.remove(child)

        for child in _build_body(prototypes, data, research):
            body.append(child)
        if sect_pr is not None:
            body.append(deepcopy(sect_pr))

        output = BytesIO()
        with zipfile.ZipFile(output, "w") as target_zip:
            for item in source_zip.infolist():
                if item.filename == "word/document.xml":
                    content = ET.tostring(document_root, encoding="utf-8", xml_declaration=True)
                    target_zip.writestr(item, content)
                else:
                    target_zip.writestr(item, source_zip.read(item.filename))
    return output.getvalue()


def _extract_prototypes(body_children: list[ET.Element]) -> dict[str, ET.Element]:
    title = _find_paragraph_by_text(body_children, "展会资料")
    section_heading = _find_paragraph_by_text(body_children, SECTION_TITLES["basic"])
    normal = _find_paragraph_by_text(body_children, "展会全称")
    label = _find_paragraph_by_text(body_children, "展品范围")
    reason_subtitle = _find_paragraph_by_text(body_children, "辐射东南亚市场的渠道枢纽")
    cost_table = _find_table_after_heading(body_children, SECTION_TITLES["cost"])
    staff_table = _find_table_after_heading(body_children, SECTION_TITLES["staff"])
    benefit_table = _find_table_after_heading(body_children, SECTION_TITLES["benefit"])
    if any(
        item is None
        for item in [title, section_heading, normal, label, reason_subtitle, cost_table, staff_table, benefit_table]
    ):
        raise DocxTemplateError("模板结构与预期不一致，无法定位必要的段落或表格。")

    return {
        "title": title,
        "section_heading": section_heading,
        "normal": normal,
        "label": label,
        "reason_subtitle": reason_subtitle,
        "cost_table": cost_table,
        "staff_table": staff_table,
        "benefit_table": benefit_table,
    }


def _build_body(prototypes: dict[str, ET.Element], data: ExhibitionInput, research: ResearchResult) -> list[ET.Element]:
    elements: list[ET.Element] = []
    elements.append(_make_paragraph(prototypes["title"], f"{data.name} {DOCUMENT_TITLE_SUFFIX}"))
    elements.append(_make_blank_paragraph(prototypes["normal"]))

    elements.append(_make_paragraph(prototypes["section_heading"], SECTION_TITLES["basic"]))
    basic_info_lines = [
        FIELD_LABELS["full_name"] + research.basic_info.full_name,
        FIELD_LABELS["country_city"] + research.basic_info.country_city,
        FIELD_LABELS["frequency"] + research.basic_info.frequency,
        FIELD_LABELS["next_date"] + research.basic_info.next_date,
        FIELD_LABELS["venue"] + research.basic_info.venue,
        FIELD_LABELS["website"] + research.basic_info.website,
    ]
    for line in basic_info_lines:
        elements.append(_make_paragraph(prototypes["normal"], line))
    elements.append(_make_blank_paragraph(prototypes["normal"]))
    elements.append(_make_paragraph(prototypes["normal"], research.basic_info.summary))
    elements.append(_make_blank_paragraph(prototypes["normal"]))

    elements.append(_make_paragraph(prototypes["section_heading"], SECTION_TITLES["product"]))
    elements.append(_make_paragraph(prototypes["label"], "展品范围"))
    elements.append(_make_paragraph(prototypes["normal"], research.product_scope.scope_text))
    elements.append(_make_paragraph(prototypes["label"], "参展行业"))
    elements.append(_make_paragraph(prototypes["normal"], research.product_scope.industry_intro))
    elements.append(_make_paragraph(prototypes["normal"], research.product_scope.industry_text))
    elements.append(_make_blank_paragraph(prototypes["normal"]))

    elements.append(_make_paragraph(prototypes["section_heading"], SECTION_TITLES["cost"]))
    elements.append(_blank_table_rows(prototypes["cost_table"]))
    elements.append(_make_blank_paragraph(prototypes["normal"]))

    elements.append(_make_paragraph(prototypes["section_heading"], SECTION_TITLES["staff"]))
    elements.append(_blank_table_rows(prototypes["staff_table"]))
    elements.append(_make_blank_paragraph(prototypes["normal"]))

    elements.append(_make_paragraph(prototypes["section_heading"], SECTION_TITLES["product_blank"]))
    elements.append(_make_blank_paragraph(prototypes["normal"]))
    elements.append(_make_blank_paragraph(prototypes["normal"]))

    elements.append(_make_paragraph(prototypes["section_heading"], SECTION_TITLES["benefit"]))
    elements.append(_blank_table_rows(prototypes["benefit_table"]))
    elements.append(_make_blank_paragraph(prototypes["normal"]))

    elements.append(_make_paragraph(prototypes["section_heading"], SECTION_TITLES["reason"]))
    for block in research.participation_justification.blocks:
        elements.append(_make_paragraph(prototypes["reason_subtitle"], block.title))
        for paragraph in block.paragraphs:
            elements.append(_make_paragraph(prototypes["normal"], paragraph))
        elements.append(_make_blank_paragraph(prototypes["normal"]))

    if elements and not _paragraph_text(elements[-1]):
        elements.pop()
    return elements


def _blank_table_rows(table: ET.Element) -> ET.Element:
    blanked = deepcopy(table)
    rows = blanked.findall("w:tr", NS)
    for row in rows[1:]:
        for cell in row.findall("w:tc", NS):
            _set_cell_text(cell, "")
    return blanked


def _set_cell_text(cell: ET.Element, text: str) -> None:
    paragraphs = cell.findall("w:p", NS)
    first = paragraphs[0] if paragraphs else ET.Element(f"{{{W_NS}}}p")
    first_run = first.find("w:r", NS)
    ppr = first.find("w:pPr", NS)
    for paragraph in paragraphs:
        cell.remove(paragraph)

    new_p = ET.Element(f"{{{W_NS}}}p")
    if ppr is not None:
        new_p.append(deepcopy(ppr))
    if text:
        new_p.append(_make_run(text, first_run))
    cell.append(new_p)


def _find_paragraph_by_text(body_children: list[ET.Element], text_fragment: str) -> ET.Element | None:
    for child in body_children:
        if _local_name(child) == "p" and text_fragment in _paragraph_text(child):
            return child
    return None


def _find_table_after_heading(body_children: list[ET.Element], heading_text: str) -> ET.Element | None:
    found_heading = False
    for child in body_children:
        local_name = _local_name(child)
        if local_name == "p" and heading_text in _paragraph_text(child):
            found_heading = True
            continue
        if found_heading and local_name == "tbl":
            return child
    return None


def _make_blank_paragraph(prototype: ET.Element) -> ET.Element:
    paragraph = deepcopy(prototype)
    for child in list(paragraph):
        if _local_name(child) != "pPr":
            paragraph.remove(child)
    return paragraph


def _make_paragraph(prototype: ET.Element, text: str) -> ET.Element:
    paragraph = deepcopy(prototype)
    first_run = paragraph.find("w:r", NS)
    for child in list(paragraph):
        if _local_name(child) != "pPr":
            paragraph.remove(child)
    paragraph.append(_make_run(text, first_run))
    return paragraph


def _make_run(text: str, template_run: ET.Element | None) -> ET.Element:
    run = ET.Element(f"{{{W_NS}}}r")
    if template_run is not None:
        rpr = template_run.find("w:rPr", NS)
        if rpr is not None:
            run.append(deepcopy(rpr))
    text_node = ET.SubElement(run, f"{{{W_NS}}}t")
    if text.startswith(" ") or text.endswith(" "):
        text_node.set(f"{{{XML_NS}}}space", "preserve")
    text_node.text = text
    return run


def _paragraph_text(paragraph: ET.Element) -> str:
    return "".join(node.text or "" for node in paragraph.findall(".//w:t", NS)).strip()


def _local_name(element: ET.Element) -> str:
    return element.tag.split("}", 1)[-1]
