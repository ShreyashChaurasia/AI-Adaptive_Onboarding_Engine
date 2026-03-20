"""
Skill Graph — DAG construction with prerequisite edges per domain.

Uses networkx DiGraph to model skill dependencies.
Separate graphs for: technical, operational, desk_admin domains.
"""

import networkx as nx
from typing import Dict, List, Optional


# ---------------------------------------------------------------------------
# Prerequisite definitions per domain
# ---------------------------------------------------------------------------

TECHNICAL_PREREQUISITES = [
    # Programming foundations
    ("Python", "Pandas"),
    ("Python", "NumPy"),
    ("Python", "FastAPI"),
    ("Python", "Flask"),
    ("Python", "Django"),
    ("Python", "Scikit-learn"),

    # Data pipeline
    ("Pandas", "Data Cleaning"),
    ("NumPy", "Data Cleaning"),
    ("Data Cleaning", "Data Engineering"),
    ("Data Engineering", "ETL Pipelines"),
    ("Data Engineering", "Apache Spark"),
    ("SQL", "PostgreSQL"),
    ("SQL", "MySQL"),
    ("SQL", "Data Engineering"),

    # ML / AI path
    ("Statistics", "Machine Learning"),
    ("Python", "Machine Learning"),
    ("NumPy", "Machine Learning"),
    ("Machine Learning", "Deep Learning"),
    ("Machine Learning", "Scikit-learn"),
    ("Deep Learning", "PyTorch"),
    ("Deep Learning", "TensorFlow"),
    ("Deep Learning", "Natural Language Processing"),
    ("Deep Learning", "Computer Vision"),
    ("Natural Language Processing", "LLM"),
    ("Natural Language Processing", "BERT"),
    ("Natural Language Processing", "Transformers"),
    ("LLM", "Prompt Engineering"),
    ("LLM", "RAG"),
    ("RAG", "Vector Databases"),

    # MLOps
    ("Machine Learning", "MLOps"),
    ("Docker", "MLOps"),
    ("MLOps", "MLflow"),

    # DevOps / Cloud
    ("Linux", "Docker"),
    ("Docker", "Kubernetes"),
    ("Docker", "CI/CD"),
    ("REST APIs", "FastAPI"),
    ("REST APIs", "Flask"),
    ("Git", "CI/CD"),

    # Cloud
    ("Docker", "AWS"),
    ("Docker", "Google Cloud Platform"),
    ("Docker", "Azure"),
    ("Kubernetes", "Terraform"),

    # Architecture
    ("REST APIs", "Microservices"),
    ("Docker", "Microservices"),
    ("Microservices", "System Design"),

    # Frontend
    ("JavaScript", "TypeScript"),
    ("JavaScript", "React"),
    ("JavaScript", "Angular"),
    ("JavaScript", "Vue.js"),
    ("HTML", "CSS"),
    ("CSS", "Tailwind CSS"),

    # Testing
    ("Python", "Unit Testing"),
    ("Unit Testing", "Integration Testing"),
    ("Unit Testing", "Test-Driven Development"),

    # Data Viz
    ("Pandas", "Data Visualization"),
    ("Data Visualization", "Tableau"),
    ("Data Visualization", "Power BI"),

    # Security
    ("Linux", "Cybersecurity"),
    ("Cybersecurity", "Network Security"),
    ("Cybersecurity", "Penetration Testing"),
    ("Cybersecurity", "Identity Management"),
]

OPERATIONAL_PREREQUISITES = [
    ("Supply Chain Management", "Inventory Management"),
    ("Supply Chain Management", "Warehouse Management"),
    ("Warehouse Management", "Route Planning"),
    ("Route Planning", "Fleet Management"),
    ("Quality Control", "Lean Manufacturing"),
    ("Lean Manufacturing", "Six Sigma"),
    ("Safety Compliance", "OSHA Regulations"),
    ("Safety Compliance", "Food Safety"),
    ("Safety Compliance", "GMP Compliance"),
    ("CAD Design", "AutoCAD"),
    ("CAD Design", "SolidWorks"),
    ("Preventive Maintenance", "Troubleshooting"),
]

DESK_ADMIN_PREREQUISITES = [
    ("Microsoft Office", "Excel"),
    ("Excel", "Financial Analysis"),
    ("Financial Analysis", "Budgeting"),
    ("Financial Analysis", "Accounting"),
    ("Project Management", "Stakeholder Management"),
    ("Business Analysis", "Project Management"),
    ("Human Resources", "Recruitment"),
    ("Human Resources", "Compliance"),
]

DOMAIN_PREREQUISITES = {
    "technical": TECHNICAL_PREREQUISITES,
    "operational": OPERATIONAL_PREREQUISITES,
    "desk_admin": DESK_ADMIN_PREREQUISITES,
}

# Estimated hours per skill level
SKILL_HOURS = {
    "beginner": 6,
    "intermediate": 10,
    "advanced": 16,
}


def build_skill_graph(domain: str = "technical") -> nx.DiGraph:
    """
    Build a directed acyclic graph of skill prerequisites for the given domain.

    Args:
        domain: One of 'technical', 'operational', 'desk_admin'.

    Returns:
        networkx DiGraph where edge (A, B) means A is a prerequisite for B.
    """
    edges = DOMAIN_PREREQUISITES.get(domain, TECHNICAL_PREREQUISITES)
    G = nx.DiGraph()
    G.add_edges_from(edges)
    return G


def get_prereq_depth(graph: nx.DiGraph) -> Dict[str, int]:
    """
    Compute prerequisite depth for each node (number of ancestors).

    Args:
        graph: The skill DAG.

    Returns:
        Dict mapping skill name → depth (number of ancestor skills).
    """
    depths = {}
    for node in graph.nodes():
        depths[node] = len(nx.ancestors(graph, node))
    return depths


def get_all_domains() -> List[str]:
    """Return all supported domain names."""
    return list(DOMAIN_PREREQUISITES.keys())
