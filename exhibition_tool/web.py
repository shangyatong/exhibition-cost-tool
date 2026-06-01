from __future__ import annotations

from datetime import datetime
from pathlib import Path

from flask import Flask, Response, render_template, request

from exhibition_tool.config import OUTPUT_DIR
from exhibition_tool.docx_builder import build_document_bytes
from exhibition_tool.models import ExhibitionInput
from exhibition_tool.research import ResearchError, research_exhibition


def create_app() -> Flask:
    base_dir = Path(__file__).resolve().parent.parent
    app = Flask(
        __name__,
        template_folder=str(base_dir / "templates"),
        static_folder=str(base_dir / "static"),
    )
    app.config["TEMPLATES_AUTO_RELOAD"] = True

    @app.get("/")
    def index() -> str:
        return render_template("index.html", form_data={}, error=None)

    @app.post("/generate")
    def generate() -> Response | tuple[str, int]:
        form_data = {
            "name": request.form.get("name", "").strip(),
            "official_url": request.form.get("official_url", "").strip(),
            "country": request.form.get("country", "").strip(),
            "city": request.form.get("city", "").strip(),
            "date_hint": request.form.get("date_hint", "").strip(),
            "organizer_hint": request.form.get("organizer_hint", "").strip(),
            "notes": request.form.get("notes", "").strip(),
        }
        if not form_data["name"]:
            return render_template("index.html", form_data=form_data, error="请先填写展会名称。"), 400

        exhibition_input = ExhibitionInput(**form_data)
        try:
            research = research_exhibition(exhibition_input)
            document_bytes = build_document_bytes(exhibition_input, research)
        except ResearchError as exc:
            return render_template("index.html", form_data=form_data, error=f"联网调查失败：{exc}"), 502
        except Exception as exc:
            return render_template("index.html", form_data=form_data, error=f"生成文档失败：{exc}"), 500

        OUTPUT_DIR.mkdir(exist_ok=True)
        file_name = safe_file_name(exhibition_input.name)
        timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        output_path = OUTPUT_DIR / f"{file_name}-{timestamp}.docx"
        output_path.write_bytes(document_bytes)

        response = Response(
            document_bytes,
            mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        )
        response.headers["Content-Disposition"] = (
            f"attachment; filename*=UTF-8''{file_name}-{timestamp}.docx"
        )
        response.headers["X-Generated-File"] = str(output_path)
        return response

    return app


def safe_file_name(name: str) -> str:
    invalid = '<>:"/\\|?*'
    cleaned = "".join("_" if char in invalid else char for char in name).strip()
    return cleaned or "exhibition"
