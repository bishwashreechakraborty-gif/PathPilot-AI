"""Downloadable PDF report generation using ReportLab backed by live database records."""

from datetime import UTC, datetime
from io import BytesIO

from app.ml.skill_gap import compute_skill_gap_analysis
from app.models.roadmap import LearningRoadmap
from app.models.user import User
from app.services.dashboard_service import get_dashboard_summary
from app.services.roadmap_service import build_or_update_roadmap
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session, joinedload


def generate_pdf_report(db: Session, user: User, report_type: str) -> tuple[bytes, str]:
    """Build a structured PDF report ('progress', 'skills', or 'roadmap') and return (bytes, filename)."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=48,
        leftMargin=48,
        topMargin=48,
        bottomMargin=48,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "PathPilotTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=colors.HexColor("#1e1b4b"),
        spaceAfter=6,
    )
    subtitle_style = ParagraphStyle(
        "PathPilotSub",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#475569"),
        spaceAfter=14,
    )
    h2_style = ParagraphStyle(
        "PathPilotH2",
        parent=styles["Heading2"],
        fontSize=13,
        textColor=colors.HexColor("#4c1d95"),
        spaceBefore=12,
        spaceAfter=6,
    )

    story = []
    timestamp_str = datetime.now(UTC).strftime("%Y-%m-%d %H:%M UTC")
    report_titles = {
        "progress": "Learning Progress & Career Readiness Report",
        "skills": "Skill Assessment & Gap Analysis Report",
        "roadmap": "Personalized Career Learning Roadmap Report",
    }

    story.append(Paragraph(f"PathPilot AI — {report_titles.get(report_type, 'Student Report')}", title_style))
    story.append(
        Paragraph(
            f"Student: <b>{user.full_name}</b> ({user.email}) | Generated: {timestamp_str}",
            subtitle_style,
        )
    )

    summary = get_dashboard_summary(db, user.id)
    analysis = compute_skill_gap_analysis(db, user.id)

    if report_type in {"progress", "skills"}:
        story.append(Paragraph("Executive Summary", h2_style))
        summary_rows = [
            ["Metric", "Value"],
            ["Target Career Role", str(summary["target_career_name"] or "Not Selected")],
            ["Career Readiness Index", f"{summary['career_readiness']}%"],
            ["Overall Progress", f"{summary['overall_progress']}%"],
            ["Quizzes Completed", str(summary["quizzes_completed"])],
            ["Average Quiz Score", f"{summary['average_quiz_score']}%"],
            ["Roadmap Topics Completed", f"{summary['completed_topics']} / {summary['total_topics']}"],
            ["Logged Study Hours", f"{summary['logged_study_hours']} hrs"],
        ]
        tbl = Table(summary_rows, colWidths=[220, 280])
        tbl.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#312e81")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                    ("PADDING", (0, 0), (-1, -1), 6),
                ]
            )
        )
        story.append(tbl)
        story.append(Spacer(1, 10))

    if report_type in {"skills", "progress"}:
        story.append(Paragraph(f"Skill-Gap Matrix ({analysis['career_name']})", h2_style))
        gap_rows = [["Skill", "Category", "Current", "Target", "Gap", "Status"]]
        for g in analysis["gaps"]:
            gap_rows.append(
                [
                    g["skill_name"][:30],
                    g["category"],
                    f"{g['student_proficiency']:.0f}%",
                    f"{g['target_proficiency']:.0f}%",
                    f"{g['skill_gap']:.0f}%",
                    g["status"].replace("_", " ").title(),
                ]
            )
        gap_tbl = Table(gap_rows, colWidths=[150, 85, 55, 55, 50, 105])
        gap_tbl.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4c1d95")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(gap_tbl)
        story.append(Spacer(1, 10))

    if report_type == "roadmap":
        roadmap = (
            db.query(LearningRoadmap)
            .options(joinedload(LearningRoadmap.topics))
            .filter(LearningRoadmap.user_id == user.id)
            .order_by(LearningRoadmap.updated_at.desc())
            .first()
        )
        if not roadmap:
            roadmap = build_or_update_roadmap(db, user.id)
        story.append(
            Paragraph(
                f"{roadmap.title} (Progress: {roadmap.progress_percentage}%, {roadmap.weekly_hours} hrs/week)",
                h2_style,
            )
        )
        rm_rows = [["Week", "Topic", "Est. Hours", "Status"]]
        for t in sorted(roadmap.topics, key=lambda x: x.order_index):
            rm_rows.append(
                [
                    f"Week {t.week_number}",
                    t.title[:48],
                    f"{t.estimated_hours}h",
                    t.status.replace("_", " ").title(),
                ]
            )
        rm_tbl = Table(rm_rows, colWidths=[65, 275, 70, 90])
        rm_tbl.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1d4ed8")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(rm_tbl)

    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    filename = f"pathpilot_{report_type}_report.pdf"
    return pdf_bytes, filename
