"""Idempotent database seeder for CareerProfiles, Skills, CareerSkills, and LearningResources."""

from app.models.advanced import JobOpportunity
from app.models.career import CareerProfile, CareerSkill, LearningResource, Skill
from sqlalchemy.orm import Session

SKILLS_DATA = [
    {
        "slug": "python",
        "name": "Python Programming",
        "category": "Programming",
        "description": "Core Python syntax, OOP, iterators, type hints, virtual environments, and standard library.",
        "prerequisites": [],
        "hours": 16,
    },
    {
        "slug": "javascript-typescript",
        "name": "JavaScript & TypeScript",
        "category": "Programming",
        "description": "Modern ES6+, async/await, TypeScript type system, closures, and browser/runtime fundamentals.",
        "prerequisites": [],
        "hours": 18,
    },
    {
        "slug": "dsa",
        "name": "Data Structures & Algorithms",
        "category": "Core CS",
        "description": "Arrays, trees, graphs, dynamic programming, greedy algorithms, and Big-O complexity analysis.",
        "prerequisites": ["python"],
        "hours": 32,
    },
    {
        "slug": "os-concurrency",
        "name": "Operating Systems & Concurrency",
        "category": "Core CS",
        "description": "Processes, threads, scheduling, deadlocks, virtual memory, and synchronization primitives.",
        "prerequisites": ["dsa"],
        "hours": 18,
    },
    {
        "slug": "computer-networks",
        "name": "Computer Networks & HTTP",
        "category": "Core CS",
        "description": "TCP/IP, DNS, HTTP/2, TLS/SSL, REST semantics, WebSockets, and network troubleshooting.",
        "prerequisites": [],
        "hours": 14,
    },
    {
        "slug": "sql-databases",
        "name": "SQL & Relational Databases",
        "category": "Data & Storage",
        "description": "Schema normalization, joins, indexing, query plans, ACID transactions, and PostgreSQL.",
        "prerequisites": [],
        "hours": 16,
    },
    {
        "slug": "git-devops",
        "name": "Git, Linux & Docker",
        "category": "DevOps & Cloud",
        "description": "Version control workflows, Linux CLI, containerization with Docker, and CI/CD pipelines.",
        "prerequisites": [],
        "hours": 14,
    },
    {
        "slug": "system-design",
        "name": "System Design & Architecture",
        "category": "Architecture",
        "description": "Caching, load balancing, sharding, message queues, rate limiting, and scalable microservices.",
        "prerequisites": ["sql-databases", "computer-networks", "os-concurrency"],
        "hours": 24,
    },
    {
        "slug": "backend-apis",
        "name": "Backend APIs (FastAPI / REST)",
        "category": "Backend",
        "description": "RESTful API design, Pydantic validation, ORM integration, authentication, and async services.",
        "prerequisites": ["python", "sql-databases", "computer-networks"],
        "hours": 20,
    },
    {
        "slug": "testing-qa",
        "name": "Automated Testing & QA",
        "category": "Software Engineering",
        "description": "Unit testing, integration testing, mocking, Pytest, contract testing, and code coverage.",
        "prerequisites": ["python"],
        "hours": 12,
    },
    {
        "slug": "react-frontend",
        "name": "React & Modern Frontend",
        "category": "Frontend",
        "description": "React hooks, component architecture, state management, routing, and frontend testing.",
        "prerequisites": ["javascript-typescript"],
        "hours": 22,
    },
    {
        "slug": "css-ui-accessibility",
        "name": "Tailwind CSS & Web Accessibility",
        "category": "Frontend",
        "description": "Responsive design systems, CSS Grid/Flexbox, WCAG contrast, keyboard navigation, and ARIA.",
        "prerequisites": ["javascript-typescript"],
        "hours": 12,
    },
    {
        "slug": "math-stats",
        "name": "Probability, Statistics & Linear Algebra",
        "category": "Data & Math",
        "description": "Distributions, hypothesis testing, Bayes theorem, matrix decompositions, and optimization.",
        "prerequisites": [],
        "hours": 22,
    },
    {
        "slug": "data-analysis",
        "name": "Data Wrangling & Visualization",
        "category": "Data Science",
        "description": "Pandas, NumPy, exploratory data analysis, feature engineering, and storytelling with charts.",
        "prerequisites": ["python", "math-stats"],
        "hours": 18,
    },
    {
        "slug": "machine-learning",
        "name": "Classical Machine Learning",
        "category": "AI / ML",
        "description": "Supervised/unsupervised learning, Scikit-learn pipelines, cross-validation, and regularization.",
        "prerequisites": ["python", "math-stats", "data-analysis"],
        "hours": 26,
    },
    {
        "slug": "deep-learning",
        "name": "Deep Learning & Neural Networks",
        "category": "AI / ML",
        "description": "Backpropagation, CNNs, Transformers, attention mechanisms, PyTorch training, and fine-tuning.",
        "prerequisites": ["machine-learning"],
        "hours": 28,
    },
    {
        "slug": "nlp-rag",
        "name": "LLMs, Embeddings & RAG Systems",
        "category": "Generative AI",
        "description": "Prompt engineering, vector databases, semantic chunking, retrieval evaluation, and grounding.",
        "prerequisites": ["python", "machine-learning"],
        "hours": 20,
    },
    {
        "slug": "ai-agents",
        "name": "AI Agents & LangGraph Orchestration",
        "category": "Generative AI",
        "description": "Stateful agent graphs, tool calling, bounded retries, memory management, and guardrails.",
        "prerequisites": ["nlp-rag", "backend-apis"],
        "hours": 18,
    },
    {
        "slug": "mlops",
        "name": "MLOps & Model Evaluation",
        "category": "AI / ML",
        "description": "Experiment tracking, offline/online metrics, latency optimization, and model deployment.",
        "prerequisites": ["machine-learning", "git-devops"],
        "hours": 16,
    },
    {
        "slug": "security-fundamentals",
        "name": "Application & Network Security",
        "category": "Cybersecurity",
        "description": "OWASP Top 10, authentication security, cryptography basics, TLS, and secure coding.",
        "prerequisites": ["computer-networks", "os-concurrency"],
        "hours": 22,
    },
    {
        "slug": "threat-detection",
        "name": "Threat Analysis & Incident Response",
        "category": "Cybersecurity",
        "description": "SIEM log analysis, vulnerability scanning, threat modeling, and incident triage playbooks.",
        "prerequisites": ["security-fundamentals", "git-devops"],
        "hours": 20,
    },
]

CAREERS_DATA = [
    {
        "slug": "software-engineer",
        "name": "Software Engineer",
        "description": "Designs, builds, tests, and maintains reliable full-stack and backend software systems at scale.",
        "avg_salary_band": "$95k – $165k (Entry–Mid)",
        "key_focus_areas": ["Algorithms & Problem Solving", "System Design", "Clean Architecture", "Testing & CI/CD"],
        "skills": [
            ("dsa", 85, 1.35, True),
            ("python", 80, 1.15, True),
            ("javascript-typescript", 75, 1.0, True),
            ("sql-databases", 75, 1.1, True),
            ("system-design", 75, 1.2, True),
            ("backend-apis", 75, 1.1, True),
            ("git-devops", 75, 1.0, True),
            ("testing-qa", 75, 1.0, True),
            ("os-concurrency", 70, 0.9, False),
            ("computer-networks", 70, 0.9, False),
        ],
    },
    {
        "slug": "data-scientist",
        "name": "Data Scientist",
        "description": "Extracts actionable insights from complex datasets using statistical modeling, ML, and experimentation.",
        "avg_salary_band": "$100k – $160k (Entry–Mid)",
        "key_focus_areas": ["Statistical Inference", "EDA & Feature Engineering", "Predictive Modeling", "SQL Analytics"],
        "skills": [
            ("math-stats", 85, 1.35, True),
            ("data-analysis", 88, 1.35, True),
            ("python", 82, 1.2, True),
            ("sql-databases", 80, 1.2, True),
            ("machine-learning", 82, 1.3, True),
            ("deep-learning", 65, 0.85, False),
            ("mlops", 65, 0.85, False),
            ("git-devops", 65, 0.8, False),
        ],
    },
    {
        "slug": "machine-learning-engineer",
        "name": "Machine Learning Engineer",
        "description": "Builds production ML pipelines, trains scalable models, and deploys reliable inference services.",
        "avg_salary_band": "$115k – $185k (Entry–Mid)",
        "key_focus_areas": ["Model Training & Tuning", "ML Pipelines & MLOps", "Production APIs", "Math Foundations"],
        "skills": [
            ("python", 88, 1.3, True),
            ("machine-learning", 88, 1.4, True),
            ("deep-learning", 80, 1.25, True),
            ("math-stats", 80, 1.15, True),
            ("data-analysis", 80, 1.1, True),
            ("mlops", 80, 1.25, True),
            ("dsa", 75, 1.05, True),
            ("backend-apis", 72, 1.0, False),
            ("git-devops", 75, 1.05, True),
            ("sql-databases", 70, 0.9, False),
        ],
    },
    {
        "slug": "ai-engineer",
        "name": "AI Engineer",
        "description": "Architects LLM applications, RAG knowledge systems, evaluation harnesses, and autonomous multi-agent workflows.",
        "avg_salary_band": "$120k – $190k (Entry–Mid)",
        "key_focus_areas": ["RAG & Vector Search", "Multi-Agent Systems", "LLM Evaluation", "API Engineering"],
        "skills": [
            ("python", 88, 1.3, True),
            ("nlp-rag", 88, 1.45, True),
            ("ai-agents", 85, 1.4, True),
            ("backend-apis", 80, 1.2, True),
            ("machine-learning", 75, 1.1, True),
            ("deep-learning", 72, 1.0, False),
            ("mlops", 75, 1.1, True),
            ("testing-qa", 72, 0.95, False),
            ("git-devops", 72, 0.95, False),
            ("security-fundamentals", 68, 0.85, False),
        ],
    },
    {
        "slug": "backend-developer",
        "name": "Backend Developer",
        "description": "Specializes in server-side APIs, distributed storage, security, and high-throughput service reliability.",
        "avg_salary_band": "$95k – $155k (Entry–Mid)",
        "key_focus_areas": ["API Design", "Relational & Vector DBs", "Concurrency & Caching", "Containerized Deployment"],
        "skills": [
            ("backend-apis", 88, 1.4, True),
            ("sql-databases", 85, 1.35, True),
            ("python", 82, 1.2, True),
            ("system-design", 82, 1.3, True),
            ("computer-networks", 78, 1.15, True),
            ("os-concurrency", 75, 1.05, True),
            ("git-devops", 78, 1.1, True),
            ("testing-qa", 78, 1.1, True),
            ("dsa", 75, 1.0, True),
            ("security-fundamentals", 72, 1.0, False),
        ],
    },
    {
        "slug": "frontend-developer",
        "name": "Frontend Developer",
        "description": "Crafts fast, accessible, interactive web interfaces using React, TypeScript, and modern design systems.",
        "avg_salary_band": "$90k – $150k (Entry–Mid)",
        "key_focus_areas": ["React & State Architecture", "TypeScript", "Responsive UI & A11y", "Web Performance"],
        "skills": [
            ("javascript-typescript", 88, 1.4, True),
            ("react-frontend", 88, 1.45, True),
            ("css-ui-accessibility", 84, 1.3, True),
            ("testing-qa", 75, 1.1, True),
            ("computer-networks", 70, 0.95, True),
            ("git-devops", 72, 1.0, True),
            ("dsa", 70, 0.9, False),
            ("backend-apis", 62, 0.8, False),
        ],
    },
    {
        "slug": "cybersecurity-analyst",
        "name": "Cybersecurity Analyst",
        "description": "Protects applications, networks, and cloud infrastructure through threat analysis, hardening, and incident response.",
        "avg_salary_band": "$95k – $155k (Entry–Mid)",
        "key_focus_areas": ["OWASP & AppSec", "Network Defense", "Threat Hunting", "Incident Response"],
        "skills": [
            ("security-fundamentals", 90, 1.45, True),
            ("threat-detection", 86, 1.4, True),
            ("computer-networks", 85, 1.35, True),
            ("os-concurrency", 78, 1.15, True),
            ("git-devops", 76, 1.1, True),
            ("python", 74, 1.05, True),
            ("sql-databases", 70, 0.95, False),
            ("backend-apis", 68, 0.9, False),
        ],
    },
]

RESOURCES_BY_SKILL = {
    "python": [
        ("Official Python 3.12 Tutorial", "docs", "https://docs.python.org/3/tutorial/", "beginner", 6.0, "Python.org"),
        ("Real Python Type Hinting & OOP Guide", "article", "https://realpython.com/python-type-checking/", "intermediate", 3.5, "Real Python"),
    ],
    "javascript-typescript": [
        ("TypeScript Handbook", "docs", "https://www.typescriptlang.org/docs/handbook/intro.html", "intermediate", 6.0, "Microsoft"),
        ("MDN JavaScript Guide", "docs", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", "beginner", 8.0, "MDN"),
    ],
    "dsa": [
        ("NeetCode 150 Roadmap", "practice", "https://neetcode.io/roadmap", "intermediate", 20.0, "NeetCode"),
        ("Visualgo Algorithm Visualizations", "course", "https://visualgo.net/en", "beginner", 8.0, "NUS"),
    ],
    "os-concurrency": [
        ("OSTEP: Operating Systems Three Easy Pieces", "docs", "https://pages.cs.wisc.edu/~remzi/OSTEP/", "intermediate", 12.0, "UW-Madison"),
    ],
    "computer-networks": [
        ("High Performance Browser Networking", "docs", "https://hpbn.co/", "intermediate", 8.0, "O'Reilly Open"),
    ],
    "sql-databases": [
        ("PostgreSQL Official Tutorial", "docs", "https://www.postgresql.org/docs/current/tutorial.html", "beginner", 5.0, "PostgreSQL"),
        ("Use The Index, Luke", "article", "https://use-the-index-luke.com/", "intermediate", 6.0, "Markus Winand"),
    ],
    "git-devops": [
        ("Pro Git Book", "docs", "https://git-scm.com/book/en/v2", "beginner", 5.0, "Git SCM"),
        ("Docker Getting Started Guide", "docs", "https://docs.docker.com/get-started/", "beginner", 4.0, "Docker"),
    ],
    "system-design": [
        ("System Design Primer", "docs", "https://github.com/donnemartin/system-design-primer", "intermediate", 14.0, "Open Source"),
    ],
    "backend-apis": [
        ("FastAPI Official User Guide", "docs", "https://fastapi.tiangolo.com/tutorial/", "intermediate", 8.0, "Tiangolo"),
    ],
    "testing-qa": [
        ("Pytest Documentation & Fixtures Guide", "docs", "https://docs.pytest.org/en/stable/getting-started.html", "intermediate", 4.5, "Pytest"),
    ],
    "react-frontend": [
        ("React Official Learn Docs", "docs", "https://react.dev/learn", "beginner", 10.0, "Meta React"),
    ],
    "css-ui-accessibility": [
        ("web.dev Learn Accessibility", "course", "https://web.dev/learn/accessibility", "beginner", 5.0, "Google web.dev"),
    ],
    "math-stats": [
        ("3Blue1Brown Essence of Linear Algebra", "video", "https://www.3blue1brown.com/topics/linear-algebra", "beginner", 6.0, "3Blue1Brown"),
    ],
    "data-analysis": [
        ("Pandas User Guide", "docs", "https://pandas.pydata.org/docs/user_guide/index.html", "beginner", 7.0, "Pandas"),
    ],
    "machine-learning": [
        ("Scikit-learn User Guide", "docs", "https://scikit-learn.org/stable/user_guide.html", "intermediate", 12.0, "Scikit-learn"),
    ],
    "deep-learning": [
        ("PyTorch Learn the Basics", "docs", "https://pytorch.org/tutorials/beginner/basics/intro.html", "intermediate", 10.0, "PyTorch"),
    ],
    "nlp-rag": [
        ("LangChain RAG Tutorials", "docs", "https://python.langchain.com/docs/tutorials/rag/", "intermediate", 6.0, "LangChain"),
    ],
    "ai-agents": [
        ("LangGraph Agent Workflows Guide", "docs", "https://langchain-ai.github.io/langgraph/", "advanced", 8.0, "LangGraph"),
    ],
    "mlops": [
        ("Made With ML: MLOps Course", "course", "https://madewithml.com/", "intermediate", 10.0, "Made With ML"),
    ],
    "security-fundamentals": [
        ("OWASP Top 10 Web Application Security Risks", "docs", "https://owasp.org/www-project-top-ten/", "intermediate", 6.0, "OWASP"),
    ],
    "threat-detection": [
        ("MITRE ATT&CK Getting Started", "docs", "https://attack.mitre.org/resources/", "intermediate", 7.0, "MITRE"),
    ],
}


def seed_database(db: Session) -> dict[str, int]:
    """Insert canonical skills, career profiles, career-skill weights, and resources idempotently."""
    existing_skills = {s.slug: s for s in db.query(Skill).all()}
    skills_created = 0

    for item in SKILLS_DATA:
        if item["slug"] not in existing_skills:
            skill = Skill(
                slug=item["slug"],
                name=item["name"],
                category=item["category"],
                description=item["description"],
                prerequisite_skill_ids=[],
                default_study_hours=item["hours"],
            )
            db.add(skill)
            db.flush()
            existing_skills[item["slug"]] = skill
            skills_created += 1

    # Populate prerequisite IDs after all skill rows exist
    for item in SKILLS_DATA:
        skill = existing_skills[item["slug"]]
        prereq_ids = [existing_skills[p].id for p in item["prerequisites"] if p in existing_skills]
        if skill.prerequisite_skill_ids != prereq_ids:
            skill.prerequisite_skill_ids = prereq_ids

    resources_created = 0
    for slug, entries in RESOURCES_BY_SKILL.items():
        skill = existing_skills.get(slug)
        if not skill:
            continue
        existing_urls = {
            r.url for r in db.query(LearningResource).filter(LearningResource.skill_id == skill.id).all()
        }
        for title, rtype, url, diff, hours, provider in entries:
            if url not in existing_urls:
                db.add(
                    LearningResource(
                        skill_id=skill.id,
                        title=title,
                        resource_type=rtype,
                        url=url,
                        difficulty=diff,
                        estimated_hours=hours,
                        provider=provider,
                    )
                )
                resources_created += 1

    existing_careers = {c.slug: c for c in db.query(CareerProfile).all()}
    careers_created = 0
    for cdata in CAREERS_DATA:
        career = existing_careers.get(cdata["slug"])
        if not career:
            career = CareerProfile(
                slug=cdata["slug"],
                name=cdata["name"],
                description=cdata["description"],
                avg_salary_band=cdata["avg_salary_band"],
                key_focus_areas=cdata["key_focus_areas"],
            )
            db.add(career)
            db.flush()
            existing_careers[cdata["slug"]] = career
            careers_created += 1

        existing_links = {
            cs.skill_id
            for cs in db.query(CareerSkill).filter(CareerSkill.career_id == career.id).all()
        }
        for skill_slug, target_prof, weight, is_core in cdata["skills"]:
            skill = existing_skills.get(skill_slug)
            if skill and skill.id not in existing_links:
                db.add(
                    CareerSkill(
                        career_id=career.id,
                        skill_id=skill.id,
                        target_proficiency=float(target_prof),
                        importance_weight=float(weight),
                        is_core=is_core,
                    )
                )

    # Seed clearly labeled Reference Role Benchmark Templates derived from CareerProfiles
    existing_templates = {
        j.title
        for j in db.query(JobOpportunity).filter(JobOpportunity.is_reference_template.is_(True)).all()
    }
    templates_created = 0
    for cdata in CAREERS_DATA[:5]:
        tmpl_title = f"{cdata['name']} — Reference Role Benchmark"
        if tmpl_title not in existing_templates:
            req_slugs = [s[0] for s in cdata["skills"][:6]]
            db.add(
                JobOpportunity(
                    user_id=None,
                    title=tmpl_title,
                    company="PathPilot Reference Benchmark",
                    location="Benchmark Template (Add your own target jobs)",
                    job_type="internship" if "Developer" in cdata["name"] or "Engineer" in cdata["name"] else "full_time",
                    description=f"Reference benchmark derived from {cdata['name']} skill requirements: {cdata['description']}",
                    required_skill_slugs=req_slugs,
                    is_reference_template=True,
                )
            )
            templates_created += 1

    db.commit()
    return {
        "skills_created": skills_created,
        "careers_created": careers_created,
        "resources_created": resources_created,
        "job_templates_created": templates_created,
    }
