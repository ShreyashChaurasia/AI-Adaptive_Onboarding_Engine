# AI-Adaptive Onboarding Engine

An AI-powered system that takes a new hire's resume and their target job description, identifies exact skill gaps, and generates a personalised learning pathway covering only what they need to learn.

Built for the **ARTPARK CodeForge Hackathon**.

---

## How It Works

1. Upload a resume and a job description.
2. The system parses both documents, normalises skills against the O\*NET taxonomy, and identifies what the candidate is missing.
3. A prerequisite-aware learning path is generated from a verified course catalog, with a reasoning trace explaining every recommendation.

---

## Skill-Gap Analysis Logic

The engine runs a five-stage pipeline:

1. **Document Parsing** -- An LLM extracts structured data from the resume (skills, experience levels, education, certifications) and job description (required skills, preferred skills, domain, seniority). Supports PDF, DOCX, and TXT inputs.

2. **Skill Normalisation** -- Raw skill names from both documents are mapped to a canonical O\*NET taxonomy using `all-MiniLM-L6-v2` sentence embeddings and cosine similarity (threshold: 0.80). This prevents false gaps caused by vocabulary differences (e.g., "K8s" vs. "Kubernetes").

3. **Gap Detection and Ranking** -- Normalised candidate skills are compared against role requirements using embedding similarity. Skills below the match threshold (0.75) are flagged as gaps. Each gap is scored using a weighted formula that considers whether the skill is required or preferred (50%), the severity of the gap (30%), and how many downstream skills depend on it in the prerequisite graph (20%).

4. **Adaptive Path Planning** -- Gap skills are placed into a domain-specific prerequisite DAG (directed acyclic graph) built with NetworkX. The algorithm expands each gap by finding all missing ancestor prerequisites, removes skills the candidate already has, and applies topological sort to produce a valid learning order. Each skill is then matched to the best course module from the catalog using embedding similarity.

5. **RAG Grounding and Reasoning** -- A FAISS-indexed vector search retrieves relevant catalog modules as LLM context, ensuring recommendations reference only verified content. A hallucination guard validates that every cited module ID exists in the catalog. Each module in the final pathway includes a structured reasoning trace explaining why it was selected.

---

## Tech Stack

| Layer | Technology |
|---|---|
| LLM | Llama 3 (Ollama) or OpenAI GPT-3.5 |
| Embeddings | `all-MiniLM-L6-v2` (SBERT) |
| Vector Store | FAISS |
| Backend | FastAPI, NetworkX, Pydantic |
| Frontend | React, Tailwind CSS, Vite |
| Containerisation | Docker, Docker Compose |

---

## Dependencies

### Python (Backend)

| Package | Purpose |
|---|---|
| fastapi | Web framework for API endpoints |
| uvicorn | ASGI server |
| python-multipart | File upload handling |
| python-dotenv | Environment variable management |
| sentence-transformers | Skill embedding and similarity matching |
| faiss-cpu | Vector search for RAG retrieval |
| ollama | Local LLM client (Llama 3) |
| PyMuPDF | PDF text extraction |
| python-docx | DOCX text extraction |
| networkx | Skill prerequisite graph (DAG) |
| pydantic | Data validation and schemas |
| numpy | Numerical operations |
| pandas | Data processing |
| pytest | Test framework |
| httpx | Async HTTP client for testing |

### Frontend

| Package | Purpose |
|---|---|
| react | UI framework |
| react-dom | React DOM rendering |
| lucide-react | Icon library |
| framer-motion | Animations and transitions |
| tailwindcss | Utility-first CSS framework |
| vite | Build tool and dev server |

---

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- [Ollama](https://ollama.ai) (for local LLM)

### Option 1 -- Docker (recommended)

```bash
git clone https://github.com/ShreyashChaurasia/AI-Adaptive_Onboarding_Engine.git
cd AI-Adaptive_Onboarding_Engine

cp .env.example .env
docker compose up --build
```

- Backend: `http://localhost:8000`
- Frontend: `http://localhost:3001`

### Option 2 -- Local Development

```bash
git clone https://github.com/ShreyashChaurasia/AI-Adaptive_Onboarding_Engine.git
cd AI-Adaptive_Onboarding_Engine

# Backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python scripts/build_onet_skills.py
ollama pull llama3
uvicorn app.main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

### Environment Variables

Copy `.env.example` to `.env` and configure:

```env
LLM_PROVIDER=ollama          # or: openai
LLM_MODEL=llama3             # or: gpt-3.5-turbo
OPENAI_API_KEY=sk-...        # only if using openai
SIMILARITY_THRESHOLD=0.75
HALLUCINATION_GUARD=true
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/api/parse` | Parse resume + JD, return structured profiles |
| `POST` | `/api/gap-analysis` | Detect and rank skill gaps |
| `POST` | `/api/learning-path` | Full pipeline: gaps, pathway, and reasoning traces |
| `GET` | `/api/catalog-summary` | Course catalog overview |

All `POST` endpoints accept `multipart/form-data` with `resume` and `jd` file fields (PDF, DOCX, or TXT).

---

## Project Structure

```
app/
  parser/             Resume and JD extraction (LLM-based)
  normaliser/         Skill taxonomy mapping (O*NET + embeddings)
  gap_engine/         Embedding similarity + priority ranking
  path_planner/       Skill graph DAG + topological sort
  llm_layer/          RAG grounding, reasoning traces, hallucination guard
  api/                FastAPI route handlers

frontend/src/
  components/         UploadPanel, GapAnalysis, PathwayTimeline, ReasoningPanel

data/
  catalog.json        Course module catalog (ground truth)
  onet/skills.csv     Canonical skill taxonomy
```

---

## Testing

```bash
pytest -m "not llm"          # without a running LLM
pytest                       # full suite (requires Ollama + llama3)
```

---

## Datasets

| Dataset | Source |
|---|---|
| O\*NET 30.1 | [onetcenter.org](https://www.onetcenter.org/db_releases.html) |
| Resume Dataset | [Kaggle](https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset) |
| Job Descriptions | [Kaggle](https://www.kaggle.com/datasets/kshitizregmi/jobs-and-job-description) |

See `docs/data_sources.md` for full provenance details.

---

## License

Built for the ARTPARK CodeForge Hackathon. All models and datasets are used under their respective open-source licenses.
