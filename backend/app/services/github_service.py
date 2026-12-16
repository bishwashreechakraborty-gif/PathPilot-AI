"""GitHub Portfolio Evaluator: real GitHub REST API inspection with optional token authorization."""

import logging
import os
import re

import httpx
from app.models.advanced import GitHubEvaluation
from app.models.roadmap import ProgressRecord
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

logger = logging.getLogger("pathpilot.github")

GITHUB_API_BASE = "https://api.github.com"


def _validate_github_username(username: str) -> str:
    cleaned = username.strip().lstrip("@")
    if not re.match(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$", cleaned):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid GitHub username format.",
        )
    return cleaned


def evaluate_github_portfolio(
    db: Session,
    user_id: str,
    github_username: str,
    github_token: str | None = None,
) -> GitHubEvaluation:
    """Fetch real public repositories from GitHub API and score documentation, testing, and organization."""
    username = _validate_github_username(github_username)
    token = (github_token or os.environ.get("GITHUB_TOKEN") or "").strip()

    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "PathPilot-AI-Evaluator/1.0",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    try:
        with httpx.Client(timeout=12.0, headers=headers) as client:
            user_resp = client.get(f"{GITHUB_API_BASE}/users/{username}")
            if user_resp.status_code == 404:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"GitHub user '{username}' was not found.",
                )
            if user_resp.status_code == 401:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Provided GitHub token was rejected by GitHub API.",
                )
            if user_resp.status_code == 403:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="GitHub API rate limit exceeded. Provide a personal access token (read-only public_repo) to inspect repositories.",
                )
            user_resp.raise_for_status()

            repos_resp = client.get(
                f"{GITHUB_API_BASE}/users/{username}/repos",
                params={"sort": "updated", "per_page": 12, "type": "owner"},
            )
            repos_resp.raise_for_status()
            repos = [r for r in repos_resp.json() if not r.get("fork")]

            if not repos:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"No non-fork public repositories found for '{username}'.",
                )

            repo_details: list[dict] = []
            languages_summary: dict[str, int] = {}

            for repo in repos[:8]:
                repo_name = repo["name"]
                lang = repo.get("language") or "Other"
                languages_summary[lang] = languages_summary.get(lang, 0) + 1

                # Inspect root tree/contents on default branch for README, tests, and CI
                has_readme = False
                has_tests = False
                has_ci = False
                has_license = bool(repo.get("license"))
                contents_resp = client.get(f"{GITHUB_API_BASE}/repos/{username}/{repo_name}/contents")
                if contents_resp.status_code == 200 and isinstance(contents_resp.json(), list):
                    names = {item.get("name", "").lower() for item in contents_resp.json()}
                    has_readme = any(n.startswith("readme") for n in names)
                    has_tests = any(n in {"tests", "test", "__tests__", "spec"} or "test" in n for n in names)
                    has_ci = ".github" in names or ".gitlab-ci.yml" in names

                desc = (repo.get("description") or "").strip()
                topics = repo.get("topics") or []
                repo_score = 0.0
                if has_readme:
                    repo_score += 30.0
                if desc:
                    repo_score += 15.0
                if has_tests:
                    repo_score += 25.0
                if has_ci:
                    repo_score += 15.0
                if has_license or topics:
                    repo_score += 15.0

                repo_details.append(
                    {
                        "name": repo_name,
                        "html_url": repo.get("html_url", ""),
                        "description": desc,
                        "language": lang,
                        "stars": int(repo.get("stargazers_count", 0)),
                        "forks": int(repo.get("forks_count", 0)),
                        "topics": topics[:6],
                        "has_readme": has_readme,
                        "has_tests": has_tests,
                        "has_ci": has_ci,
                        "has_license": has_license,
                        "repo_score": round(repo_score, 1),
                    }
                )
    except HTTPException:
        raise
    except httpx.HTTPError as exc:
        logger.warning("GitHub API error for %s: %s", username, exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to reach GitHub API from this environment. Verify network access or try again later.",
        ) from exc

    avg_score = round(sum(r["repo_score"] for r in repo_details) / len(repo_details), 2)
    readme_ratio = sum(1 for r in repo_details if r["has_readme"]) / len(repo_details)
    test_ratio = sum(1 for r in repo_details if r["has_tests"]) / len(repo_details)
    ci_ratio = sum(1 for r in repo_details if r["has_ci"]) / len(repo_details)

    strengths: list[str] = []
    improvements: list[str] = []
    if readme_ratio >= 0.75:
        strengths.append(f"Strong documentation discipline ({int(readme_ratio * 100)}% of inspected repos include a README).")
    else:
        improvements.append("Add structured READMEs with setup instructions, architecture overview, and screenshots to key repositories.")

    if test_ratio >= 0.5:
        strengths.append(f"Automated tests detected in {int(test_ratio * 100)}% of inspected repositories.")
    else:
        improvements.append("Add unit/integration test suites (`tests/` directory with Pytest/Vitest) to demonstrate engineering rigor.")

    if ci_ratio > 0:
        strengths.append("CI/CD workflows (`.github`) present in portfolio repositories.")
    else:
        improvements.append("Configure GitHub Actions CI workflows to run automated lint and tests on push.")

    if len(languages_summary) >= 2:
        strengths.append(f"Multi-stack versatility across {', '.join(list(languages_summary.keys())[:4])}.")

    record = GitHubEvaluation(
        user_id=user_id,
        github_username=username,
        repos_analyzed=len(repo_details),
        portfolio_score=avg_score,
        languages_summary=languages_summary,
        repo_details=repo_details,
        strengths=strengths,
        improvements=improvements,
    )
    db.add(record)
    db.add(
        ProgressRecord(
            user_id=user_id,
            activity_type="github_evaluation",
            reference_id=record.id,
            hours_spent=0.25,
            notes=f"Evaluated GitHub portfolio @{username} ({avg_score}% across {len(repo_details)} repos)",
        )
    )
    db.commit()
    db.refresh(record)
    return record
