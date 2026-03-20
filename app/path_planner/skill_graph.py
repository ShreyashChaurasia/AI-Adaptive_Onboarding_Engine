"""
Skill Graph — DAG with prerequisite edges per domain.

Builds a directed acyclic graph (networkx DiGraph) where an edge A → B means
"A must be learned before B". Separate edge sets are maintained for each
domain: technical, operational, desk_admin.
"""

from typing import Dict, List, Optional
import networkx as nx


# ---------------------------------------------------------------------------
# Prerequisite edge definitions per domain
# ---------------------------------------------------------------------------

_TECHNICAL_EDGES: List[tuple] = [
    # Programming foundations
    ("Python basics", "NumPy"),
    ("Python basics", "Pandas"),
    ("Python basics", "REST APIs"),
    ("Python basics", "Unit Testing"),
    ("Python basics", "Vector Databases"),

    # Data pipeline
    ("NumPy", "Pandas"),
    ("NumPy", "Statistics"),
    ("Pandas", "Data Cleaning"),
    ("Pandas", "Data Visualization"),
    ("Data Cleaning", "Machine Learning"),
    ("Statistics", "Machine Learning"),
    ("SQL", "Data Engineering"),
    ("Python basics", "Data Engineering"),
    ("Data Cleaning", "Data Engineering"),

    # ML & AI
    ("Machine Learning", "Scikit-learn"),
    ("Machine Learning", "Deep Learning"),
    ("Machine Learning", "MLflow"),
    ("Deep Learning", "PyTorch"),
    ("Deep Learning", "TensorFlow"),
    ("Deep Learning", "Natural Language Processing"),
    ("Deep Learning", "Computer Vision"),
    ("Natural Language Processing", "LLM"),
    ("LLM", "Prompt Engineering"),
    ("LLM", "RAG"),
    ("Vector Databases", "RAG"),
    ("NumPy", "PyTorch"),
    ("NumPy", "TensorFlow"),

    # Web / backend
    ("HTML", "CSS"),
    ("CSS", "JavaScript"),
    ("HTML", "JavaScript"),
    ("JavaScript", "TypeScript"),
    ("JavaScript", "React"),
    ("JavaScript", "Node.js"),
    ("REST APIs", "FastAPI"),

    # DevOps / Infra
    ("Linux", "Docker"),
    ("Linux", "AWS"),
    ("Linux", "Cybersecurity"),
    ("Docker", "Kubernetes"),
    ("Git", "CI/CD"),
    ("Docker", "CI/CD"),
    ("REST APIs", "System Design"),
    ("Docker", "System Design"),
    ("REST APIs", "Microservices"),
    ("Docker", "Microservices"),

    # MLOps
    ("Machine Learning", "MLOps"),
    ("Docker", "MLOps"),
    ("CI/CD", "MLOps"),
]

_OPERATIONAL_EDGES: List[tuple] = [
    ("Safety Compliance", "Quality Control"),
    ("Quality Control", "Lean Manufacturing"),
    ("Quality Control", "Six Sigma"),
    ("Lean Manufacturing", "Six Sigma"),
    ("Safety Compliance", "Supply Chain Management"),
    ("Supply Chain Management", "Inventory Management"),
    ("Safety Compliance", "Preventive Maintenance"),
]

_DESK_ADMIN_EDGES: List[tuple] = [
    ("Excel", "Project Management"),
    ("Excel", "Business Analysis"),
    ("Excel", "Financial Analysis"),
    ("Accounting", "Financial Analysis"),
]

_DOMAIN_EDGES: Dict[str, List[tuple]] = {
    "technical": _TECHNICAL_EDGES,
    "operational": _OPERATIONAL_EDGES,
    "desk_admin": _DESK_ADMIN_EDGES,
}


# ---------------------------------------------------------------------------
# Graph construction
# ---------------------------------------------------------------------------

def build_skill_graph(domain: str = "technical") -> nx.DiGraph:
    """
    Build a skill prerequisite DAG for the given domain.

    Args:
        domain: One of 'technical', 'operational', 'desk_admin'.

    Returns:
        A networkx DiGraph where edge (A, B) means A is a prerequisite for B.

    Raises:
        ValueError: If the domain is not recognised.
    """
    if domain not in _DOMAIN_EDGES:
        raise ValueError(
            f"Unknown domain '{domain}'. Choose from: {list(_DOMAIN_EDGES.keys())}"
        )

    G = nx.DiGraph()
    G.add_edges_from(_DOMAIN_EDGES[domain])

    # Sanity check — graph must be a DAG
    if not nx.is_directed_acyclic_graph(G):
        raise RuntimeError(f"Skill graph for domain '{domain}' contains a cycle!")

    return G


def get_prereq_depth(graph: nx.DiGraph, skill: str) -> int:
    """
    Return the prerequisite depth (number of ancestors) for a skill node.

    A skill with no prerequisites has depth 0. A skill whose only prerequisite
    has no prerequisites itself has depth 1, etc.

    Args:
        graph: Skill prerequisite DAG.
        skill: Skill name to query.

    Returns:
        Number of ancestor nodes (transitive prerequisites).
    """
    if skill not in graph:
        return 0
    return len(nx.ancestors(graph, skill))


def get_all_prereq_depths(graph: nx.DiGraph) -> Dict[str, int]:
    """
    Compute prerequisite depth for every node in the graph.

    Returns:
        Dict mapping skill name → depth (number of ancestors).
    """
    return {node: len(nx.ancestors(graph, node)) for node in graph.nodes}


def get_available_domains() -> List[str]:
    """Return the list of supported domain names."""
    return list(_DOMAIN_EDGES.keys())
