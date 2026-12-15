"""LangGraph Multi-Agent Orchestrator with 6 specialized agents, LLM routing, and strict tool boundaries."""

import json
import logging
import re
import time
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FuturesTimeoutError
from typing import Any, Literal, TypedDict

from app.core.config import get_settings
from app.ml.recommender import generate_personalized_recommendations
from app.ml.skill_gap import compute_skill_gap_analysis
from app.models.quiz import QuizAttempt
from app.models.roadmap import LearningRoadmap, ProgressRecord
from app.rag.rag_service import call_gemini_text, run_rag_query
from app.services.quiz_service import generate_quiz_for_student
from langgraph.graph import END, START, StateGraph
from sqlalchemy.orm import Session

logger = logging.getLogger("pathpilot.agents")

AgentRoute = Literal[
    "academic_tutor",
    "skill_analysis",
    "career_planning",
    "quiz_agent",
    "progress_monitoring",
]

VALID_ROUTES = {
    "academic_tutor",
    "skill_analysis",
    "career_planning",
    "quiz_agent",
    "progress_monitoring",
}
MAX_RETRIES = 2


class AgentState(TypedDict):
    user_id: str
    query: str
    requested_mode: str
    selected_agent: str
    routing_method: str
    answer: str
    citations: list[dict]
    structured_data: dict[str, Any]
    trace: list[dict[str, Any]]
    retries: int
    llm_mode: str
    error: str | None


def _classify_intent_deterministic(query: str) -> AgentRoute:
    """Deterministic keyword fallback classifier for coordinator routing."""
    q = query.lower()
    if any(k in q for k in ["quiz", "test me", "mcq", "practice question", "assess me"]):
        return "quiz_agent"
    if any(k in q for k in ["skill gap", "weak", "proficiency", "readiness", "analyze my skills"]):
        return "skill_analysis"
    if any(k in q for k in ["career", "recommend", "roadmap", "what should i learn", "study plan"]):
        return "career_planning"
    if any(k in q for k in ["progress", "streak", "how am i doing", "hours", "adjust", "completed"]):
        return "progress_monitoring"
    return "academic_tutor"


def _classify_intent(query: str, requested_mode: str) -> tuple[AgentRoute, str]:
    """Coordinator routing: honors explicit mode, uses Gemini classification if configured, else deterministic."""
    if requested_mode in VALID_ROUTES:
        return requested_mode, "explicit_user_selection"  # type: ignore[return-value]

    settings = get_settings()
    if settings.has_gemini_key:
        system_prompt = (
            "You are the Coordinator Agent for PathPilot AI. Classify the student's request into exactly ONE route:\n"
            "- academic_tutor: questions about lecture notes, PDFs, or CS theory/concepts\n"
            "- skill_analysis: questions about skill gaps, proficiency, readiness, weak topics\n"
            "- career_planning: questions about target careers, learning recommendations, or study roadmaps\n"
            "- quiz_agent: requests to generate a quiz, MCQs, or practice test\n"
            "- progress_monitoring: requests to review progress, logged hours, quiz scores, or schedule adjustments\n"
            'Respond ONLY with JSON: {"route": "<one_of_the_5_routes>", "reason": "<short_reason>"}'
        )
        raw, mode = call_gemini_text(system_prompt, f"Student request: {query}")
        if raw and mode == "gemini_live":
            cleaned = re.sub(r"^```(?:json)?|```$", "", raw.strip(), flags=re.MULTILINE).strip()
            try:
                parsed = json.loads(cleaned)
                route = str(parsed.get("route", "")).strip()
                if route in VALID_ROUTES:
                    return route, "gemini_intent_classifier"  # type: ignore[return-value]
            except json.JSONDecodeError:
                logger.warning("Coordinator Gemini routing JSON parse failed; using deterministic fallback.")

    return _classify_intent_deterministic(query), "deterministic_fallback"


def build_agent_graph(db: Session):
    """Construct a controlled LangGraph workflow bound to an authenticated request DB session."""
    settings = get_settings()
    timeout_sec = max(5, settings.AGENT_TIMEOUT_SECONDS)

    def _run_with_retry(node_name: str, state: AgentState, fn) -> dict:
        attempts = 0
        start = time.perf_counter()
        last_exc: Exception | None = None
        while attempts <= MAX_RETRIES:
            attempts += 1
            try:
                with ThreadPoolExecutor(max_workers=1) as pool:
                    future = pool.submit(fn)
                    result = future.result(timeout=timeout_sec)
                elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
                trace_entry = {
                    "agent": node_name,
                    "status": "ok",
                    "attempts": attempts,
                    "latency_ms": elapsed_ms,
                }
                return {
                    **result,
                    "trace": [*state["trace"], trace_entry],
                    "retries": state["retries"] + (attempts - 1),
                    "error": None,
                }
            except FuturesTimeoutError as exc:
                last_exc = TimeoutError(f"{node_name} timed out after {timeout_sec}s")
                logger.warning("Agent %s attempt %d timed out: %s", node_name, attempts, exc)
            except Exception as exc:
                last_exc = exc
                logger.warning("Agent %s attempt %d failed: %s", node_name, attempts, exc)

        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
        return {
            "answer": f"The {node_name} could not complete the request after bounded retries. Please try again.",
            "error": str(last_exc),
            "trace": [
                *state["trace"],
                {"agent": node_name, "status": "error", "attempts": attempts, "latency_ms": elapsed_ms},
            ],
        }

    # 1. Coordinator Agent
    def coordinator_node(state: AgentState) -> dict:
        t0 = time.perf_counter()
        route, method = _classify_intent(state["query"], state["requested_mode"])
        trace_entry = {
            "agent": "Coordinator Agent",
            "status": "routed",
            "selected_route": route,
            "routing_method": method,
            "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
        }
        return {
            "selected_agent": route,
            "routing_method": method,
            "trace": [*state["trace"], trace_entry],
        }

    # 2. Academic Tutor Agent (RAG Tool ONLY)
    def academic_tutor_node(state: AgentState) -> dict:
        def _exec():
            rag = run_rag_query(user_id=state["user_id"], question=state["query"])
            return {
                "answer": rag["answer"],
                "citations": rag["citations"],
                "llm_mode": rag["llm_mode"],
                "structured_data": {
                    "grounded": rag["grounded"],
                    "agent": "Academic Tutor Agent",
                    "retrieval_debug": rag.get("retrieval_debug", {}),
                },
            }

        return _run_with_retry("Academic Tutor Agent", state, _exec)

    # 3. Skill Analysis Agent (Deterministic ML Gap Tool ONLY)
    def skill_analysis_node(state: AgentState) -> dict:
        def _exec():
            analysis = compute_skill_gap_analysis(db, state["user_id"])
            top_gaps = analysis["gaps"][:4]
            gap_lines = "\n".join(
                f"- **{g['skill_name']}**: Current {g['student_proficiency']:.0f}% vs Target {g['target_proficiency']:.0f}% (Gap: {g['skill_gap']:.0f}%)"
                for g in top_gaps
            )
            best_match = analysis["career_matches"][0] if analysis["career_matches"] else None
            summary_prompt = (
                f"Student question: {state['query']}\n"
                f"Target career: {analysis['career_name']} (Readiness: {analysis['readiness_percentage']}%)\n"
                f"Top skill gaps:\n{gap_lines}\n"
                "Provide concise, encouraging, actionable interpretation."
            )
            llm_reply, mode = call_gemini_text(
                "You are PathPilot AI's Skill Analysis Agent. Interpret deterministic ML scores accurately without inventing numbers.",
                summary_prompt,
            )
            answer = llm_reply or (
                f"**Skill Analysis for {analysis['career_name']}** "
                f"(Readiness: **{analysis['readiness_percentage']}%**):\n\n"
                f"{gap_lines}\n\n"
                + (
                    f"Highest cosine-similarity career match: **{best_match['career_name']}** "
                    f"(similarity `{best_match['cosine_similarity']:.2f}`)."
                    if best_match
                    else ""
                )
            )
            return {
                "answer": answer,
                "llm_mode": mode,
                "structured_data": {
                    "agent": "Skill Analysis Agent",
                    "readiness_percentage": analysis["readiness_percentage"],
                    "career_name": analysis["career_name"],
                    "top_gaps": top_gaps,
                },
            }

        return _run_with_retry("Skill Analysis Agent", state, _exec)

    # 4. Career Planning Agent (Recommender Service ONLY)
    def career_planning_node(state: AgentState) -> dict:
        def _exec():
            recs = generate_personalized_recommendations(db, state["user_id"], refresh_existing=False)
            top_recs = recs[:4]
            rec_lines = "\n".join(
                f"{r.priority_rank}. **{r.skill.name if r.skill else r.skill_id}** "
                f"(~{r.estimated_hours}h, gap {r.skill_gap:.0f}%): {r.reason}"
                for r in top_recs
            )
            llm_reply, mode = call_gemini_text(
                "You are PathPilot AI's Career Planning Agent. Summarize the recommended sequence clearly.",
                f"Student asked: {state['query']}\nRecommendations:\n{rec_lines}",
            )
            answer = llm_reply or (
                f"**Career Planning Recommendations** (ordered by prerequisites & gap priority):\n\n{rec_lines}"
            )
            return {
                "answer": answer,
                "llm_mode": mode,
                "structured_data": {
                    "agent": "Career Planning Agent",
                    "recommendations_count": len(recs),
                    "top_topics": [r.skill.name if r.skill else r.skill_id for r in top_recs],
                },
            }

        return _run_with_retry("Career Planning Agent", state, _exec)

    # 5. Quiz Agent (Validated Quiz Generator ONLY)
    def quiz_agent_node(state: AgentState) -> dict:
        def _exec():
            topic = state["query"]
            for prefix in ["quiz me on", "generate a quiz on", "test me on", "quiz on", "practice"]:
                if prefix in topic.lower():
                    idx = topic.lower().index(prefix) + len(prefix)
                    cleaned = topic[idx:].strip(" :.?!")
                    if len(cleaned) >= 2:
                        topic = cleaned
                    break
            topic = topic[:80] or "Data Structures & Algorithms"
            quiz = generate_quiz_for_student(
                db=db,
                user_id=state["user_id"],
                topic=topic,
                difficulty="intermediate",
                num_questions=4,
            )
            gen_mode = getattr(quiz, "generation_mode", "local_fallback")
            return {
                "answer": (
                    f"I have created a new **4-question intermediate quiz** on **{quiz.topic}** "
                    f"(Quiz ID: `{quiz.id}`). Head to the **Quizzes** page to take it and update your skill profile!"
                ),
                "llm_mode": gen_mode,
                "structured_data": {
                    "agent": "Quiz Agent",
                    "quiz_id": quiz.id,
                    "title": quiz.title,
                    "question_count": quiz.question_count,
                },
            }

        return _run_with_retry("Quiz Agent", state, _exec)

    # 6. Progress Monitoring Agent (Read-only Analytics Inspection ONLY)
    def progress_monitoring_node(state: AgentState) -> dict:
        def _exec():
            attempts = db.query(QuizAttempt).filter(QuizAttempt.user_id == state["user_id"]).all()
            records = db.query(ProgressRecord).filter(ProgressRecord.user_id == state["user_id"]).all()
            roadmap = (
                db.query(LearningRoadmap)
                .filter(LearningRoadmap.user_id == state["user_id"])
                .order_by(LearningRoadmap.updated_at.desc())
                .first()
            )
            avg_score = round(sum(a.score_percentage for a in attempts) / len(attempts), 1) if attempts else 0.0
            total_hours = round(sum(r.hours_spent for r in records), 1)
            rm_pct = roadmap.progress_percentage if roadmap else 0.0

            suggestion = (
                "Great momentum—consider raising target difficulty to Advanced on your next diagnostic quiz."
                if avg_score >= 75 and len(attempts) >= 2
                else "Focus on completing your top 2 Week-1 roadmap topics and taking a diagnostic quiz to calibrate proficiency."
            )
            stats_prompt = (
                f"Student question: {state['query']}\n"
                f"Quizzes completed: {len(attempts)} (avg {avg_score}%), Logged hours: {total_hours}h, "
                f"Roadmap progress: {rm_pct}%.\nBaseline advice: {suggestion}"
            )
            llm_reply, mode = call_gemini_text(
                "You are PathPilot AI's Progress Monitoring Agent. Summarize exact progress metrics and give practical study adjustments.",
                stats_prompt,
            )
            answer = llm_reply or (
                f"**Progress Monitoring Summary:**\n"
                f"- Quizzes completed: **{len(attempts)}** (Average score: **{avg_score}%**)\n"
                f"- Logged study hours: **{total_hours}h**\n"
                f"- Roadmap completion: **{rm_pct}%**\n\n"
                f"**Adjustment Recommendation:** {suggestion}"
            )
            return {
                "answer": answer,
                "llm_mode": mode,
                "structured_data": {
                    "agent": "Progress Monitoring Agent",
                    "quizzes_completed": len(attempts),
                    "average_quiz_score": avg_score,
                    "logged_hours": total_hours,
                    "roadmap_progress": rm_pct,
                },
            }

        return _run_with_retry("Progress Monitoring Agent", state, _exec)

    graph = StateGraph(AgentState)
    graph.add_node("coordinator", coordinator_node)
    graph.add_node("academic_tutor", academic_tutor_node)
    graph.add_node("skill_analysis", skill_analysis_node)
    graph.add_node("career_planning", career_planning_node)
    graph.add_node("quiz_agent", quiz_agent_node)
    graph.add_node("progress_monitoring", progress_monitoring_node)

    graph.add_edge(START, "coordinator")
    graph.add_conditional_edges(
        "coordinator",
        lambda s: s["selected_agent"],
        {
            "academic_tutor": "academic_tutor",
            "skill_analysis": "skill_analysis",
            "career_planning": "career_planning",
            "quiz_agent": "quiz_agent",
            "progress_monitoring": "progress_monitoring",
        },
    )
    for leaf in [
        "academic_tutor",
        "skill_analysis",
        "career_planning",
        "quiz_agent",
        "progress_monitoring",
    ]:
        graph.add_edge(leaf, END)

    return graph.compile()


def execute_multi_agent_workflow(
    db: Session,
    user_id: str,
    query: str,
    requested_mode: str = "auto",
) -> AgentState:
    """Invoke the compiled LangGraph multi-agent workflow safely."""
    app_graph = build_agent_graph(db)
    initial_state: AgentState = {
        "user_id": user_id,
        "query": query,
        "requested_mode": requested_mode,
        "selected_agent": "",
        "routing_method": "",
        "answer": "",
        "citations": [],
        "structured_data": {},
        "trace": [],
        "retries": 0,
        "llm_mode": "local_fallback",
        "error": None,
    }
    return app_graph.invoke(initial_state)
