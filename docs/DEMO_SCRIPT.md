# PathPilot AI — Live Demo Script

Use this 5-minute walkthrough during academic evaluations, technical interviews, or portfolio presentations.

## 1. Registration & Onboarding (45 seconds)
1. Open the Landing Page (`/`), toggle between Dark and Light modes, and click **Get Started**.
2. Register a new student account (e.g., `B.Tech Computer Science`, Semester `6`).
3. Complete the **Onboarding** wizard: select **AI Engineer**, set `12 hrs/week`, choose `Hands-On Projects`, and rate initial skills -> click **Launch Dashboard & Roadmap**.

## 2. Document Intelligence & Grounded RAG (60 seconds)
1. Navigate to **Documents** (`/documents`) and upload a lecture PDF (e.g., Operating Systems or Machine Learning notes).
2. Point out page count and chunk count extracted via PyMuPDF and indexed into ChromaDB with student-only ownership metadata.
3. Open **AI Assistant** (`/assistant`), ask a specific question from the PDF, and inspect the **Sources Cited** card showing exact filename, page number, and cosine similarity score.
4. Ask an out-of-scope question (e.g., cooking recipe) to demonstrate hallucination refusal (`grounded=false`).

## 3. Multi-Agent LangGraph Hub (45 seconds)
1. In **AI Assistant**, switch Workflow Mode to **LangGraph Coordinator (Auto-Route)**.
2. Ask: *"Analyze my skill gaps for my target career"* -> show the Coordinator routing to `Skill Analysis Agent` and the execution trace badges.
3. Ask: *"Quiz me on Python"* -> show the `Quiz Agent` generating a validated assessment.

## 4. Adaptive Quiz -> Real-Time ML Skill Gap Update (60 seconds)
1. Open **Quizzes** (`/quizzes`), generate or take a quiz, and submit answers.
2. Review per-question explanations and topic accuracy breakdown.
3. Open **Skill Gap ML** (`/skill-gap`) to show updated proficiency bars, `Skill Gap = max(0, Target - Current)`, cosine-similarity career rankings across all 7 roles, and prerequisite-ordered explainable recommendations.

## 5. Roadmap, Analytics & PDF Export (60 seconds)
1. Open **Roadmap** (`/roadmap`), mark a Week-1 topic as **Completed**, and watch the progress bar recalculate dynamically.
2. Open **Analytics** (`/analytics`) to inspect real-data quiz trend, weekly study hours, and completion pie charts.
3. Click **Progress PDF** or **Roadmap PDF** to download a live ReportLab-generated PDF report.
