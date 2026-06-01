from __future__ import annotations

import unittest

from exhibition_tool.models import ExhibitionInput
from exhibition_tool.research import SourceDocument, build_basic_info, build_justification, build_product_scope


class ResearchTests(unittest.TestCase):
    def setUp(self) -> None:
        self.data = ExhibitionInput(name="Geo Connect Asia", country="新加坡", city="新加坡")
        self.documents = [
            SourceDocument(
                url="https://www.geoconnectasia.com",
                title="Geo Connect Asia Official",
                text=(
                    "Geo Connect Asia will be held on March 31 - April 1, 2026 at Marina Bay Sands Singapore. "
                    "This annual event covers geospatial, GIS, mapping, drones and digital construction. "
                    "Visitors include utilities, transport, smart city, ports and infrastructure teams."
                ),
            )
        ]

    def test_build_basic_info_uses_document_facts(self) -> None:
        basic = build_basic_info(self.data, self.documents)
        self.assertIn("新加坡", basic.country_city)
        self.assertIn("2026", basic.next_date)
        self.assertIn("Marina Bay Sands", basic.venue)

    def test_build_product_scope_extracts_scope_and_industry(self) -> None:
        product = build_product_scope(self.data, self.documents)
        self.assertTrue(product.scope_text)
        self.assertTrue(product.industry_text)

    def test_build_product_scope_localizes_english_field_terms(self) -> None:
        documents = [
            SourceDocument(
                url="https://example.com",
                title="Agriculture Expo",
                text=(
                    "The event features field demonstrations, machinery, crop production, "
                    "plant protection, cultivation technology and business meetings. "
                    "Visitors include professional farmers, advisors, suppliers and distributors."
                ),
            )
        ]
        product = build_product_scope(self.data, documents)
        self.assertNotIn("待官网或主办方公开资料确认", product.scope_text)
        self.assertIn("农业机械", product.scope_text)
        self.assertIn("专业农户", product.industry_text)

    def test_build_justification_returns_structured_blocks(self) -> None:
        basic = build_basic_info(self.data, self.documents)
        product = build_product_scope(self.data, self.documents)
        reason = build_justification(self.data, basic, product)
        self.assertEqual(len(reason.blocks), 5)
        self.assertTrue(all(block.paragraphs for block in reason.blocks))


if __name__ == "__main__":
    unittest.main()
