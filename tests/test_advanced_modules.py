"""Automated tests for the 9 Advanced PathPilot AI Modules and cross-user BOLA isolation."""

from unittest.mock import MagicMock

import pymupdf
from fastapi.testclient import TestClient

from tests.conftest import register_and_login


def _make_sample_pdf(text: str) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def test_readiness_and_achievements_and_showcase_baseline(client: TestClient):
    auth = register_and_login(client, "adv_base@pathpilot.edu", "Baseline Student")
    headers = {"Authorization": f"Bearer {auth['access_token']}"}

    # Readiness Intelligence Engine
    r = client.get("/api/readiness", headers=headers)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "overall_readiness_score" in data
    assert 0.0 <= data["overall_readiness_score"] <= 100.0
    assert len(data["dimensions"]) == 4
    assert {d["key"] for d in data["dimensions"]} == {"skills", "aptitude", "projects", "interviews"}

    # Achievements & Streaks
    ach = client.get("/api/achievements", headers=headers)
    assert ach.status_code == 200, ach.text
    ach_data = ach.json()
    assert ach_data["total_badges"] == 8
    assert ach_data["earned_count"] >= 0
    assert "current_streak_days" in ach_data

    # Technical Showcase
    sc = client.get("/api/showcase", headers=headers)
    assert sc.status_code == 200, sc.text
    sc_data = sc.json()
    assert "platform" in sc_data
    assert len(sc_data["architecture_pillars"]) == 4
    assert "evaluation_metrics" in sc_data


def test_resume_analyzer_and_isolation(client: TestClient):
    student_a = register_and_login(client, "resume_a@pathpilot.edu", "Student A")
    student_b = register_and_login(client, "resume_b@pathpilot.edu", "Student B")
    headers_a = {"Authorization": f"Bearer {student_a['access_token']}"}
    headers_b = {"Authorization": f"Bearer {student_b['access_token']}"}

    resume_text = (
        "Student A\n"
        "Email: resume_a@pathpilot.edu\n"
        "Education\nB.Tech Computer Science\n"
        "Skills\nPython, SQL, FastAPI, Docker, Git, REST APIs\n"
        "Projects\nBuilt a scalable REST API backend service in FastAPI with Docker and SQL.\n"
        "Reduced p95 latency by 35% through SQL indexing and caching.\n"
        "Experience\nBackend Engineering Intern (2025)\n"
    )
    pdf_bytes = _make_sample_pdf(resume_text)
    jd = "Looking for Backend Developer skilled in Python, FastAPI, SQL, Docker, Kubernetes, and Redis."

    res = client.post(
        "/api/resumes/analyze",
        headers=headers_a,
        files={"file": ("student_a_resume.pdf", pdf_bytes, "application/pdf")},
        data={"job_description": jd},
    )
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["filename"] == "student_a_resume.pdf"
    assert body["ats_score"] > 0
    assert "python" in [k.lower() for k in body["matched_keywords"]]
    assert "kubernetes" in [k.lower() for k in body["missing_keywords"]]
    assert len(body["recommendations"]) >= 1

    # Invalid file rejection
    bad = client.post(
        "/api/resumes/analyze",
        headers=headers_a,
        files={"file": ("notes.txt", b"not a pdf", "text/plain")},
    )
    assert bad.status_code == 400

    # Isolation: Student B cannot see or delete Student A's resume analysis
    list_b = client.get("/api/resumes", headers=headers_b)
    assert list_b.status_code == 200
    assert all(item["id"] != body["id"] for item in list_b.json())

    del_b = client.delete(f"/api/resumes/{body['id']}", headers=headers_b)
    assert del_b.status_code == 404

    del_a = client.delete(f"/api/resumes/{body['id']}", headers=headers_a)
    assert del_a.status_code == 204


def test_mock_interview_flow_and_isolation(client: TestClient):
    student_a = register_and_login(client, "int_a@pathpilot.edu", "Interview A")
    student_b = register_and_login(client, "int_b@pathpilot.edu", "Interview B")
    headers_a = {"Authorization": f"Bearer {student_a['access_token']}"}
    headers_b = {"Authorization": f"Bearer {student_b['access_token']}"}

    start = client.post(
        "/api/interviews/start",
        headers=headers_a,
        json={
            "role_title": "Backend Developer",
            "interview_type": "mixed",
            "difficulty": "intermediate",
            "num_questions": 2,
        },
    )
    assert start.status_code == 201, start.text
    interview = start.json()
    assert interview["status"] == "in_progress"
    assert len(interview["turns"]) == 2

    # Student B cannot view or answer Student A's interview
    assert client.get(f"/api/interviews/{interview['id']}", headers=headers_b).status_code == 404
    assert (
        client.post(
            f"/api/interviews/{interview['id']}/turns/{interview['turns'][0]['id']}/answer",
            headers=headers_b,
            json={"answer": "Unauthorized attempt to answer."},
        ).status_code
        == 404
    )

    # Answer both turns as Student A
    sample_answer = (
        "In my FastAPI backend project, I used repository-level indexing and asynchronous workers. "
        "Because database query time spiked during load tests, I added composite indexes and caching, "
        "reducing p95 response time by 42% as measured in Pytest benchmarks."
    )
    for idx, turn in enumerate(interview["turns"]):
        ans = client.post(
            f"/api/interviews/{interview['id']}/turns/{turn['id']}/answer",
            headers=headers_a,
            json={"answer": sample_answer},
        )
        assert ans.status_code == 200, ans.text
        updated = ans.json()
        assert updated["turns"][idx]["score"] is not None
        assert updated["turns"][idx]["feedback"]

    final_res = client.get(f"/api/interviews/{interview['id']}", headers=headers_a)
    assert final_res.status_code == 200
    final_data = final_res.json()
    assert final_data["status"] == "completed"
    assert final_data["overall_score"] is not None and final_data["overall_score"] > 0


def test_github_evaluator_with_mocked_api(client: TestClient, monkeypatch):
    auth = register_and_login(client, "gh_student@pathpilot.edu", "GH Student")
    headers = {"Authorization": f"Bearer {auth['access_token']}"}

    def fake_response(status_code: int, payload):
        resp = MagicMock()
        resp.status_code = status_code
        resp.json.return_value = payload
        return resp

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc, tb):
            return False

        def get(self, url: str, params=None, headers=None):
            if url.endswith("/users/octostudent"):
                return fake_response(200, {"login": "octostudent"})
            if url.endswith("/users/missinguser999"):
                return fake_response(404, {"message": "Not Found"})
            if "/users/octostudent/repos" in url:
                return fake_response(
                    200,
                    [
                        {
                            "name": "pathpilot-sample",
                            "fork": False,
                            "stargazers_count": 12,
                            "language": "Python",
                            "description": "ML & FastAPI career platform",
                            "license": {"spdx_id": "MIT"},
                            "html_url": "https://github.com/octostudent/pathpilot-sample",
                            "updated_at": "2026-10-01T12:00:00Z",
                            "default_branch": "main",
                        }
                    ],
                )
            if url.endswith("/repos/octostudent/pathpilot-sample/contents"):
                return fake_response(
                    200,
                    [
                        {"name": "README.md", "type": "file"},
                        {"name": "tests", "type": "dir"},
                        {"name": ".github", "type": "dir"},
                        {"name": "src", "type": "dir"},
                    ],
                )
            return fake_response(404, {})

    monkeypatch.setattr("app.services.github_service.httpx.Client", FakeClient)

    ok = client.post(
        "/api/github/evaluate",
        headers=headers,
        json={"github_username": "octostudent"},
    )
    assert ok.status_code == 201, ok.text
    gh_data = ok.json()
    assert gh_data["github_username"] == "octostudent"
    assert gh_data["repos_analyzed"] == 1
    assert gh_data["portfolio_score"] > 50
    assert gh_data["languages_summary"].get("Python") == 1

    # Not-found GitHub user cleanly returns 404
    missing = client.post(
        "/api/github/evaluate",
        headers=headers,
        json={"github_username": "missinguser999"},
    )
    assert missing.status_code == 404


def test_planner_jobs_and_knowledge_graph(client: TestClient):
    student_a = register_and_login(client, "kg_a@pathpilot.edu", "KG Student A")
    student_b = register_and_login(client, "kg_b@pathpilot.edu", "KG Student B")
    headers_a = {"Authorization": f"Bearer {student_a['access_token']}"}
    headers_b = {"Authorization": f"Bearer {student_b['access_token']}"}

    # Adaptive Learning Planner
    gen = client.post("/api/planner/generate", headers=headers_a)
    assert gen.status_code == 200, gen.text
    plan = gen.json()
    assert len(plan) >= 3
    item_id = plan[0]["id"]

    # Student B cannot modify Student A's plan item
    assert (
        client.patch(
            f"/api/planner/items/{item_id}",
            headers=headers_b,
            json={"status": "completed"},
        ).status_code
        == 404
    )

    toggle = client.patch(
        f"/api/planner/items/{item_id}",
        headers=headers_a,
        json={"status": "completed"},
    )
    assert toggle.status_code == 200
    assert toggle.json()["status"] == "completed"

    # Smart Job & Internship Matcher
    jobs = client.get("/api/jobs", headers=headers_a)
    assert jobs.status_code == 200
    assert len(jobs.json()) >= 5

    created = client.post(
        "/api/jobs",
        headers=headers_a,
        json={
            "title": "ML Engineering Intern",
            "company": "Acme Robotics",
            "location": "Bengaluru / Hybrid",
            "job_type": "internship",
            "description": "Seeking ML intern experienced in Python, PyTorch, SQL, Docker, and FastAPI.",
        },
    )
    assert created.status_code == 201, created.text
    job_data = created.json()
    assert job_data["company"] == "Acme Robotics"
    assert "match_score" in job_data

    # Student B does not see Student A's private job posting
    jobs_b = client.get("/api/jobs", headers=headers_b).json()
    assert all(j["id"] != job_data["id"] for j in jobs_b)

    apply_res = client.post(
        f"/api/jobs/{job_data['id']}/apply",
        headers=headers_a,
        json={"status": "applied", "notes": "Submitted tailored resume."},
    )
    assert apply_res.status_code == 200
    assert apply_res.json()["status"] == "applied"

    del_job = client.delete(f"/api/jobs/{job_data['id']}", headers=headers_a)
    assert del_job.status_code == 204

    # Knowledge Graph
    kg = client.get("/api/knowledge-graph", headers=headers_a)
    assert kg.status_code == 200, kg.text
    kg_data = kg.json()
    assert kg_data["summary"]["total_nodes"] > 10
    assert kg_data["summary"]["total_edges"] > 10
    assert any(n["type"] == "career" for n in kg_data["nodes"])
    assert any(n["type"] == "skill" for n in kg_data["nodes"])
