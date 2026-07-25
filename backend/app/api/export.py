"""
Export router — story export as TXT and PDF.
"""
import io
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fpdf import FPDF
import time

from app.core.security import get_current_user
from app.db.session import get_db
from app.models import User, Project, Message
from app.schemas import ExportRequest

router = APIRouter()


def _strip_preamble(text: str) -> str:
    prefixes = ["here is","here's","certainly","of course","sure!","absolutely","continuing"]
    stripped = text.strip()
    lower = stripped.lower()
    for p in prefixes:
        if lower.startswith(p):
            idx = stripped.find("\n")
            if 0 < idx < 120:
                stripped = stripped[idx:].strip()
                break
    return stripped


@router.post("/")
async def export_story(
    body: ExportRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Load project
    result = await db.execute(
        select(Project).where(Project.id == body.project_id, Project.user_id == current_user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Load messages
    msgs_result = await db.execute(
        select(Message)
        .where(Message.project_id == project.id, Message.role == "assistant")
        .order_by(Message.created_at.asc())
    )
    ai_messages = msgs_result.scalars().all()

    if body.format == "txt":
        return _export_txt(project, ai_messages)
    elif body.format == "pdf":
        return _export_pdf(project, ai_messages)
    else:
        raise HTTPException(status_code=400, detail="Format must be 'txt' or 'pdf'")


def _export_txt(project: Project, messages: list) -> StreamingResponse:
    lines = [
        project.title.upper(),
        "",
        f"A NarrativeFlow Story",
        f"Genre: {project.genre}  |  Tone: {project.tone}",
        f"Words: {project.word_count:,}",
        "",
        "=" * 60,
        "",
    ]
    for msg in messages:
        content = _strip_preamble(msg.content)
        lines.append(content)
        lines.append("")
        lines.append("")

    content = "\n".join(lines).encode("utf-8")
    filename = f"{project.title.replace(' ', '_')}.txt"
    return StreamingResponse(
        io.BytesIO(content),
        media_type="text/plain",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


class _ManuscriptPDF(FPDF):
    def __init__(self, title: str, genre: str):
        super().__init__()
        self.story_title = title
        self.genre = genre
        self.set_margins(25.4, 25.4, 25.4)
        self.set_auto_page_break(auto=True, margin=25.4)

    def header(self):
        if self.page_no() == 1:
            return
        self.set_font("Helvetica", "I", 9)
        self.set_text_color(150, 150, 150)
        self.cell(0, 8, f"{self.story_title} — {self.genre}", align="L")
        self.cell(0, 8, f"Page {self.page_no()}", align="R", new_x="LMARGIN", new_y="NEXT")
        self.set_draw_color(201, 168, 76)
        self.line(self.l_margin, self.get_y(), self.w - self.r_margin, self.get_y())
        self.ln(4)

    def footer(self):
        if self.page_no() == 1:
            return
        self.set_y(-15)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(180, 180, 180)
        self.cell(0, 10, f"— {self.page_no()} —", align="C")


def _safe_text(text: str) -> str:
    return text.encode("latin-1", "replace").decode("latin-1")


def _export_pdf(project: Project, messages: list) -> StreamingResponse:
    pdf = _ManuscriptPDF(project.title, project.genre)

    # Title page
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 28)
    pdf.set_text_color(30, 30, 30)
    pdf.ln(40)
    pdf.cell(0, 14, _safe_text(project.title.upper()), new_x="LMARGIN", new_y="NEXT", align="C")
    pdf.ln(6)
    pdf.set_font("Helvetica", "I", 13)
    pdf.set_text_color(100, 100, 100)
    pdf.cell(0, 8, f"{project.genre}  ·  {project.tone}", new_x="LMARGIN", new_y="NEXT", align="C")
    if project.word_count:
        pdf.set_font("Helvetica", "", 10)
        pdf.set_text_color(150, 150, 150)
        pdf.cell(0, 6, f"~{project.word_count:,} words", new_x="LMARGIN", new_y="NEXT", align="C")
    pdf.ln(30)
    pdf.set_draw_color(201, 168, 76)
    pdf.set_line_width(0.5)
    mid = pdf.w / 2
    pdf.line(mid-30, pdf.get_y(), mid+30, pdf.get_y())
    pdf.ln(30)
    pdf.set_font("Helvetica", "I", 9)
    pdf.set_text_color(180, 180, 180)
    ts = time.strftime("%B %Y")
    pdf.cell(0, 6, f"Written with NarrativeFlow  ·  {ts}", new_x="LMARGIN", new_y="NEXT", align="C")

    # Story content
    pdf.add_page()
    for msg in messages:
        content = _strip_preamble(msg.content)
        paragraphs = [p.strip() for p in content.split("\n") if p.strip()]
        for para in paragraphs:
            pdf.set_font("Helvetica", "", 11)
            pdf.set_text_color(30, 30, 30)
            pdf.multi_cell(0, 6.5, _safe_text(para))
            pdf.ln(4)
        pdf.ln(4)
        pdf.set_font("Helvetica", "", 14)
        pdf.set_text_color(180, 150, 60)
        mid = pdf.w / 2
        pdf.set_x(mid - 10)
        pdf.cell(20, 8, "* * *", align="C", new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)

    buf = io.BytesIO(bytes(pdf.output()))
    filename = f"{project.title.replace(' ', '_')}.pdf"
    return StreamingResponse(
        buf,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
