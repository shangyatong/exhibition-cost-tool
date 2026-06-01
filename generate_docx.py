from __future__ import annotations

import argparse
from datetime import datetime
from pathlib import Path

from exhibition_tool.config import OUTPUT_DIR
from exhibition_tool.docx_builder import build_document_bytes
from exhibition_tool.models import ExhibitionInput
from exhibition_tool.research import research_exhibition
from exhibition_tool.web import safe_file_name


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="自动生成展会资料 Word 文档")
    parser.add_argument("--name", required=True, help="展会名称，如 GEO Connect Asia")
    parser.add_argument("--official-url", default="", help="官网或官方参考链接")
    parser.add_argument("--country", default="", help="国家")
    parser.add_argument("--city", default="", help="城市")
    parser.add_argument("--date-hint", default="", help="已知时间提示，可留空")
    parser.add_argument("--organizer-hint", default="", help="已知主办方提示，可留空")
    parser.add_argument("--notes", default="", help="内部备注，可留空")
    parser.add_argument("--output", default="", help="输出文件路径，可留空")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    exhibition_input = ExhibitionInput(
        name=args.name.strip(),
        official_url=args.official_url.strip(),
        country=args.country.strip(),
        city=args.city.strip(),
        date_hint=args.date_hint.strip(),
        organizer_hint=args.organizer_hint.strip(),
        notes=args.notes.strip(),
    )

    research = research_exhibition(exhibition_input)
    document_bytes = build_document_bytes(exhibition_input, research)

    if args.output:
        output_path = Path(args.output).expanduser().resolve()
        output_path.parent.mkdir(parents=True, exist_ok=True)
    else:
        OUTPUT_DIR.mkdir(exist_ok=True)
        timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        output_path = OUTPUT_DIR / f"{safe_file_name(exhibition_input.name)}-{timestamp}.docx"

    output_path.write_bytes(document_bytes)
    print(output_path)


if __name__ == "__main__":
    main()
