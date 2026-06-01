from __future__ import annotations

from io import BytesIO
import unittest
import zipfile

from exhibition_tool.docx_builder import build_document_bytes
from exhibition_tool.models import (
    BasicInfoSection,
    ExhibitionInput,
    JustificationBlock,
    JustificationSection,
    ProductScopeSection,
    ResearchResult,
)


class DocxBuilderTests(unittest.TestCase):
    def test_build_document_replaces_dynamic_sections(self) -> None:
        exhibition_input = ExhibitionInput(name="测试展会")
        research = ResearchResult(
            basic_info=BasicInfoSection(
                full_name="测试展会 2026",
                country_city="新加坡 / 新加坡",
                frequency="一年一届",
                next_date="2026年3月31日至4月1日",
                venue="Marina Bay Sands",
                website="https://example.com",
                summary="这是一个测试摘要。",
            ),
            product_scope=ProductScopeSection(
                scope_text="测绘、无人机、地理信息系统。",
                industry_intro="主要参展行业/观众群体：",
                industry_text="政府项目方、工程单位、测绘服务商。",
            ),
            participation_justification=JustificationSection(
                blocks=[JustificationBlock(title="测试原因", paragraphs=["第一段原因。", "第二段原因。"])]
            ),
            sources=["https://example.com/source-1"],
        )

        content = build_document_bytes(exhibition_input, research)
        with zipfile.ZipFile(BytesIO(content)) as docx:
            xml = docx.read("word/document.xml").decode("utf-8")

        self.assertIn("测试展会 展会资料", xml)
        self.assertIn("测试展会 2026", xml)
        self.assertIn("测绘、无人机、地理信息系统。", xml)
        self.assertIn("测试原因", xml)
        self.assertNotIn("资料来源：", xml)
        self.assertNotIn("新加坡 GEO connect asia 测绘展会资料", xml)


if __name__ == "__main__":
    unittest.main()
