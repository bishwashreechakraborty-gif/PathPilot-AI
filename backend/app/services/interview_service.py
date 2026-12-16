"""AI Mock Interview Studio: role-specific technical & HR question generation and rubric evaluation."""

import json
import logging
import re

from app.core.config import get_settings
from app.db.base import utc_now
from app.models.advanced import InterviewTurn, MockInterview
from app.models.career import CareerProfile
from app.models.roadmap import ProgressRecord
from app.rag.rag_service import call_gemini_text
from sqlalchemy.orm import Session, joinedload

logger = logging.getLogger("pathpilot.interview")

ROLE_QUESTION_BANK: dict[str, list[dict]] = {
    "technical": [
        {
            "question": "Walk through how you would design a rate-limited REST API endpoint and prevent abuse under concurrent traffic.",
            "rubric": ["algorithm/token bucket or sliding window", "storage/redis or memory", "HTTP 429 status & headers", "edge cases/trade-offs"],
        },
        {
            "question": "Explain the trade-offs between relational indexing (B-Tree vs Hash) and how you diagnose a slow SQL query.",
            "rubric": ["B-Tree range vs Hash equality", "EXPLAIN / query execution plan", "write amplification trade-off", "composite index ordering"],
        },
        {
            "question": "How do you prevent data leakage and evaluate model generalization when building a machine learning pipeline?",
            "rubric": ["train/validation/test split before preprocessing", "cross-validation", "appropriate metrics beyond accuracy", "regularization or tuning"],
        },
        {
            "question": "In a Retrieval-Augmented Generation (RAG) system, how do you reduce hallucinations and enforce multi-tenant data isolation?",
            "rubric": ["chunking & metadata filtering by user/tenant", "relevance threshold / abstention", "citation grounding", "prompt injection defense"],
        },
    ],
    "hr": [
        {
            "question": "Tell me about a challenging technical bug or architectural trade-off you resolved in a project. Use the STAR method.",
            "rubric": ["clear Situation & Task", "concrete technical Action taken", "measurable Result or outcome", "reflection / lesson learned"],
        },
        {
            "question": "Describe a situation where you had to learn an unfamiliar technology quickly to meet a deadline. How did you approach it?",
            "rubric": ["structured learning strategy", "verification / testing approach", "collaboration or documentation", "final delivery impact"],
        },
    ],
}


def start_mock_interview(
    db: Session,
    user_id: str,
    role_title: str,
    interview_type: str = "mixed",
    difficulty: str = "intermediate",
    num_questions: int = 4,
    career_id: str | None = None,
) -> MockInterview:
    if career_id:
        career = db.query(CareerProfile).filter(CareerProfile.id == career_id).first()
        if career and not role_title.strip():
            role_title = career.name

    questions_spec: list[dict] = []
    settings = get_settings()
    if settings.has_gemini_key:
        prompt = (
            f"Generate {num_questions} {difficulty}-level interview questions for a '{role_title}' candidate "
            f"(interview_type='{interview_type}'). Return ONLY a JSON array of objects, each with: "
            '{"category": "technical"|"hr", "question": "...", "rubric": ["criterion1", "criterion2", "criterion3"]}.'
        )
        raw, mode = call_gemini_text("You are a senior engineering interviewer. Return valid JSON only.", prompt)
        if raw and mode == "gemini_live":
            cleaned = re.sub(r"^```(?:json)?|```$", "", raw.strip(), flags=re.MULTILINE).strip()
            try:
                parsed = json.loads(cleaned)
                if isinstance(parsed, list):
                    for item in parsed[:num_questions]:
                        q_text = str(item.get("question", "")).strip()
                        cat = str(item.get("category", "technical")).lower()
                        if cat not in {"technical", "hr"}:
                            cat = "technical"
                        rubric = [str(r).strip() for r in item.get("rubric", []) if str(r).strip()]
                        if len(q_text) >= 15 and len(rubric) >= 2:
                            questions_spec.append({"category": cat, "question": q_text, "rubric": rubric[:5]})
            except json.JSONDecodeError:
                logger.warning("Gemini interview JSON parse failed; using curated interview bank.")

    if len(questions_spec) < num_questions:
        tech_pool = ROLE_QUESTION_BANK["technical"]
        hr_pool = ROLE_QUESTION_BANK["hr"]
        fallback_list: list[dict] = []
        if interview_type == "hr":
            fallback_list = list(hr_pool) + [
                {
                    "question": f"Why are you interested in a {role_title} internship/role, and which past project best prepares you for it?",
                    "rubric": ["role alignment", "specific project evidence", "ownership & impact"],
                },
                {
                    "question": "Tell me about a time you received critical feedback on your code or design. How did you respond?",
                    "rubric": ["openness to feedback", "concrete revision", "long-term improvement"],
                },
            ]
        elif interview_type == "technical":
            fallback_list = list(tech_pool)
        else:
            # Mixed technical + HR
            for idx in range(num_questions):
                if idx % 3 == 2:
                    fallback_list.append(hr_pool[(idx // 3) % len(hr_pool)])
                else:
                    fallback_list.append(tech_pool[idx % len(tech_pool)])

        for item in fallback_list:
            if len(questions_spec) >= num_questions:
                break
            if not any(q["question"] == item["question"] for q in questions_spec):
                cat = "hr" if item in hr_pool or interview_type == "hr" else "technical"
                questions_spec.append({"category": cat, "question": item["question"], "rubric": item["rubric"]})

    interview = MockInterview(
        user_id=user_id,
        career_id=career_id,
        role_title=role_title.strip() or "Software Engineer",
        interview_type=interview_type,
        difficulty=difficulty,
        status="in_progress",
    )
    db.add(interview)
    db.flush()

    for idx, spec in enumerate(questions_spec[:num_questions]):
        db.add(
            InterviewTurn(
                interview_id=interview.id,
                order_index=idx,
                category=spec["category"],
                question=spec["question"],
                evaluation_rubric=spec["rubric"],
            )
        )

    db.commit()
    return (
        db.query(MockInterview)
        .options(joinedload(MockInterview.turns))
        .filter(MockInterview.id == interview.id)
        .first()
    )


def _deterministic_evaluate_answer(turn: InterviewTurn, answer: str) -> dict:
    words = re.findall(r"[A-Za-z0-9_+#.-]+", answer)
    word_count = len(words)
    lower = answer.lower()

    # Evaluate rubric coverage via meaningful keyword hits per criterion
    criteria_scores: dict[str, float] = {}
    matched_criteria = 0
    for crit in turn.evaluation_rubric:
        crit_tokens = [t for t in re.findall(r"[a-z0-9]{3,}", crit.lower()) if t not in {"and", "the", "with", "for"}]
        hits = sum(1 for t in crit_tokens if t in lower)
        ratio = min(1.0, hits / max(1, len(crit_tokens) * 0.5))
        score_val = round(ratio * 100.0, 1)
        criteria_scores[crit] = score_val
        if score_val >= 50.0:
            matched_criteria += 1

    depth_score = min(100.0, (word_count / 65.0) * 100.0)
    structure_bonus = 10.0 if any(m in lower for m in ["first", "second", "because", "therefore", "trade-off", "result", "example"]) else 0.0
    rubric_avg = (sum(criteria_scores.values()) / len(criteria_scores)) if criteria_scores else 50.0

    final_score = round(min(100.0, 0.55 * rubric_avg + 0.35 * depth_score + structure_bonus), 1)

    suggestions: list[str] = []
    missing_crit = [c for c, sc in criteria_scores.items() if sc < 50.0]
    if missing_crit:
        suggestions.append(f"Explicitly address missing rubric points: {', '.join(missing_crit[:3])}.")
    if word_count < 35:
        suggestions.append("Expand your answer with concrete implementation details, complexity/trade-offs, or a STAR example.")
    if not structure_bonus:
        suggestions.append("Structure your response sequentially (problem -> mechanism/action -> trade-offs -> measurable outcome).")

    feedback = (
        f"Evaluated against {len(turn.evaluation_rubric)} rubric criteria ({matched_criteria} clearly covered, "
        f"{word_count} words). Overall turn score: {final_score}%."
    )
    return {
        "score": final_score,
        "criteria_scores": criteria_scores,
        "feedback": feedback,
        "improvement_suggestions": suggestions or ["Strong, well-structured response covering key rubric criteria."],
    }


def evaluate_interview_turn(
    db: Session,
    user_id: str,
    interview_id: str,
    turn_id: str,
    answer: str,
) -> MockInterview:
    interview = (
        db.query(MockInterview)
        .options(joinedload(MockInterview.turns))
        .filter(MockInterview.id == interview_id, MockInterview.user_id == user_id)
        .first()
    )
    if not interview:
        raise ValueError("Mock interview not found")

    turn = next((t for t in interview.turns if t.id == turn_id), None)
    if not turn:
        raise ValueError("Interview question turn not found")

    cleaned_answer = answer.strip()
    if len(cleaned_answer) < 5:
        raise ValueError("Please provide a more complete answer (at least 5 characters).")

    evaluation = _deterministic_evaluate_answer(turn, cleaned_answer)

    settings = get_settings()
    if settings.has_gemini_key:
        prompt = (
            f"Role: {interview.role_title} ({interview.difficulty})\n"
            f"Question: {turn.question}\n"
            f"Rubric: {turn.evaluation_rubric}\n"
            f"Candidate Answer: {cleaned_answer[:3000]}\n"
            'Return ONLY JSON: {"score": <0-100 float>, "feedback": "<2-3 sentences>", '
            '"improvement_suggestions": ["...", "..."]}'
        )
        raw, mode = call_gemini_text("You are a strict, constructive engineering interviewer. Output JSON only.", prompt)
        if raw and mode == "gemini_live":
            cleaned = re.sub(r"^```(?:json)?|```$", "", raw.strip(), flags=re.MULTILINE).strip()
            try:
                parsed = json.loads(cleaned)
                sc = float(parsed.get("score", evaluation["score"]))
                if 0 <= sc <= 100 and parsed.get("feedback"):
                    evaluation["score"] = round(sc, 1)
                    evaluation["feedback"] = str(parsed["feedback"]).strip()
                    if isinstance(parsed.get("improvement_suggestions"), list):
                        evaluation["improvement_suggestions"] = [str(s) for s in parsed["improvement_suggestions"][:4]]
            except (json.JSONDecodeError, TypeError, ValueError):
                pass

    turn.student_answer = cleaned_answer
    turn.score = evaluation["score"]
    turn.criteria_scores = evaluation["criteria_scores"]
    turn.feedback = evaluation["feedback"]
    turn.improvement_suggestions = evaluation["improvement_suggestions"]
    turn.answered_at = utc_now()

    answered_turns = [t for t in interview.turns if t.score is not None]
    if answered_turns:
        interview.overall_score = round(sum(float(t.score or 0.0) for t in answered_turns) / len(answered_turns), 2)
    if len(answered_turns) == len(interview.turns):
        interview.status = "completed"
        interview.completed_at = utc_now()
        db.add(
            ProgressRecord(
                user_id=user_id,
                activity_type="mock_interview",
                reference_id=interview.id,
                hours_spent=0.5,
                notes=f"Completed {interview.role_title} mock interview ({interview.overall_score}%)",
            )
        )

    db.commit()
    return (
        db.query(MockInterview)
        .options(joinedload(MockInterview.turns))
        .filter(MockInterview.id == interview.id)
        .first()
    )
