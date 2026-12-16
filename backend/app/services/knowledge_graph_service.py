"""Knowledge Graph Service: NetworkX graph linking Careers, Skills, Resources, and Projects."""

import networkx as nx
from app.ml.skill_gap import compute_skill_gap_analysis
from app.models.advanced import GitHubEvaluation
from app.models.career import CareerProfile, CareerSkill, Skill, StudentSkill
from app.models.user import StudentProfile
from sqlalchemy.orm import Session, joinedload


def build_student_knowledge_graph(db: Session, user_id: str) -> dict:
    """Build a directed knowledge graph and compute graph-based prerequisite paths & recommendations."""
    G = nx.DiGraph()
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    careers = (
        db.query(CareerProfile)
        .options(joinedload(CareerProfile.career_skills).joinedload(CareerSkill.skill))
        .all()
    )
    skills = db.query(Skill).options(joinedload(Skill.resources)).all()
    skills_by_id = {s.id: s for s in skills}
    st_map = {
        r.skill_id: r for r in db.query(StudentSkill).filter(StudentSkill.user_id == user_id).all()
    }
    latest_gh = (
        db.query(GitHubEvaluation)
        .filter(GitHubEvaluation.user_id == user_id)
        .order_by(GitHubEvaluation.created_at.desc())
        .first()
    )

    target_career = next(
        (c for c in careers if profile and c.id == profile.target_career_id),
        careers[0] if careers else None,
    )

    nodes: list[dict] = []
    edges: list[dict] = []

    def add_node(node_id: str, label: str, node_type: str, metadata: dict | None = None):
        if node_id not in G:
            G.add_node(node_id, label=label, type=node_type, meta=(metadata or {}))
            nodes.append({"id": node_id, "label": label, "type": node_type, "metadata": metadata or {}})

    # Add Career nodes (focus on target career + top alternative)
    focus_careers = [target_career] if target_career else []
    for c in careers:
        if c not in focus_careers and len(focus_careers) < 2:
            focus_careers.append(c)

    relevant_skill_ids: set[str] = set()
    for career in focus_careers:
        if not career:
            continue
        c_node = f"career:{career.slug}"
        add_node(c_node, career.name, "career", {"is_target": target_career and career.id == target_career.id})
        for cs in career.career_skills:
            relevant_skill_ids.add(cs.skill_id)
            sk = cs.skill
            for pid in sk.prerequisite_skill_ids:
                relevant_skill_ids.add(pid)

    # Add Skill nodes & prerequisite edges
    for sk_id in relevant_skill_ids:
        sk = skills_by_id.get(sk_id)
        if not sk:
            continue
        st = st_map.get(sk.id)
        prof = float(st.proficiency_score) if st else 0.0
        status_label = "mastered" if prof >= 75 else "developing" if prof >= 40 else "gap"
        s_node = f"skill:{sk.slug}"
        add_node(s_node, sk.name, "skill", {"category": sk.category, "proficiency": prof, "status": status_label})

        for pid in sk.prerequisite_skill_ids:
            prereq = skills_by_id.get(pid)
            if prereq:
                p_node = f"skill:{prereq.slug}"
                add_node(
                    p_node,
                    prereq.name,
                    "skill",
                    {
                        "category": prereq.category,
                        "proficiency": float(st_map[prereq.id].proficiency_score) if prereq.id in st_map else 0.0,
                    },
                )
                G.add_edge(p_node, s_node, relation="prerequisite_of")
                edges.append({"source": p_node, "target": s_node, "relation": "prerequisite_of"})

        # Connect top resource per skill
        if sk.resources:
            res = sk.resources[0]
            r_node = f"resource:{res.id[:8]}"
            add_node(r_node, res.title, "resource", {"url": res.url, "type": res.resource_type})
            G.add_edge(r_node, s_node, relation="teaches")
            edges.append({"source": r_node, "target": s_node, "relation": "teaches"})

    # Connect Career -> Required Skills
    for career in focus_careers:
        if not career:
            continue
        c_node = f"career:{career.slug}"
        for cs in career.career_skills:
            s_node = f"skill:{cs.skill.slug}"
            G.add_edge(s_node, c_node, relation="required_for", weight=cs.importance_weight)
            edges.append({"source": s_node, "target": c_node, "relation": "required_for"})

    # Connect GitHub project repositories to matching skill nodes
    if latest_gh:
        for repo in latest_gh.repo_details[:5]:
            p_node = f"project:{repo['name']}"
            add_node(p_node, repo["name"], "project", {"language": repo.get("language"), "score": repo.get("repo_score")})
            lang_lower = (repo.get("language") or "").lower()
            desc_lower = (repo.get("description") or "").lower()
            for sk_id in relevant_skill_ids:
                sk = skills_by_id.get(sk_id)
                if not sk:
                    continue
                if lang_lower and (lang_lower in sk.slug or lang_lower in sk.name.lower()):
                    s_node = f"skill:{sk.slug}"
                    G.add_edge(p_node, s_node, relation="demonstrates")
                    edges.append({"source": p_node, "target": s_node, "relation": "demonstrates"})
                elif any(t in desc_lower for t in sk.slug.split("-") if len(t) >= 3):
                    s_node = f"skill:{sk.slug}"
                    G.add_edge(p_node, s_node, relation="demonstrates")
                    edges.append({"source": p_node, "target": s_node, "relation": "demonstrates"})

    # Graph-based analysis: in-degree centrality of skills + foundational unlock paths
    gap_analysis = compute_skill_gap_analysis(db, user_id)
    gap_by_slug = {g["skill_slug"]: g for g in gap_analysis["gaps"]}
    graph_recommendations: list[dict] = []

    if target_career:
        c_node = f"career:{target_career.slug}"
        for sk_id in relevant_skill_ids:
            sk = skills_by_id.get(sk_id)
            if not sk:
                continue
            s_node = f"skill:{sk.slug}"
            gap_info = gap_by_slug.get(sk.slug)
            gap_val = gap_info["skill_gap"] if gap_info else 0.0
            if gap_val <= 5.0:
                continue

            # How many downstream skills does mastering this skill unlock?
            unlocks = [
                G.nodes[nbr].get("label", nbr)
                for nbr in G.successors(s_node)
                if G.nodes[nbr].get("type") == "skill"
            ]
            try:
                path_len = nx.shortest_path_length(G, s_node, c_node)
            except nx.NetworkXNoPath:
                path_len = 3

            graph_score = round(gap_val * (1.0 + 0.25 * len(unlocks)) / max(1, path_len), 2)
            graph_recommendations.append(
                {
                    "skill_slug": sk.slug,
                    "skill_name": sk.name,
                    "graph_priority_score": graph_score,
                    "unlocks_skills": unlocks,
                    "hops_to_target_career": path_len,
                    "reason": (
                        f"Graph proximity {path_len} hop(s) to {target_career.name}"
                        + (f"; unlocks {', '.join(unlocks)}." if unlocks else "; directly required core node.")
                    ),
                }
            )

    graph_recommendations.sort(key=lambda r: r["graph_priority_score"], reverse=True)

    return {
        "target_career": {"id": target_career.id, "name": target_career.name} if target_career else None,
        "summary": {
            "total_nodes": len(nodes),
            "total_edges": len(edges),
            "skills_count": sum(1 for n in nodes if n["type"] == "skill"),
            "projects_count": sum(1 for n in nodes if n["type"] == "project"),
            "resources_count": sum(1 for n in nodes if n["type"] == "resource"),
        },
        "nodes": nodes,
        "edges": edges,
        "graph_recommendations": graph_recommendations[:6],
    }
