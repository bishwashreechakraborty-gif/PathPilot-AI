"""Tests for Priority 9 (ML Skill-Gap Analysis) and Priority 10 (Recommendation Engine)."""

from app.models.career import CareerProfile, Skill

from tests.conftest import register_and_login


def test_skill_gap_math_cosine_career_matching_and_kmeans_guard(client, db_session):
    reg = register_and_login(client, "ml_gap@pathpilot.edu", "ML Test Student")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    ai_career = db_session.query(CareerProfile).filter(CareerProfile.slug == "ai-engineer").first()
    py = db_session.query(Skill).filter(Skill.slug == "python").first()
    rag = db_session.query(Skill).filter(Skill.slug == "nlp-rag").first()
    agents = db_session.query(Skill).filter(Skill.slug == "ai-agents").first()

    client.put(
        "/api/profile",
        headers=headers,
        json={
            "target_career_id": ai_career.id,
            "weekly_study_hours": 12,
            "skill_ratings": [
                {"skill_id": py.id, "self_rating": 85.0},
                {"skill_id": rag.id, "self_rating": 80.0},
                {"skill_id": agents.id, "self_rating": 75.0},
            ],
        },
    )

    gap_res = client.get("/api/skills/gaps", headers=headers)
    assert gap_res.status_code == 200, gap_res.text
    data = gap_res.json()

    assert data["career_name"] == "AI Engineer"
    assert 0.0 <= data["readiness_percentage"] <= 100.0

    # Verify Skill Gap = max(0, Target - Student Proficiency)
    for g in data["gaps"]:
        expected = max(0.0, round(g["target_proficiency"] - g["student_proficiency"], 2))
        assert abs(g["skill_gap"] - expected) < 0.05

    # Cosine similarity should rank AI Engineer above Frontend Developer for this profile
    matches = {m["career_slug"]: m["cosine_similarity"] for m in data["career_matches"]}
    assert matches["ai-engineer"] > matches["frontend-developer"]

    # Exploratory K-Means must report insufficient_data when < 10 students exist
    assert data["exploratory_clustering"]["status"] == "insufficient_data"


def test_recommendations_prerequisite_ordering_and_completion(client, db_session):
    reg = register_and_login(client, "rec_user@pathpilot.edu", "Rec Student")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    ml_career = db_session.query(CareerProfile).filter(CareerProfile.slug == "machine-learning-engineer").first()
    client.put(
        "/api/profile",
        headers=headers,
        json={
            "target_career_id": ml_career.id,
            "weekly_study_hours": 10,
            "learning_style": "hands_on",
        },
    )

    rec_res = client.post("/api/recommendations/refresh", headers=headers)
    assert rec_res.status_code == 200, rec_res.text
    recs = rec_res.json()
    assert len(recs) >= 4
    # Every recommendation must include an explanation and priority rank
    assert recs[0]["priority_rank"] == 1
    assert len(recs[0]["reason"]) > 20

    # Prerequisite check: Python Programming should appear before Machine Learning / Deep Learning
    slug_order = [r["skill_name"] for r in recs]
    if "Python Programming" in slug_order and "Deep Learning & Neural Networks" in slug_order:
        assert slug_order.index("Python Programming") < slug_order.index("Deep Learning & Neural Networks")

    # Complete first recommendation
    first_id = recs[0]["id"]
    comp = client.patch(f"/api/recommendations/{first_id}/complete", headers=headers)
    assert comp.status_code == 200
    assert comp.json()["status"] == "completed"
