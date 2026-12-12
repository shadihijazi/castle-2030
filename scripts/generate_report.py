#!/usr/bin/env python3
"""Build the illustrated technical/classroom PDF from the authoritative docs."""

from __future__ import annotations

import html
import re
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch, mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Flowable,
    Frame,
    Image,
    KeepTogether,
    ListFlowable,
    ListItem,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Preformatted,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "output" / "pdf" / "Castle-Reborn-Technical-and-Classroom-Report.pdf"
PREVIEWS = ROOT / "release" / "previews"

NAVY = colors.HexColor("#080B18")
PANEL = colors.HexColor("#111830")
INK = colors.HexColor("#17203A")
MUTED = colors.HexColor("#596581")
AZURE = colors.HexColor("#28BFEA")
GOLD = colors.HexColor("#F3B83F")
PALE = colors.HexColor("#EEF3FB")
LINE = colors.HexColor("#D8E1F0")
CRIMSON = colors.HexColor("#E34E70")


def register_fonts() -> None:
    pdfmetrics.registerFont(TTFont("DejaVu", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
    pdfmetrics.registerFont(TTFont("DejaVu-Bold", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"))
    pdfmetrics.registerFont(TTFont("DejaVu-Oblique", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
    pdfmetrics.registerFont(TTFont("DejaVuMono", "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"))


register_fonts()


def sanitise(text: str) -> str:
    return (
        text.replace("\u2013", "-")
        .replace("\u2014", "-")
        .replace("\u2011", "-")
        .replace("\u2212", "-")
        .replace("\u00a0", " ")
    )


def inline_markup(text: str) -> str:
    escaped = html.escape(sanitise(text), quote=False)
    escaped = re.sub(
        r"&lt;(https?://[^&]+?)&gt;",
        r'<link href="\1" color="#1688B0"><u>\1</u></link>',
        escaped,
    )
    escaped = re.sub(r"`([^`]+)`", r'<font name="DejaVuMono" color="#3D4A6B">\1</font>', escaped)
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", escaped)
    escaped = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<i>\1</i>", escaped)
    return escaped


styles = getSampleStyleSheet()
styles.add(ParagraphStyle(
    name="CoverEyebrow", fontName="DejaVu-Bold", fontSize=9, leading=12,
    textColor=AZURE, alignment=TA_CENTER, tracking=2.0, spaceAfter=9 * mm,
))
styles.add(ParagraphStyle(
    name="CoverTitle", fontName="DejaVu-Bold", fontSize=34, leading=36,
    textColor=colors.white, alignment=TA_CENTER, spaceAfter=3 * mm,
))
styles.add(ParagraphStyle(
    name="CoverSub", fontName="DejaVu-Oblique", fontSize=18, leading=22,
    textColor=colors.HexColor("#DDD9FF"), alignment=TA_CENTER, spaceAfter=10 * mm,
))
styles.add(ParagraphStyle(
    name="CoverBody", fontName="DejaVu", fontSize=10.5, leading=16,
    textColor=colors.HexColor("#C6D0EC"), alignment=TA_CENTER, spaceAfter=4 * mm,
))
styles.add(ParagraphStyle(
    name="H1Custom", fontName="DejaVu-Bold", fontSize=22, leading=27,
    textColor=NAVY, spaceBefore=3 * mm, spaceAfter=7 * mm,
))
styles.add(ParagraphStyle(
    name="H2Custom", fontName="DejaVu-Bold", fontSize=15, leading=19,
    textColor=colors.HexColor("#123B63"), spaceBefore=6 * mm, spaceAfter=3 * mm,
    keepWithNext=True,
))
styles.add(ParagraphStyle(
    name="H3Custom", fontName="DejaVu-Bold", fontSize=11.5, leading=15,
    textColor=colors.HexColor("#3D4A6B"), spaceBefore=4 * mm, spaceAfter=2 * mm,
    keepWithNext=True,
))
styles.add(ParagraphStyle(
    name="BodyCustom", fontName="DejaVu", fontSize=8.7, leading=13.4,
    textColor=INK, spaceAfter=2.8 * mm, allowWidows=0, allowOrphans=0,
))
styles.add(ParagraphStyle(
    name="SmallCustom", fontName="DejaVu", fontSize=7.4, leading=10.5,
    textColor=MUTED,
))
styles.add(ParagraphStyle(
    name="CaptionCustom", fontName="DejaVu-Oblique", fontSize=7.6, leading=10,
    textColor=MUTED, alignment=TA_CENTER, spaceBefore=1.5 * mm, spaceAfter=5 * mm,
))
styles.add(ParagraphStyle(
    name="QuoteCustom", fontName="DejaVu-Oblique", fontSize=9, leading=14,
    leftIndent=8 * mm, rightIndent=8 * mm, borderColor=AZURE, borderWidth=0,
    borderPadding=(2 * mm, 3 * mm, 2 * mm, 4 * mm), backColor=colors.HexColor("#EFF9FC"),
    textColor=colors.HexColor("#28455C"), spaceAfter=4 * mm,
))
styles.add(ParagraphStyle(
    name="CodeCustom", fontName="DejaVuMono", fontSize=6.9, leading=9.7,
    leftIndent=3 * mm, rightIndent=3 * mm, borderPadding=3 * mm,
    backColor=colors.HexColor("#F3F5F9"), textColor=colors.HexColor("#25314A"),
    spaceBefore=2 * mm, spaceAfter=4 * mm,
))
styles.add(ParagraphStyle(
    name="TableCell", fontName="DejaVu", fontSize=6.5, leading=8.7,
    textColor=INK,
))
styles.add(ParagraphStyle(
    name="TableHead", fontName="DejaVu-Bold", fontSize=6.6, leading=8.8,
    textColor=colors.white,
))
styles.add(ParagraphStyle(
    name="TOCItem", fontName="DejaVu", fontSize=10, leading=16,
    textColor=INK, leftIndent=7 * mm, bulletIndent=0,
))


class CoverRule(Flowable):
    def __init__(self, width: float):
        super().__init__()
        self.width = width
        self.height = 14 * mm

    def draw(self):
        self.canv.setStrokeColor(AZURE)
        self.canv.setLineWidth(1.2)
        self.canv.line(0, self.height / 2, self.width * 0.39, self.height / 2)
        self.canv.setFillColor(GOLD)
        self.canv.circle(self.width / 2, self.height / 2, 2.4 * mm, fill=1, stroke=0)
        self.canv.setStrokeColor(AZURE)
        self.canv.line(self.width * 0.61, self.height / 2, self.width, self.height / 2)


def cover_page(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(NAVY)
    canvas.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
    canvas.setFillColor(colors.HexColor("#11183A"))
    canvas.circle(A4[0] * 0.5, A4[1] * 0.65, 88 * mm, fill=1, stroke=0)
    canvas.setFillColor(colors.HexColor("#1C2450"))
    canvas.circle(A4[0] * 0.5, A4[1] * 0.65, 61 * mm, fill=1, stroke=0)
    canvas.setFillColor(colors.HexColor("#0D122A"))
    canvas.rect(0, 0, A4[0], 34 * mm, fill=1, stroke=0)
    canvas.restoreState()


def normal_page(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(LINE)
    canvas.setLineWidth(0.5)
    canvas.line(18 * mm, A4[1] - 14 * mm, A4[0] - 18 * mm, A4[1] - 14 * mm)
    canvas.setFont("DejaVu-Bold", 7)
    canvas.setFillColor(colors.HexColor("#42516D"))
    canvas.drawString(18 * mm, A4[1] - 10.5 * mm, "CASTLE REBORN")
    canvas.setFont("DejaVu", 7)
    canvas.setFillColor(MUTED)
    canvas.drawRightString(A4[0] - 18 * mm, A4[1] - 10.5 * mm, "Technical and classroom report")
    canvas.line(18 * mm, 14 * mm, A4[0] - 18 * mm, 14 * mm)
    canvas.drawString(18 * mm, 9 * mm, "Classroom prototype · 6 August 2026")
    canvas.drawRightString(A4[0] - 18 * mm, 9 * mm, str(doc.page))
    canvas.restoreState()


class CastleDocTemplate(BaseDocTemplate):
    pass


def table_widths(columns: int):
    usable = A4[0] - 36 * mm
    ratios = {
        2: [0.34, 0.66],
        3: [0.17, 0.39, 0.44],
        4: [0.11, 0.22, 0.33, 0.34],
        5: [0.08, 0.09, 0.19, 0.27, 0.37],
        6: [0.10, 0.15, 0.18, 0.18, 0.19, 0.20],
    }.get(columns, [1 / columns] * columns)
    return [usable * ratio for ratio in ratios]


def build_table(raw_rows: list[list[str]]) -> Table:
    columns = max(len(row) for row in raw_rows)
    rows = []
    for row_index, raw in enumerate(raw_rows):
        padded = raw + [""] * (columns - len(raw))
        style = styles["TableHead"] if row_index == 0 else styles["TableCell"]
        rows.append([Paragraph(inline_markup(cell.strip()), style) for cell in padded])
    table = Table(rows, colWidths=table_widths(columns), repeatRows=1, hAlign="LEFT")
    commands = [
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172449")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.35, LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
    ]
    for row_index in range(1, len(rows)):
        if row_index % 2 == 0:
            commands.append(("BACKGROUND", (0, row_index), (-1, row_index), colors.HexColor("#F5F8FC")))
    table.setStyle(TableStyle(commands))
    table.spaceBefore = 2 * mm
    table.spaceAfter = 5 * mm
    return table


def markdown_story(path: Path) -> list:
    lines = sanitise(path.read_text(encoding="utf-8")).splitlines()
    story = []
    paragraph_lines: list[str] = []
    index = 0

    def flush_paragraph():
        nonlocal paragraph_lines
        if paragraph_lines:
            text = " ".join(line.strip() for line in paragraph_lines)
            story.append(Paragraph(inline_markup(text), styles["BodyCustom"]))
            paragraph_lines = []

    while index < len(lines):
        line = lines[index]
        stripped = line.strip()
        if not stripped:
            flush_paragraph()
            index += 1
            continue
        if stripped.startswith("```"):
            flush_paragraph()
            index += 1
            code_lines = []
            while index < len(lines) and not lines[index].strip().startswith("```"):
                code_lines.append(lines[index])
                index += 1
            story.append(Preformatted("\n".join(code_lines), styles["CodeCustom"], maxLineLength=100))
            index += 1
            continue
        if stripped.startswith("|") and index + 1 < len(lines) and re.match(r"^\s*\|?\s*:?-+", lines[index + 1]):
            flush_paragraph()
            table_lines = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                table_lines.append(lines[index].strip())
                index += 1
            raw_rows = []
            for table_index, table_line in enumerate(table_lines):
                if table_index == 1 and set(table_line.replace("|", "").replace(":", "").replace("-", "").strip()) == set():
                    continue
                cells = [cell.strip() for cell in table_line.strip("|").split("|")]
                if table_index == 1 and all(re.fullmatch(r":?-+:?", cell) for cell in cells):
                    continue
                raw_rows.append(cells)
            if raw_rows:
                story.append(build_table(raw_rows))
            continue
        if stripped.startswith("# "):
            flush_paragraph()
            story.append(Paragraph(inline_markup(stripped[2:]), styles["H1Custom"]))
            index += 1
            continue
        if stripped.startswith("## "):
            flush_paragraph()
            story.append(Paragraph(inline_markup(stripped[3:]), styles["H2Custom"]))
            index += 1
            continue
        if stripped.startswith("### "):
            flush_paragraph()
            story.append(Paragraph(inline_markup(stripped[4:]), styles["H3Custom"]))
            index += 1
            continue
        if stripped.startswith("> "):
            flush_paragraph()
            story.append(Paragraph(inline_markup(stripped[2:]), styles["QuoteCustom"]))
            index += 1
            continue
        if re.match(r"^(?:- |\d+\. )", stripped):
            flush_paragraph()
            ordered = bool(re.match(r"^\d+\. ", stripped))
            items = []
            while index < len(lines):
                candidate = lines[index].strip()
                if ordered:
                    match = re.match(r"^\d+\.\s+(.*)", candidate)
                else:
                    match = re.match(r"^-\s+(.*)", candidate)
                if not match:
                    break
                items.append(ListItem(Paragraph(inline_markup(match.group(1)), styles["BodyCustom"]), leftIndent=4 * mm))
                index += 1
            list_options = {
                "bulletType": "1" if ordered else "bullet",
                "leftIndent": 7 * mm,
                "bulletFontName": "DejaVu-Bold",
                "bulletFontSize": 7,
                "spaceAfter": 3 * mm,
            }
            if ordered:
                list_options["start"] = "1"
            story.append(ListFlowable(items, **list_options))
            continue
        paragraph_lines.append(line)
        index += 1

    flush_paragraph()
    return story


def figure(path: Path, caption: str):
    image = Image(str(path))
    image._restrictSize(A4[0] - 40 * mm, 108 * mm)
    image.hAlign = "CENTER"
    return KeepTogether([
        image,
        Paragraph(inline_markup(caption), styles["CaptionCustom"]),
    ])


def build_pdf():
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc = CastleDocTemplate(
        str(OUTPUT),
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=19 * mm,
        bottomMargin=18 * mm,
        title="Castle Reborn: Technical and Classroom Report",
        author="Castle Reborn project",
        subject="Documented clean-room transformation of an MSX-era game into a 100-room Android classroom prototype",
    )
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="normal-frame")
    cover_frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="cover-frame")
    doc.addPageTemplates([
        PageTemplate(id="cover", frames=[cover_frame], onPage=cover_page),
        PageTemplate(id="normal", frames=[frame], onPage=normal_page),
    ])

    story = [
        Spacer(1, 20 * mm),
        Image(str(ROOT / "web" / "assets" / "icon.png"), width=41 * mm, height=41 * mm),
        Spacer(1, 13 * mm),
        Paragraph("A CLASSROOM REMAKE EXPERIMENT", styles["CoverEyebrow"]),
        Paragraph("CASTLE REBORN", styles["CoverTitle"]),
        Paragraph("The Clockwork Keep", styles["CoverSub"]),
        CoverRule(doc.width),
        Paragraph("Technical transformation report, complete 100-room catalogue, classroom guide and release verification", styles["CoverBody"]),
        Spacer(1, 9 * mm),
        Paragraph("Version 1.1 · 6 August 2026", styles["CoverBody"]),
        Paragraph("Original code, layouts, vector art and synthesised audio · Supplied ROM not embedded", styles["CoverBody"]),
        NextPageTemplate("normal"),
        PageBreak(),
        Paragraph("Contents", styles["H1Custom"]),
    ]
    contents = [
        "1. Visual overview",
        "2. Technical transformation report",
        "3. Classroom guide",
        "4. Complete 100-room catalogue",
        "5. Release test report",
    ]
    story.append(ListFlowable(
        [ListItem(Paragraph(item, styles["TOCItem"])) for item in contents],
        bulletType="1", start="1", leftIndent=8 * mm, spaceAfter=8 * mm,
    ))
    story.append(Paragraph(
        "This report records the identification of the supplied MSX artefact, the clean-room design boundary, every major implementation decision, all 100 room definitions at catalogue level, the Android packaging approach, automated evidence and classroom activities.",
        styles["BodyCustom"],
    ))
    story.extend([
        PageBreak(),
        Paragraph("1. Visual overview", styles["H1Custom"]),
        Paragraph("The six images below are outputs from automated browser/WebView-equivalent smoke tests, not design mock-ups.", styles["BodyCustom"]),
        figure(PREVIEWS / "01-title.png", "Figure 1. Responsive title screen and classroom positioning."),
        PageBreak(),
        figure(PREVIEWS / "02-gameplay.png", "Figure 2. Modern room renderer, HUD, touch controls and room guidance."),
        PageBreak(),
        figure(PREVIEWS / "03-automap.png", "Figure 3. Full serpentine 10×10 automap with 100 room cells."),
        PageBreak(),
        figure(PREVIEWS / "04-retro-palette.png", "Figure 4. The same game state in the flat 1986-inspired comparison palette."),
        PageBreak(),
        figure(PREVIEWS / "05-mobile-title-v1.1.png", "Figure 5. Version 1.1 title reflow at the reported short Android viewport; both journey actions remain visible."),
        PageBreak(),
        figure(PREVIEWS / "06-mobile-map-v1.1.png", "Figure 6. The signed APK’s local runtime opens the 100-room automap at the same constrained viewport."),
    ])

    documents = [
        ("2. Technical transformation report", ROOT / "docs" / "TECHNICAL_REPORT.md"),
        ("3. Classroom guide", ROOT / "docs" / "CLASSROOM_GUIDE.md"),
        ("4. Complete 100-room catalogue", ROOT / "docs" / "ROOM_CATALOGUE.md"),
        ("5. Release test report", ROOT / "docs" / "TEST_REPORT.md"),
    ]
    for heading, path in documents:
        story.extend([PageBreak(), Paragraph(heading, styles["H1Custom"])])
        parsed = markdown_story(path)
        if parsed and isinstance(parsed[0], Paragraph):
            # The Markdown title is redundant after the numbered divider.
            parsed = parsed[1:]
        story.extend(parsed)

    doc.build(story)
    print(f"Generated {OUTPUT}")


if __name__ == "__main__":
    build_pdf()
