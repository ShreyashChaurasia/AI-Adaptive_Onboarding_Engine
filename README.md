# AI-Adaptive Onboarding Engine

<div align="center">

**An intelligent system that bridges the gap between talent and role — automatically.**

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18+-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com)
[![License](https://img.shields.io/badge/License-Open--Source-green?style=for-the-badge)](./LICENSE)

*Built for the **ARTPARK CodeForge Hackathon** @ IISc Bangalore*

</div>

---

## Demo & Presentation

<div align="center">

| Resource | Description | Access |
|---|---|---|
| **Demo Video** | End-to-end walkthrough of the product flow, analysis pipeline, and generated learning pathway | [Watch on Google Drive](https://drive.google.com/file/d/14vJTgAF032mloYnIeWyrEe9KVX7EBYc3/view) |
| **Hackathon Deck** | Official presentation deck prepared for the IISc / ARTPARK hackathon submission | [Open PowerPoint Deck](./docs/presentation/IISc_Hackathon_PPT.pptx) |

</div>

---

## What Is This?

The **AI-Adaptive Onboarding Engine** is an end-to-end AI pipeline that takes a new hire's **resume** and a **job description**, identifies *exactly* which skills are missing, and produces a **personalised, prerequisite-aware learning pathway** — covering only what the candidate needs to learn.

> **Problem:** Generic onboarding programs waste employee time and company resources by teaching skills people already have.
>
> **Solution:** A personalized, AI-driven curriculum that starts exactly where each individual is and gets them job-ready faster.

---

## Key Features

| Feature | Description |
|---|---|
| **Multi-format Parsing** | Accepts PDF, DOCX, and TXT for both resumes and job descriptions |
| **Skill Normalisation** | Maps raw skill names to the O\*NET taxonomy using SBERT embeddings — no false gaps from synonyms |
| **Gap Detection & Ranking** | Weighted scoring across skill criticality, gap severity, and prerequisite depth |
| **Adaptive Path Planning** | Prerequisite-aware DAG traversal ensures foundational skills are learned first |
| **RAG-Grounded Recommendations** | FAISS vector search grounds every course recommendation in the verified catalog |
| **Hallucination Guard** | Validates every cited module ID against the catalog before returning results |
| **Reasoning Traces** | Each recommendation includes a human-readable explanation of *why* it was selected |

---

## How It Works — The 5-Stage Pipeline

```
Resume + Job Description
        │
        ▼
┌───────────────────┐
│  1. Document      │  LLM extracts structured profiles: skills, seniority,
│     Parsing       │  experience, education, certifications
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  2. Skill         │  Raw skill names mapped to O*NET taxonomy via SBERT
│     Normalisation │  cosine similarity (threshold: 0.80)
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  3. Gap Detection │  Weighted scoring: Required/Preferred (50%), Gap Severity
│     & Ranking     │  (30%), Prerequisite Depth (20%)
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  4. Path Planning │  Domain-specific DAG with NetworkX; topological sort
│     (Adaptive)    │  ensures valid learning order with prerequisite expansion
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  5. RAG Grounding │  FAISS-indexed vector search retrieves verified modules
│     & Reasoning   │  as LLM context; hallucination guard validates all IDs
└───────────────────┘
         │
         ▼
Personalised Learning Pathway with Reasoning Traces
```

### Stage-by-Stage Breakdown

**1. Document Parsing**
An LLM extracts structured data from the resume (skills, experience levels, education, certifications) and job description (required skills, preferred skills, domain, seniority). Supports PDF, DOCX, and TXT inputs.

**2. Skill Normalisation**
Raw skill names are mapped to canonical O\*NET taxonomy entries using `all-MiniLM-L6-v2` sentence embeddings and cosine similarity (threshold: 0.80). This eliminates false gaps caused by vocabulary differences — e.g., *"K8s"* vs. *"Kubernetes"*.

**3. Gap Detection and Ranking**
Normalised skills are compared against requirements (threshold: 0.75). Detected gaps are scored with a weighted formula:
- **50%** — Required vs. Preferred skill weight
- **30%** — Severity of the skill gap
- **20%** — Number of downstream skills depending on this skill (prerequisite graph depth)

**4. Adaptive Path Planning**
Gaps are loaded into a domain-specific prerequisite DAG (directed acyclic graph) built with NetworkX. The algorithm expands each gap to include all missing ancestor prerequisites, removes skills the candidate already has, and applies topological sort to produce a valid learning order. Each skill is matched to the best catalog course module via embedding similarity.

**5. RAG Grounding and Reasoning**
A FAISS-indexed vector search retrieves relevant catalog modules as LLM context, ensuring every recommendation references only verified content. A hallucination guard validates all cited module IDs. Each module in the pathway includes a structured reasoning trace explaining its selection.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                      Frontend (React)                   │
│   UploadPanel │ GapAnalysis │ PathwayTimeline │ Reasoning│
└───────────────────────┬─────────────────────────────────┘
                        │ REST API (multipart/form-data)
┌───────────────────────▼─────────────────────────────────┐
│                   FastAPI Backend                        │
│  /api/parse  │  /api/gap-analysis  │  /api/learning-path │
└──────┬────────────────┬────────────────────┬────────────┘
       │                │                    │
┌──────▼──────┐  ┌──────▼──────┐   ┌────────▼────────┐
│   Parser    │  │  Gap Engine  │   │   Path Planner   │
│  (LLM+PDF)  │  │(SBERT+FAISS)│   │(NetworkX DAG)    │
└──────┬──────┘  └──────┬──────┘   └────────┬─────────┘
       │                │                    │
┌──────▼────────────────▼────────────────────▼─────────┐
│              Normaliser (O*NET + SBERT)               │
│              LLM Layer (Ollama / OpenAI)              │
│              Data: catalog.json + onet/skills.csv     │
└───────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **LLM** | Llama 3 via Ollama (local) |
| **Embeddings** | `all-MiniLM-L6-v2` — Sentence-BERT |
| **Vector Store** | FAISS (Facebook AI Similarity Search) |
| **Skill Taxonomy** | O\*NET 30.1 (U.S. Dept. of Labor) |
| **Backend** | FastAPI · NetworkX · Pydantic · Uvicorn |
| **Frontend** | React 18 · Tailwind CSS · Vite · Framer Motion |
| **Containerisation** | Docker · Docker Compose |

---

## Project Structure

```
AI-Adaptive_Onboarding_Engine/
│
├── app/                          # FastAPI backend application
│   ├── main.py                   # Application entry point
│   ├── api/                      # Route handlers
│   ├── parser/                   # Resume & JD extraction (LLM-based)
│   ├── normaliser/               # Skill taxonomy mapping (O*NET + SBERT)
│   ├── gap_engine/               # Embedding similarity + priority ranking
│   ├── path_planner/             # Skill graph DAG + topological sort
│   └── llm_layer/                # RAG grounding, reasoning, hallucination guard
│
├── frontend/                     # React + Vite frontend
│   └── src/
│       ├── components/           # UploadPanel, GapAnalysis, PathwayTimeline, ReasoningPanel
│       ├── App.jsx               # Root component and routing
│       ├── api.js                # API client
│       └── analysisModel.js      # Frontend analysis helpers
│
├── data/
│   ├── catalog.json              # Course module catalog (ground truth)
│   └── onet/skills.csv           # Canonical O*NET skill taxonomy
│
├── scripts/
│   └── build_onet_skills.py      # One-time data preprocessing script
│
├── tests/                        # Pytest test suite
├── docs/
│   └── data_sources.md           # Dataset provenance details
│
├── docker-compose.yml            # Multi-service Docker orchestration
├── Dockerfile                    # Backend container definition
├── requirements.txt              # Python dependencies
└── .env.example                  # Environment configuration template
```

---

## Quick Start

### Prerequisites

- **Python** 3.10+
- **Node.js** 18+
- **Docker Desktop** (recommended) or Docker Engine with Compose
- **[Ollama](https://ollama.ai)** — for local LLM inference

---

### Option 1 — Docker (Recommended)

The fastest way to get everything running:

```bash
git clone https://github.com/ShreyashChaurasia/AI-Adaptive_Onboarding_Engine.git
cd AI-Adaptive_Onboarding_Engine

# Configure environment
cp .env.example .env

# Start all services
docker compose up --build
```

| Service | URL |
|---|---|
| Backend API | http://localhost:8000 |
| Frontend UI | http://localhost:3001 |
| API Docs (Swagger) | http://localhost:8000/docs |

---

### Option 2 — Local Development

**Step 1: Backend**

```bash
git clone https://github.com/ShreyashChaurasia/AI-Adaptive_Onboarding_Engine.git
cd AI-Adaptive_Onboarding_Engine

python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

pip install -r requirements.txt
python scripts/build_onet_skills.py

ollama pull llama3
uvicorn app.main:app --reload --port 8000
```

**Step 2: Frontend** *(in a separate terminal)*

```bash
cd frontend
npm install
npm run dev
```

---

### Environment Configuration

Copy `.env.example` to `.env` and adjust as needed:

```env
# LLM Configuration
LLM_PROVIDER=ollama              # Options: ollama | openai
LLM_MODEL=llama3                 # Options: llama3 | gpt-3.5-turbo
OPENAI_API_KEY=sk-...            # Required only if LLM_PROVIDER=openai
OLLAMA_HOST=http://host.docker.internal:11434

# Data Paths
CATALOG_PATH=data/catalog.json
ONET_DATA_PATH=data/onet/

# Engine Tuning
SIMILARITY_THRESHOLD=0.75        # Gap detection sensitivity
HALLUCINATION_GUARD=true         # Validate all cited module IDs
```

---

## API Reference

All `POST` endpoints accept `multipart/form-data` with `resume` and `jd` file fields (PDF, DOCX, or TXT).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service health check |
| `GET` | `/docs` | Interactive Swagger API documentation |
| `POST` | `/api/parse` | Parse resume + JD → structured profiles |
| `POST` | `/api/gap-analysis` | Detect and rank skill gaps |
| `POST` | `/api/learning-path` | **Full pipeline**: gaps + pathway + reasoning traces |
| `GET` | `/api/catalog-summary` | Browse the course catalog |

### Example: Full Pipeline Request

```bash
curl -X POST http://localhost:8000/api/learning-path \
  -F "resume=@candidate_resume.pdf" \
  -F "jd=@job_description.pdf"
```

### Example Response (abbreviated)

```json
{
  "candidate_profile": { "name": "...", "skills": [...] },
  "skill_gaps": [
    { "skill": "Kubernetes", "priority_score": 0.87, "gap_type": "required" }
  ],
  "learning_pathway": [
    {
      "module_id": "MOD-042",
      "title": "Container Orchestration with Kubernetes",
      "duration_hours": 12,
      "reasoning": "Kubernetes is a required skill with no matching proficiency detected. This module covers all prerequisite concepts for cloud-native deployment."
    }
  ]
}
```

---

## Testing

```bash
# Run tests without a live LLM (fast, CI-friendly)
pytest -m "not llm"

# Full test suite (requires Ollama + llama3 running)
pytest

# With verbose output
pytest -v --tb=short
```

---

## Datasets

| Dataset | Version | Source |
|---|---|---|
| O\*NET Skills Taxonomy | 30.1 | [onetcenter.org](https://www.onetcenter.org/db_releases.html) |
| Resume Dataset | — | [Kaggle — Snehaan Bhawal](https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset) |
| Job Descriptions | — | [Kaggle — Kshitiz Regmi](https://www.kaggle.com/datasets/kshitizregmi/jobs-and-job-description) |

> See [`docs/data_sources.md`](./docs/data_sources.md) for full provenance and licensing details.

---

## Contributing

This project was built as a hackathon submission. If you'd like to extend it:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## License

Built for the **ARTPARK CodeForge Hackathon** at **IISc Bangalore**.
All models and datasets are used under their respective open-source and academic licenses.

---

<div align="center">
<sub>Made for the ARTPARK CodeForge Hackathon · IISc Bangalore</sub>
</div>
