# 🧠 AI-Adaptive Onboarding Engine

> **AI-Adaptive_Onboarding_Engine — ARTPARK CodeForge Submission**
> An AI-driven, adaptive learning engine that parses a hire's existing capabilities (beginner or experienced) and dynamically maps an optimized, personalized training pathway that skips known concepts and focuses only on role-specific skill gaps.

---

## 📋 Table of Contents

- [Project Overview](#-project-overview)
- [Implementation Roadmap](#-implementation-roadmap)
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
- [Step-by-Step Implementation Guide](#-step-by-step-implementation-guide)
- [Project Structure](#-project-structure)
- [Submission Checklist](#-submission-checklist)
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

## 🗺️ Implementation Roadmap

> A phased execution plan for the 48-hour hackathon sprint.

### Overview timeline

```
 Sprint 1: Foundation (0–12h)      Sprint 2: Logic (12–24h)          Sprint 3: UI & Polish (24–48h)
┌───────────────────────────────┬─────────────────────────────────┬───────────────────────────────┐
│  P0: Scaffold   │  P1: Parsing│  P2: Gap    │  P3: Pathing     │  P5: UI    │  P4: RAG         │
│  Project setup   │  Resume + JD│  Engine     │  Skill graph     │  Polish    │  Demo/Deck       │
└──────────────────┴─────────────┴─────────────┴──────────────────┴────────────┴──────────────────┘
```

### Phase 0 — Project Scaffold

| # | Task | Deliverable | Done? |
|---|------|-------------|-------|
| 0.1 | Initialize the repo, create folder structure | `app/`, `frontend/`, `data/`, `scripts/`, `tests/` dirs | ☐ |
| 0.2 | Create `requirements.txt` with all Python deps | Installable venv | ☐ |
| 0.3 | Create `frontend/package.json` with React + Tailwind | `npm install` works | ☐ |
| 0.4 | Write a skeleton `app/main.py` with FastAPI health endpoint | `GET /health` returns `200` | ☐ |
| 0.5 | Write `Dockerfile` + `docker-compose.yml` | `docker compose up` runs both services | ☐ |
| 0.6 | Add `.env.example` | All env vars documented | ☐ |

**Acceptance criteria:** `docker compose up --build` starts API (`:8000`) + UI (`:3000`) with no errors.

---

### Phase 1 — Data & Parsing Layer

| # | Task | Deliverable |
|---|------|-------------|
| 1.1 | Implement `resume_parser.py` — LLM extracts skills, education, certs | Returns structured JSON |
| 1.2 | Implement `jd_parser.py` — LLM extracts required/preferred skills | Returns structured JSON |
| 1.3 | Implement `skill_normaliser.py` — map synonyms via embeddings + O\*NET | Canonical skill mapping |
| 1.4 | Add sample test data (`sample_resume.pdf`, `sample_jd.txt`) | Repeatable manual tests |
| 1.5 | Write unit tests for parsing pipeline | `pytest tests/test_parser.py` passes |

**Acceptance criteria:** Given a sample resume + JD, the pipeline produces a normalised JSON profile for each.

---

### Phase 2 — Skill Gap Engine

| # | Task | Deliverable |
|---|------|-------------|
| 2.1 | Implement `embedder.py` — encode skills via `all-MiniLM-L6-v2` | Embedding vectors |
| 2.2 | Implement `gap_detector.py` — cosine similarity to find missing skills | Gap list with scores |
| 2.3 | Implement priority ranker — required/preferred weight + O\*NET importance | Ranked gap list |
| 2.4 | Write `test_gap_engine.py` | Unit tests pass |

**Acceptance criteria:** Given two JSON profiles (candidate vs. role), returns a ranked list of skill gaps with severity scores.

---

### Phase 3 — Adaptive Pathing Algorithm

| # | Task | Deliverable |
|---|------|-------------|
| 3.1 | Build `skill_graph.py` — DAG with prerequisite edges per domain | networkx DiGraph |
| 3.2 | Implement `path_planner.py` — find missing ancestors + topological sort | Ordered learning path |
| 3.3 | Create `data/catalog.json` — course modules with skills, duration, level | Ground-truth catalog |
| 3.4 | Implement course mapper — match path nodes to catalog entries | Module-mapped path |
| 3.5 | Write `test_path_planner.py` | Unit tests pass |

**Acceptance criteria:** Given a gap list + candidate skills, returns an ordered list of catalog modules respecting prerequisites.

---

### Phase 4 — LLM Reasoning & Grounding

| # | Task | Deliverable |
|---|------|-------------|
| 4.1 | Implement `rag.py` — vector-search catalog, inject as LLM context | RAG pipeline |
| 4.2 | Implement `hallucination_guard.py` — validate cited module IDs | Validator |
| 4.3 | Implement `reasoning_trace.py` — structured JSON trace per module | Trace objects |
| 4.4 | Wire RAG + trace into the path planner pipeline | End-to-end pathway |

**Acceptance criteria:** Every module in the final pathway has a reasoning trace, and zero module IDs are hallucinated.

---

### Phase 5 — Web UI

| # | Task | Deliverable |
|---|------|-------------|
| 5.1 | Build `UploadPanel.jsx` — drag-and-drop for resume + JD | File upload works |
| 5.2 | Build `GapAnalysis.jsx` — side-by-side skill comparison | Gap view renders |
| 5.3 | Build `PathwayTimeline.jsx` — interactive module cards in order | Timeline renders |
| 5.4 | Build `ReasoningPanel.jsx` — expandable trace per module | Trace panel works |
| 5.5 | Wire API calls, loading states, error handling | Full end-to-end flow |
| 5.6 | Polish: responsive layout, progress indicators, estimated hours | Clean design |

**Acceptance criteria:** Upload resume + JD → see gap analysis → see learning pathway → expand reasoning trace.

---

### Phase 6 — Submission Deliverables

| # | Task | Deliverable |
|---|------|-------------|
| 6.1 | Record 2–3 min demo video showing the full user journey | `.mp4` / YouTube link |
| 6.2 | Create 5-slide presentation deck (structure defined below) | PDF / PPTX |
| 6.3 | Final README polish — ensure setup instructions work cleanly | This file |
| 6.4 | Final Docker verification — `docker compose up` from clean clone | Judges can run it |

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

### Data flow

```mermaid
graph LR
    A[Resume PDF] --> B(Resume Parser)
    C[Job Description] --> D(JD Parser)
    B --> E(Skill Normaliser)
    D --> E
    E --> F(Skill Gap Engine)
    G[O*NET Taxonomy] --> E
    F --> H(Adaptive Path Planner)
    I[Skill Graph DAG] --> H
    H --> J(RAG + LLM Layer)
    K[Course Catalog] --> J
    J --> L(Hallucination Guard)
    L --> M[Personalised Pathway + Reasoning Trace]
    M --> N[Web UI]
```

### Component overview

```
AI-Adaptive_Onboarding_Engine/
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
git clone https://github.com/your-org/AI-Adaptive_Onboarding_Engine
cd AI-Adaptive_Onboarding_Engine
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

## 🔨 Step-by-Step Implementation Guide

> Practical instructions for contributors to build each component from scratch.

### Step 1 — Scaffold the project

```bash
# Create the full directory structure
mkdir -p app/{parser,normaliser,gap_engine,path_planner,llm_layer,api}
mkdir -p frontend/src/components
mkdir -p data/onet scripts tests

# Create __init__.py files so Python treats dirs as packages
find app -type d -exec touch {}/__init__.py \;

# Initialize FastAPI entry point
cat > app/main.py << 'EOF'
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Adaptive Onboarding Engine")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.get("/health")
def health():
    return {"status": "ok"}
EOF
```

### Step 2 — Build the parsers

**`app/parser/resume_parser.py`** — Start with this template:

```python
import json
from app.llm_layer.client import call_llm  # You'll implement this

RESUME_PROMPT = """Extract the following from this resume in strict JSON format:
{
  "name": "<candidate name>",
  "skills": [{"name": "<skill>", "years": <int>, "level": "beginner|intermediate|advanced"}],
  "education": [{"degree": "<degree>", "field": "<field>", "year": <int>}],
  "certifications": ["<cert1>"],
  "previous_titles": ["<title1>"]
}
Return ONLY valid JSON. No markdown, no preamble.

RESUME TEXT:
{resume_text}
"""

def parse_resume(resume_text: str) -> dict:
    response = call_llm(RESUME_PROMPT.format(resume_text=resume_text))
    return json.loads(response)
```

**`app/parser/jd_parser.py`** — Same pattern, different prompt extracting `role_title`, `domain`, `required_skills`, `preferred_skills`, `seniority`.

### Step 3 — Build the skill normaliser

```python
# app/normaliser/skill_normaliser.py
from sentence_transformers import SentenceTransformer, util

model = SentenceTransformer('all-MiniLM-L6-v2')

# Load O*NET canonical skills (build this list from onet/ data)
CANONICAL_SKILLS = ["Python", "Machine Learning", "Kubernetes", ...]  # from O*NET

canonical_embeddings = model.encode(CANONICAL_SKILLS, convert_to_tensor=True)

def normalise(raw_skill: str, threshold=0.80) -> dict:
    emb = model.encode(raw_skill, convert_to_tensor=True)
    sims = util.cos_sim(emb, canonical_embeddings)[0]
    best_idx = sims.argmax().item()
    best_score = sims[best_idx].item()
    if best_score >= threshold:
        return {"raw": raw_skill, "canonical": CANONICAL_SKILLS[best_idx], "confidence": round(best_score, 3)}
    return {"raw": raw_skill, "canonical": raw_skill, "confidence": 0.0}  # keep as-is
```

### Step 4 — Build the gap engine

Implement `gap_detector.py` using the code in [Phase 2](#-phase-2--skill-gap-engine) above, then add the priority ranker on top.

### Step 5 — Build the adaptive path planner

Implement `skill_graph.py` and `path_planner.py` using the code in [Phase 3](#-phase-3--adaptive-pathing-algorithm) above. Key steps:
1. Define prerequisite edges for each domain (`technical`, `operational`, `desk_admin`)
2. Build the DAG with `networkx`
3. Implement ancestor traversal + topological sort
4. Map each skill node to a `catalog.json` entry

### Step 6 — Build the RAG + reasoning layer

1. **Embed the catalog** — Use `all-MiniLM-L6-v2` to embed each module in `catalog.json`
2. **Vector search** — For each gap skill, find the top-k matching catalog modules
3. **Prompt the LLM** — Inject retrieved modules as context, ask for reasoning
4. **Validate** — Run `hallucination_guard.py` to verify all cited module IDs exist
5. **Return trace** — Structure the reasoning as JSON (see Phase 4 schema)

### Step 7 — Wire the API endpoints

```python
# app/api/routes.py
from fastapi import APIRouter, UploadFile, File

router = APIRouter()

@router.post("/analyze")
async def analyze(resume: UploadFile = File(...), jd: UploadFile = File(...)):
    # 1. Extract text from uploaded files
    # 2. Parse resume + JD
    # 3. Normalise skills
    # 4. Detect gaps
    # 5. Plan learning path
    # 6. Generate reasoning traces
    # 7. Return full pathway response
    return {"pathway": [...], "gaps": [...], "candidate_profile": {...}}
```

### Step 8 — Build the React frontend

Build four key components:
1. **`UploadPanel.jsx`** — File inputs with drag-and-drop, calls `POST /analyze`
2. **`GapAnalysis.jsx`** — Two-column view: candidate skills vs. role requirements
3. **`PathwayTimeline.jsx`** — Ordered cards showing each module, duration, level
4. **`ReasoningPanel.jsx`** — Expandable section per module showing the full trace

---

## 📁 Project Structure

```
AI-Adaptive_Onboarding_Engine/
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
│       ├── client.py            # LLM provider abstraction (Ollama/OpenAI)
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
├── .env.example                 # Environment variable template
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
└── README.md
```

---

## ✅ Submission Checklist

### A. GitHub Repository
- [ ] Source code — fully documented and reproducible
- [ ] `README.md` — setup instructions, dependencies, high-level logic overview
- [ ] `Dockerfile` + `docker-compose.yml` — judges can run with `docker compose up`
- [ ] `.env.example` — all environment variables documented

### B. Video Demonstration (2–3 min)
- [ ] Upload a resume + job description
- [ ] Show parsed skills and gap analysis
- [ ] Display generated learning pathway
- [ ] Expand a module's reasoning trace
- [ ] Re-run with a different profile to show adaptivity

### C. Technical Presentation (5 slides only)

| Slide | Content |
|-------|---------|
| **1. Solution Overview** | Value proposition and problem-solving approach |
| **2. Architecture & Workflow** | System design, data flow, and UI/UX logic |
| **3. Tech Stack & Models** | LLMs, embedding models, and frameworks used |
| **4. Algorithms & Training** | Skill-extraction logic and adaptive pathing algorithm (graph-based / knowledge tracing) |
| **5. Datasets & Metrics** | All public datasets cited + internal validation metrics |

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

*Built with ❤️ for AI-Adaptive_Onboarding_Engine — ARTPARK CodeForge Hackathon*