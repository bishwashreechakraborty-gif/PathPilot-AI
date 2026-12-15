"""Tests for Priority 1-4 upgrades: duplicate quiz guard, agent DB persistence, sync, BOLA isolation, pagination."""

from app.models.career import Skill, StudentSkill

from tests.conftest import register_and_login


def test_duplicate_quiz_submission_rejected_with_409(client, db_session):
    reg = register_and_login(client, "dup_quiz@pathpilot.edu", "Dup Quizzer")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}
    user_id = reg["user"]["id"]

    py_skill = db_session.query(Skill).filter(Skill.slug == "python").first()
    gen = client.post(
        "/api/quizzes/generate",
        headers=headers,
        json={"topic": "Python Programming", "skill_id": py_skill.id, "difficulty": "intermediate", "num_questions": 3},
    )
    assert gen.status_code == 201
    quiz = gen.json()
    answers = {q["id"]: 0 for q in quiz["questions"]}

    first = client.post(
        f"/api/quizzes/{quiz['id']}/submit",
        headers=headers,
        json={"answers": answers, "time_taken_seconds": 60},
    )
    assert first.status_code == 200
    assert "topic_feedback" in first.json()

    # Second submission of the exact same quiz must be rejected with 409 Conflict
    second = client.post(
        f"/api/quizzes/{quiz['id']}/submit",
        headers=headers,
        json={"answers": answers, "time_taken_seconds": 60},
    )
    assert second.status_code == 409

    db_session.expire_all()
    st_skill = (
        db_session.query(StudentSkill)
        .filter(StudentSkill.user_id == user_id, StudentSkill.skill_id == py_skill.id)
        .first()
    )
    assert st_skill is not None
    assert st_skill.assessments_count == 1


def test_multi_agent_conversation_persistence_and_followup(client):
    reg = register_and_login(client, "agent_persist@pathpilot.edu", "Agent Persist")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    turn1 = client.post(
        "/api/agents/run",
        headers=headers,
        json={"query": "Analyze my skill gaps please", "mode": "auto"},
    )
    assert turn1.status_code == 200, turn1.text
    d1 = turn1.json()
    conv_id = d1["conversation_id"]
    assert conv_id
    assert d1["selected_agent"] == "skill_analysis"

    # Follow-up in same persisted conversation
    turn2 = client.post(
        "/api/agents/run",
        headers=headers,
        json={
            "query": "How is my progress looking?",
            "mode": "auto",
            "conversation_id": conv_id,
        },
    )
    assert turn2.status_code == 200
    assert turn2.json()["conversation_id"] == conv_id

    # Conversation appears in /api/conversations with all 4 messages
    conv_detail = client.get(f"/api/conversations/{conv_id}", headers=headers)
    assert conv_detail.status_code == 200
    assert len(conv_detail.json()["messages"]) == 4


def test_recommendation_roadmap_bidirectional_sync_and_idempotency(client):
    reg = register_and_login(client, "sync_user@pathpilot.edu", "Sync Student")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    rm = client.get("/api/roadmap", headers=headers).json()
    recs = client.get("/api/recommendations", headers=headers).json()
    assert len(rm["topics"]) > 0 and len(recs) > 0

    first_rec = recs[0]
    matching_topic = next((t for t in rm["topics"] if t["skill_id"] == first_rec["skill_id"]), None)
    assert matching_topic is not None

    # Complete recommendation -> RoadmapTopic should automatically mark completed
    c1 = client.patch(f"/api/recommendations/{first_rec['id']}/complete", headers=headers)
    assert c1.status_code == 200
    assert c1.json()["status"] == "completed"

    # Idempotent repeat completion
    c2 = client.patch(f"/api/recommendations/{first_rec['id']}/complete", headers=headers)
    assert c2.status_code == 200

    rm_after = client.get("/api/roadmap", headers=headers).json()
    synced_topic = next(t for t in rm_after["topics"] if t["id"] == matching_topic["id"])
    assert synced_topic["status"] == "completed"
    assert rm_after["progress_percentage"] > 0.0

    # Revert roadmap topic to in_progress -> Recommendation returns to active
    patch_back = client.patch(
        f"/api/roadmap/topics/{matching_topic['id']}",
        headers=headers,
        json={"status": "in_progress"},
    )
    assert patch_back.status_code == 200
    recs_after = client.get("/api/recommendations", headers=headers).json()
    reverted_rec = next(r for r in recs_after if r["id"] == first_rec["id"])
    assert reverted_rec["status"] == "active"


def test_cross_user_bola_isolation_and_health_db(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["database"] == "connected"

    user_a = register_and_login(client, "bola_a@pathpilot.edu", "BOLA User A")
    user_b = register_and_login(client, "bola_b@pathpilot.edu", "BOLA User B")
    h_a = {"Authorization": f"Bearer {user_a['access_token']}"}
    h_b = {"Authorization": f"Bearer {user_b['access_token']}"}

    # User A creates quiz, conversation, roadmap, recommendations
    quiz_a = client.post(
        "/api/quizzes/generate",
        headers=h_a,
        json={"topic": "Python", "difficulty": "beginner", "num_questions": 3},
    ).json()
    conv_a = client.post(
        "/api/agents/run",
        headers=h_a,
        json={"query": "Check my progress", "mode": "progress_monitoring"},
    ).json()
    rm_a = client.get("/api/roadmap", headers=h_a).json()
    rec_a = client.get("/api/recommendations", headers=h_a).json()[0]

    # User B cannot access or mutate any of User A's resources
    assert client.get(f"/api/quizzes/{quiz_a['id']}", headers=h_b).status_code == 404
    assert client.post(f"/api/quizzes/{quiz_a['id']}/submit", headers=h_b, json={"answers": {}}).status_code == 404
    assert client.get(f"/api/conversations/{conv_a['conversation_id']}", headers=h_b).status_code == 404
    assert client.delete(f"/api/conversations/{conv_a['conversation_id']}", headers=h_b).status_code == 404
    assert client.patch(f"/api/roadmap/topics/{rm_a['topics'][0]['id']}", headers=h_b, json={"status": "completed"}).status_code == 404
    assert client.patch(f"/api/recommendations/{rec_a['id']}/complete", headers=h_b).status_code == 404

    # Pagination parameters accepted cleanly
    assert client.get("/api/documents?limit=5&offset=0", headers=h_a).status_code == 200
    assert client.get("/api/conversations?limit=5&offset=0", headers=h_a).status_code == 200
    assert client.get("/api/quizzes/history?limit=5&offset=0", headers=h_a).status_code == 200
