"""Tests for Priority 8 (AI Quiz Generator & Skill Assessment)."""

import pymupdf
from app.models.career import Skill, StudentSkill
from app.services.quiz_service import validate_questions_payload

from tests.conftest import register_and_login


def test_quiz_payload_validation_filters_malformed_questions():
    raw = [
        {
            "prompt": "Too short",
            "options": ["A", "B", "C", "D"],
            "correct_index": 0,
            "explanation": "Valid explanation here.",
        },
        {
            "prompt": "What is a valid binary search tree invariant?",
            "options": ["Left < Root < Right", "Left < Root < Right", "C", "D"],
            "correct_index": 0,
            "explanation": "Duplicate options must be rejected.",
        },
        {
            "prompt": "Which HTTP status code indicates a newly created resource?",
            "options": ["200 OK", "201 Created", "400 Bad Request", "404 Not Found"],
            "correct_index": 1,
            "explanation": "HTTP 201 Created indicates successful resource creation.",
            "topic_tag": "HTTP",
        },
    ]
    valid = validate_questions_payload(raw)
    assert len(valid) == 1
    assert valid[0]["correct_index"] == 1


def test_quiz_generation_submission_and_skill_update(client, db_session):
    reg = register_and_login(client, "quiz_user@pathpilot.edu", "Quiz Student")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}
    user_id = reg["user"]["id"]

    python_skill = db_session.query(Skill).filter(Skill.slug == "python").first()
    assert python_skill is not None

    gen_res = client.post(
        "/api/quizzes/generate",
        headers=headers,
        json={
            "topic": "Python Programming",
            "skill_id": python_skill.id,
            "difficulty": "intermediate",
            "num_questions": 4,
        },
    )
    assert gen_res.status_code == 201, gen_res.text
    quiz = gen_res.json()
    assert quiz["question_count"] == 4
    assert len(quiz["questions"]) == 4
    # Correct index must not leak before submission
    assert "correct_index" not in quiz["questions"][0]

    # Submit answers (index 0 for all questions)
    answers = {q["id"]: 0 for q in quiz["questions"]}
    sub_res = client.post(
        f"/api/quizzes/{quiz['id']}/submit",
        headers=headers,
        json={"answers": answers, "time_taken_seconds": 120},
    )
    assert sub_res.status_code == 200, sub_res.text
    result = sub_res.json()
    assert result["total_questions"] == 4
    assert 0.0 <= result["score_percentage"] <= 100.0
    assert len(result["review"]) == 4
    assert "explanation" in result["review"][0]

    # History records the attempt
    hist_res = client.get("/api/quizzes/history", headers=headers)
    assert hist_res.status_code == 200
    assert len(hist_res.json()) == 1

    # StudentSkill updated deterministically
    db_session.expire_all()
    st_skill = (
        db_session.query(StudentSkill)
        .filter(StudentSkill.user_id == user_id, StudentSkill.skill_id == python_skill.id)
        .first()
    )
    assert st_skill is not None
    assert st_skill.assessments_count == 1
    assert st_skill.proficiency_score == result["score_percentage"]


def test_quiz_generation_from_uploaded_document(client):
    reg = register_and_login(client, "doc_quiz@pathpilot.edu", "Doc Quizzer")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text(
        (72, 72),
        (
            "Database Indexing Notes.\n"
            "B-Tree indexes maintain balanced logarithmic search paths for range queries and equality lookups.\n"
            "Hash indexes accelerate O(1) equality checks but do not support range predicates.\n"
            "Write amplification occurs when excessive secondary indexes slow down INSERT and UPDATE operations."
        ),
        fontsize=11,
    )
    pdf_bytes = doc.tobytes()
    doc.close()

    up = client.post(
        "/api/documents/upload",
        headers=headers,
        files={"file": ("db_indexing.pdf", pdf_bytes, "application/pdf")},
    )
    assert up.status_code == 201
    doc_id = up.json()["id"]

    gen = client.post(
        "/api/quizzes/generate",
        headers=headers,
        json={
            "topic": "Database Indexing",
            "document_id": doc_id,
            "difficulty": "beginner",
            "num_questions": 3,
        },
    )
    assert gen.status_code == 201
    assert len(gen.json()["questions"]) == 3
