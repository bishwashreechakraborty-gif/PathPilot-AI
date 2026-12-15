"""Tests for Priority 3 (DB & Seeding) and Priority 4 (Auth & Student Profiles)."""

from app.models.career import CareerProfile, Skill

from tests.conftest import register_and_login


def test_health_and_seeded_catalog(client, db_session):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["llm_mode"] == "local_fallback"

    careers = db_session.query(CareerProfile).all()
    skills = db_session.query(Skill).all()
    assert len(careers) == 7
    assert len(skills) >= 20


def test_register_login_and_me_flow(client):
    reg = register_and_login(client, "alice@pathpilot.edu", "Alice Sharma")
    token = reg["access_token"]
    assert reg["user"]["email"] == "alice@pathpilot.edu"
    assert reg["user"]["profile"]["onboarding_completed"] is False

    # Duplicate email fails with 409
    dup = client.post(
        "/api/auth/register",
        json={
            "email": "alice@pathpilot.edu",
            "full_name": "Alice Duplicate",
            "password": "StrongPassword123!",
        },
    )
    assert dup.status_code == 409

    # Wrong password rejected
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "alice@pathpilot.edu", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401

    # Valid login works
    good_login = client.post(
        "/api/auth/login",
        json={"email": "alice@pathpilot.edu", "password": "StrongPassword123!"},
    )
    assert good_login.status_code == 200
    assert good_login.json()["user"]["id"] == reg["user"]["id"]

    # Protected /me endpoint
    unauth = client.get("/api/auth/me")
    assert unauth.status_code == 401

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["full_name"] == "Alice Sharma"


def test_profile_update_and_skill_ratings(client, db_session):
    reg = register_and_login(client, "bob@pathpilot.edu", "Bob Verma")
    token = reg["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    ai_career = db_session.query(CareerProfile).filter(CareerProfile.slug == "ai-engineer").first()
    python_skill = db_session.query(Skill).filter(Skill.slug == "python").first()
    assert ai_career is not None and python_skill is not None

    update_res = client.put(
        "/api/profile",
        headers=headers,
        json={
            "target_career_id": ai_career.id,
            "weekly_study_hours": 14,
            "learning_style": "hands_on",
            "preferred_difficulty": "intermediate",
            "bio": "Preparing for AI Engineering internships.",
            "onboarding_completed": True,
            "skill_ratings": [{"skill_id": python_skill.id, "self_rating": 72.0}],
        },
    )
    assert update_res.status_code == 200, update_res.text
    updated = update_res.json()
    assert updated["profile"]["target_career_id"] == ai_career.id
    assert updated["profile"]["target_career_name"] == "AI Engineer"
    assert updated["profile"]["weekly_study_hours"] == 14
    assert updated["profile"]["onboarding_completed"] is True
