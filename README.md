<!-- # Hackathon
IISc Bangalore ArtPark CodeForge hackathon repo -->

# 🧠 AI-Adaptive Onboarding Engine

> **ARTPARK CodeForge Hackathon Submission**
> An AI-driven, adaptive learning engine that parses a new hire's capabilities and dynamically maps a personalised training pathway to close role-specific skill gaps.

---

## 📋 Table of Contents

- [Project Overview](#-project-overview)
- [System Architecture](#-system-architecture)
- [Phase 1 — Data & Parsing Layer](#-phase-1--data--parsing-layer)
- [Phase 2 — Skill Gap Engine](#-phase-2--skill-gap-engine)
- [Phase 3 — Adaptive Pathing Algorithm](#-phase-3--adaptive-pathing-algorithm)
- [Phase 4 — LLM Reasoning & Reliability](#-phase-4--llm-reasoning--reliability)
- [Phase 5 — Web UI](#-phase-5--web-ui)
- [Tech Stack](#-tech-stack)
- [Datasets](#-datasets)
- [Evaluation Criteria Mapping](#-evaluation-criteria-mapping)
- [Setup & Installation](#-setup--installation)
- [Project Structure](#-project-structure)
- [Team](#-team)

---

## 🎯 Project Overview

Corporate onboarding today uses static, one-size-fits-all curricula. Experienced hires waste time on content they already know; beginners get overwhelmed by advanced modules they are not ready for.

**This system solves that.** It takes a new hire's resume and their target job description, identifies the exact skill gaps, and generates a personalised ordered learning pathway — covering only what they need, grounded strictly in the provided course catalog to guarantee zero hallucinations.

### Key capabilities

| Capability | Description |
|---|---|
| 📄 Intelligent parsing | LLM-powered extraction of skills, experience levels, and competencies from resumes and JDs |
| 🔍 Semantic gap detection | Embedding-based skill matching to identify true gaps beyond keyword matching |
| 🗺️ Adaptive path planning | Original graph-based algorithm using topological sort and prerequisite traversal |
| 🔒 Grounded recommendations | RAG layer ensures all module recommendations cite the provided catalog only |
| 💡 Reasoning trace | Every module assignment includes a structured explanation of why it was chosen |
| 🌐 Cross-domain support | Separate skill graphs for technical, desk-based, and operational/labour roles |

---

## 🏗️ System Architecture

```
Resume (PDF/DOCX) ──┐
                    ├──► Parser ──► Skill Normaliser ──► Candidate Profile (JSON)
JD (PDF/text)    ──┘                                              │
                                                                   ▼
Course Catalog (JSON) ────────────────────────────► Skill Gap Engine
                                                                   │
                                                                   ▼
                                                    Adaptive Path Planner (Graph DAG)
                                                                   │
                                                                   ▼
                                               LLM Reasoning + Grounding (RAG) Layer
                                                                   │
                                                                   ▼
                                                      Web UI — Roadmap Visualiser
```

### Component overview

```
adaptive-onboarding-engine/
├── app/
│   ├── parser/          # Resume + JD extraction (LLM-based)
│   ├── normaliser/      # Skill taxonomy mapping (O*NET)
│   ├── gap_engine/      # Embedding similarity + gap scoring
│   ├── path_planner/    # Skill graph + topological sort
│   ├── llm_layer/       # RAG grounding + reasoning trace
│   └── api/             # FastAPI endpoints
├── frontend/            # React + Tailwind UI
├── data/
│   ├── catalog.json     # Course module catalog (ground truth)
│   └── onet/            # O*NET skill taxonomy data
├── Dockerfile
├── docker-compose.yml
└── requirements.txt
```

---

## 📥 Phase 1 — Data & Parsing Layer

> **Goal:** Convert raw documents into structured, comparable skill profiles.

### 1.1 Resume parser

Uses an LLM with a structured extraction prompt. LLMs handle varied resume formats, non-standard layouts, and implicit skill mentions far better than regex alone.

**Extraction prompt (simplified):**
```
Extract the following from the resume in JSON format:
- skills: [{ name, years_experience, level: beginner|intermediate|advanced }]
- education: [{ degree, field, year }]
- certifications: []
- previous_titles: []
Return only valid JSON. No preamble.
```

**Output schema:**
```json
{
  "name": "Priya Sharma",
  "skills": [
    { "name": "Python", "years": 3, "level": "intermediate" },
    { "name": "SQL", "years": 2, "level": "beginner" }
  ],
  "education": [{ "degree": "B.Tech", "field": "Computer Science", "year": 2021 }],
  "certifications": ["AWS Cloud Practitioner"],
  "previous_titles": ["Data Analyst", "Junior ML Engineer"]
}
```

### 1.2 Job description parser

Same LLM extraction approach on the JD. Required vs. preferred skills are extracted separately — this distinction drives priority scoring downstream.

**Output schema:**
```json
{
  "role_title": "ML Engineer",
  "domain": "technical",
  "required_skills": ["Python", "PyTorch", "Docker", "FastAPI"],
  "preferred_skills": ["Kubernetes", "MLflow"],
  "seniority": "mid",
  "certifications_required": []
}
```

### 1.3 Skill normaliser

Both documents use different vocabularies (`ML` vs `machine learning`, `K8s` vs `Kubernetes`). All extracted skills are mapped to a canonical O*NET taxonomy to prevent false gaps.

- Model: `sentence-transformers/all-MiniLM-L6-v2`
- Similarity threshold for canonical match: **0.80**
- Mapping stored as: `{ "raw": "K8s", "canonical": "Kubernetes", "confidence": 0.97 }`

---

## 🔍 Phase 2 — Skill Gap Engine

> **Goal:** Compare candidate profile against role requirements to produce a ranked gap list.

### 2.1 Embedding-based gap detection

```python
from sentence_transformers import SentenceTransformer, util

model = SentenceTransformer('all-MiniLM-L6-v2')

def detect_gaps(candidate_skills, required_skills, threshold=0.75):
    c_emb = model.encode(candidate_skills, convert_to_tensor=True)
    r_emb = model.encode(required_skills, convert_to_tensor=True)
    gaps = []
    for i, req in enumerate(required_skills):
        sims = util.cos_sim(r_emb[i], c_emb)[0]
        if max(sims).item() < threshold:
            gaps.append({
                'skill': req,
                'max_similarity': round(max(sims).item(), 3),
                'gap_score': round(1 - max(sims).item(), 3)
            })
    return gaps
```

### 2.2 Priority ranker

Each gap is scored by combining three factors:

| Factor | Weight | Source |
|---|---|---|
| Required vs. preferred (1.0 / 0.5) | 50% | JD parser output |
| O*NET importance score for this role | 30% | O*NET database |
| Prerequisite depth (how many skills depend on this) | 20% | Skill graph |

```
priority_score = (required_weight * 0.5) + (onet_importance * 0.3) + (prereq_depth * 0.2)
```

---

## 🗺️ Phase 3 — Adaptive Pathing Algorithm

> **Goal:** Generate an ordered, prerequisite-respecting learning path from the gap list.
> ⚠️ This is original implementation — the core of the judging criterion.

### 3.1 Skill graph (DAG)

Skills are modelled as nodes in a directed acyclic graph. An edge from A → B means "A must be learned before B".

```python
import networkx as nx

def build_skill_graph(domain='technical'):
    G = nx.DiGraph()
    prerequisites = [
        ('Python basics',  'Pandas'),
        ('Pandas',         'Data Cleaning'),
        ('Data Cleaning',  'ML Modelling'),
        ('Statistics',     'ML Modelling'),
        ('ML Modelling',   'PyTorch'),
        ('ML Modelling',   'Scikit-learn'),
        ('Docker basics',  'Kubernetes'),
        ('REST APIs',      'FastAPI'),
        ('Python basics',  'FastAPI'),
    ]
    G.add_edges_from(prerequisites)
    return G
```

> Separate graphs are maintained for each domain: `technical`, `operational`, `desk_admin`. The correct graph is selected based on the JD's domain classification. This directly addresses the **cross-domain scalability** criterion.

### 3.2 Path planning algorithm

```python
def plan_learning_path(gap_list, candidate_skills, skill_graph):
    """
    1. Identify all gap nodes in the skill graph
    2. For each gap, find all missing ancestor prerequisites
    3. Compute the full set of skills to learn (gap + prerequisite chain)
    4. Remove skills the candidate already has
    5. Apply topological sort to determine learning order
    6. Return ordered list with estimated time per skill
    """
    skills_to_learn = set()

    for gap in gap_list:
        node = gap['skill']
        if node in skill_graph:
            # Find all ancestors (prerequisites)
            ancestors = nx.ancestors(skill_graph, node)
            missing_ancestors = ancestors - set(candidate_skills)
            skills_to_learn.update(missing_ancestors)
        skills_to_learn.add(node)

    # Remove skills already possessed
    skills_to_learn -= set(candidate_skills)

    # Topological sort on the subgraph
    subgraph = skill_graph.subgraph(skills_to_learn)
    ordered_path = list(nx.topological_sort(subgraph))

    return ordered_path
```

### 3.3 Course mapper

Each skill in the ordered path is mapped to a catalog module. The LLM explains the mapping — it does not invent courses.

**`data/catalog.json` format:**
```json
[
  {
    "id": "MOD-042",
    "skill": "PyTorch",
    "title": "Deep Learning with PyTorch",
    "duration_hours": 8,
    "level": "intermediate",
    "prerequisites": ["Python basics", "NumPy"]
  }
]
```

---

## 🔒 Phase 4 — LLM Reasoning & Reliability

> **Goal:** Ground all recommendations in the catalog and produce a reasoning trace for every module.
> Addresses **25% of the total score** (Grounding 15% + Reasoning Trace 10%).

### 4.1 RAG grounding

Before calling the LLM, relevant catalog modules are retrieved via vector search and injected as context. The LLM cannot reference anything outside this context.

```python
SYSTEM_PROMPT = """
You are a learning pathway advisor. You MUST only recommend modules that are
explicitly listed in the CATALOG provided below. If a skill gap cannot be
addressed by a catalog module, state this clearly. Never invent module names,
IDs, or durations.

CATALOG:
{catalog_context}
"""
```

### 4.2 Hallucination guard

After each LLM response, a validator checks that every cited module ID exists in the catalog. Failures trigger a retry with a stricter prompt. All validation failures are logged.

```python
def validate_recommendations(llm_output, catalog):
    catalog_ids = {m['id'] for m in catalog}
    cited_ids = extract_module_ids(llm_output)
    invalid = cited_ids - catalog_ids
    if invalid:
        raise HallucinationError(f"Invalid module IDs cited: {invalid}")
    return True
```

### 4.3 Reasoning trace (required by rubric)

Every module in the pathway includes a structured JSON reasoning trace surfaced in the UI.

```json
{
  "module_id": "MOD-042",
  "module_title": "Deep Learning with PyTorch",
  "gap_identified": "PyTorch",
  "gap_score": 0.92,
  "why_required": "Role requires PyTorch at intermediate level. Candidate has TensorFlow experience but no PyTorch.",
  "prerequisites_satisfied": ["Python basics", "NumPy"],
  "prerequisites_missing": [],
  "estimated_hours": 8,
  "catalog_source": "MOD-042"
}
```

---

## 🖥️ Phase 5 — Web UI

> **Goal:** A clear, functional interface for document upload and pathway visualisation.

### Features

- **Upload panel** — drag-and-drop for resume (PDF/DOCX) and JD (PDF/text)
- **Skills comparison view** — side-by-side candidate vs. role skill breakdown
- **Pathway timeline** — interactive module cards ordered by learning sequence
- **Reasoning panel** — expandable per-module section showing the full reasoning trace
- **Progress indicators** — estimated hours, gap severity scores, required vs. optional tags

### UI flow

```
Upload Resume + JD
       │
       ▼
  Processing screen (shows live pipeline steps)
       │
       ▼
  Gap Analysis View (candidate skills vs role requirements)
       │
       ▼
  Learning Pathway (ordered module cards with timeline)
       │
       ▼
  Expand any module → Reasoning trace panel
```

---

## 🛠️ Tech Stack

| Layer | Tool / Library |
|---|---|
| LLM | Llama 3 via Ollama (local/free) or GPT-3.5 API |
| Embeddings | `sentence-transformers/all-MiniLM-L6-v2` |
| Skill graph | Python + `networkx` |
| Backend | FastAPI + Uvicorn |
| Frontend | React + Tailwind CSS |
| Vector store | FAISS or ChromaDB |
| Resume parsing | PyMuPDF + python-docx + LLM extraction |
| Containerisation | Docker + Docker Compose |
| Graph visualisation | vis.js |

---

## 📊 Datasets

All datasets are publicly available and explicitly cited per hackathon rules.

| Dataset | Source | Usage |
|---|---|---|
| O*NET Database | [onetcenter.org/db_releases.html](https://www.onetcenter.org/db_releases.html) | Canonical skill taxonomy, importance scores, prerequisite relationships for the skill graph |
| Kaggle Resume Dataset | [kaggle.com/datasets/snehaanbhawal/resume-dataset](https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset) | Labelled resume data for parser testing and validation |
| Kaggle Jobs & JD Dataset | [kaggle.com/datasets/kshitizregmi/jobs-and-job-description](https://www.kaggle.com/datasets/kshitizregmi/jobs-and-job-description) | JD data for parser testing and domain classification |

### Models used

| Model | Usage | License |
|---|---|---|
| Llama 3 (Meta) | Resume/JD extraction, pathway explanation | Meta Llama 3 Community License |
| `all-MiniLM-L6-v2` (SBERT) | Skill embedding and similarity | Apache 2.0 |
| BERT (optional fallback) | Skill classification | Apache 2.0 |

---

## 📐 Evaluation Criteria Mapping

| Criterion | Weight | How we address it |
|---|---|---|
| Technical sophistication | 20% | Original graph-based adaptive pathing with topological sort + priority scoring |
| Communication & documentation | 20% | This README, demo video, 5-slide deck with strict structure |
| Grounding & reliability | 15% | RAG layer + hallucination validator ensuring zero catalog deviations |
| User experience | 15% | Clear pathway timeline, reasoning panel, progress indicators |
| Reasoning trace | 10% | Structured JSON trace per module, surfaced in the UI |
| Product impact | 10% | Skips skills the candidate already has; metrics tracked (hours saved, coverage %) |
| Cross-domain scalability | 10% | Separate skill graphs for technical, desk, and operational domains |

---

## ⚙️ Setup & Installation

### Prerequisites

- Python 3.10+
- Node.js 18+
- Docker (optional, for containerised deployment)
- Ollama (if using Llama 3 locally) — [install here](https://ollama.ai)

### 1. Clone the repository

```bash
git clone https://github.com/your-org/adaptive-onboarding-engine
cd adaptive-onboarding-engine
```

### 2. Backend setup

```bash
# Create and activate virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Download embedding model (first run only)
python scripts/download_models.py

# Start the API server
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend setup

```bash
cd frontend
npm install
npm run dev     # Starts on http://localhost:3000
```

### 4. Docker setup (recommended for judges)

```bash
docker compose up --build
# API  → http://localhost:8000
# UI   → http://localhost:3000
```

### 5. Environment variables

Create a `.env` file in the project root:

```env
LLM_PROVIDER=ollama             # or: openai | anthropic
LLM_MODEL=llama3                # or: gpt-3.5-turbo | claude-haiku-4-5
OPENAI_API_KEY=sk-...           # if using OpenAI
CATALOG_PATH=data/catalog.json
ONET_DATA_PATH=data/onet/
SIMILARITY_THRESHOLD=0.75
HALLUCINATION_GUARD=true
```

### 6. Add a Llama 3 model (if using Ollama)

```bash
ollama pull llama3
```

---

## 📁 Project Structure

```
adaptive-onboarding-engine/
│
├── app/
│   ├── main.py                  # FastAPI entry point
│   ├── parser/
│   │   ├── resume_parser.py     # LLM-based resume extraction
│   │   └── jd_parser.py         # LLM-based JD extraction
│   ├── normaliser/
│   │   └── skill_normaliser.py  # O*NET taxonomy mapping
│   ├── gap_engine/
│   │   ├── embedder.py          # Sentence transformer embeddings
│   │   └── gap_detector.py      # Cosine similarity + priority ranker
│   ├── path_planner/
│   │   ├── skill_graph.py       # DAG construction (networkx)
│   │   └── path_planner.py      # Topological sort + course mapper
│   └── llm_layer/
│       ├── rag.py               # Retrieval-augmented generation
│       ├── reasoning_trace.py   # Structured trace generation
│       └── hallucination_guard.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── UploadPanel.jsx
│   │   │   ├── GapAnalysis.jsx
│   │   │   ├── PathwayTimeline.jsx
│   │   │   └── ReasoningPanel.jsx
│   │   └── App.jsx
│   └── package.json
│
├── data/
│   ├── catalog.json             # Course module catalog (ground truth)
│   ├── sample_resume.pdf        # Sample resume for testing
│   ├── sample_jd.txt            # Sample job description for testing
│   └── onet/                    # O*NET skill taxonomy files
│
├── scripts/
│   └── download_models.py       # Downloads embedding model on first run
│
├── tests/
│   ├── test_parser.py
│   ├── test_gap_engine.py
│   └── test_path_planner.py
│
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
└── README.md
```

---

## 📽️ Demo

> 📹 [Watch the 2-minute demo video](#) *(link to be added before submission)*

The demo covers:
1. Uploading a resume + job description
2. Viewing the parsed skills and gap list
3. Exploring the generated learning pathway
4. Expanding a module's reasoning trace
5. Re-running with a different profile to show adaptivity

---

## 📜 License

This project was built for the ARTPARK CodeForge Hackathon. All pre-trained models and datasets are used under their respective open-source licenses and are cited above.

---

*Built with ❤️ for ARTPARK CodeForge Hackathon*