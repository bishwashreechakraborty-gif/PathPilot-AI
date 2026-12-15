"""Tests for Priority 11 (LangGraph Agents), Priority 12 (Roadmap), and Priority 13 (Dashboard & PDF Reports)."""

import pymupdf

from tests.conftest import register_and_login


def test_langgraph_multi_agent_routing_and_execution(client):
    reg = register_and_login(client, "agents@pathpilot.edu", "Agent Tester")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    # Coordinator auto-routing to Skill Analysis Agent
    res_skill = client.post(
        "/api/agents/run",
        headers=headers,
        json={"query": "Please analyze my skill gap and readiness", "mode": "auto"},
    )
    assert res_skill.status_code == 200, res_skill.text
    d_skill = res_skill.json()
    assert d_skill["selected_agent"] == "skill_analysis"
    assert len(d_skill["trace"]) == 2
    assert d_skill["trace"][0]["agent"] == "Coordinator Agent"
    assert d_skill["trace"][1]["agent"] == "Skill Analysis Agent"

    # Coordinator auto-routing to Career Planning Agent
    res_career = client.post(
        "/api/agents/run",
        headers=headers,
        json={"query": "What should I learn next for my career roadmap?", "mode": "auto"},
    )
    assert res_career.status_code == 200
    assert res_career.json()["selected_agent"] == "career_planning"

    # Quiz Agent creates a real validated quiz
    res_quiz = client.post(
        "/api/agents/run",
        headers=headers,
        json={"query": "Quiz me on Data Structures & Algorithms", "mode": "auto"},
    )
    assert res_quiz.status_code == 200
    assert res_quiz.json()["selected_agent"] == "quiz_agent"
    assert "quiz_id" in res_quiz.json()["structured_data"]

    # Progress Monitoring Agent
    res_prog = client.post(
        "/api/agents/run",
        headers=headers,
        json={"query": "How is my progress going?", "mode": "auto"},
    )
    assert res_prog.status_code == 200
    assert res_prog.json()["selected_agent"] == "progress_monitoring"


def test_roadmap_dashboard_and_pdf_reports(client):
    reg = register_and_login(client, "roadmap_dash@pathpilot.edu", "Roadmap Student")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    # Get auto-created roadmap
    rm_res = client.get("/api/roadmap", headers=headers)
    assert rm_res.status_code == 200, rm_res.text
    rm = rm_res.json()
    assert len(rm["topics"]) >= 5
    first_topic_id = rm["topics"][0]["id"]

    # Mark first topic completed and verify progress percentage updates
    patch_res = client.patch(
        f"/api/roadmap/topics/{first_topic_id}",
        headers=headers,
        json={"status": "completed"},
    )
    assert patch_res.status_code == 200
    updated_rm = patch_res.json()
    assert updated_rm["progress_percentage"] > 0.0

    # Dashboard summary reflects real stored DB state
    sum_res = client.get("/api/dashboard/summary", headers=headers)
    assert sum_res.status_code == 200
    summary = sum_res.json()
    assert summary["completed_topics"] >= 1
    assert summary["logged_study_hours"] > 0.0

    # Dashboard analytics
    ana_res = client.get("/api/dashboard/analytics", headers=headers)
    assert ana_res.status_code == 200
    analytics = ana_res.json()
    assert analytics["topic_status_counts"]["completed"] >= 1
    assert len(analytics["skill_proficiency_breakdown"]) >= 5

    # Downloadable PDF reports (progress, skills, roadmap)
    for rtype in ("progress", "skills", "roadmap"):
        rep = client.get(f"/api/reports/{rtype}", headers=headers)
        assert rep.status_code == 200
        assert rep.headers["content-type"] == "application/pdf"
        assert rep.content[:5] == b"%PDF-"
        doc = pymupdf.open(stream=rep.content, filetype="pdf")
        assert len(doc) >= 1
        doc.close()
