# Resume Model Service — Custom ML Model API

A Python FastAPI service that hosts a **custom-trained ML model** for resume analysis, built on the Kaggle `xezeorg/synthetic-resume` dataset (11,095 resumes, 51 roles, 3 experience levels).

## Architecture

```
Next.js app (port 3000)
   │
   ├── POST /api/resumes/upload  (file upload + LLM analysis)
   │        │
   │        ├── calls Python model service (port 8001) ──► /analyze
   │        │        │
   │        │        └── returns: predicted_role, role_confidence, role_top3,
   │        │            predicted_level, level_confidence, skills[], sections,
   │            contact, education, years_experience
   │        │
   │        └── calls LLM (z-ai-web-dev-sdk) ──► deep analysis
   │             (improvement suggestions, missing skills, resume score)
   │
   └── merges both outputs → stored in DB + returned to frontend
```

## Models Trained

| Model | Algorithm | Accuracy | Classes |
|---|---|---|---|
| Role classifier | TF-IDF (30K features, 1-2 grams) + Logistic Regression | **91.9%** | 37 job roles |
| Level classifier | TF-IDF (10K features, 1-2 grams) + Logistic Regression | **99.3%** | junior / mid-level / senior |
| Skill extractor | Curated dictionary (364 skills) + regex word-boundary matching | — | 364 skills |

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/` | Health check |
| GET | `/info` | Model metadata (dataset, accuracy, classes) |
| POST | `/analyze` | Full analysis: role + level + skills + sections + contact + education |
| POST | `/skills` | Extract skills only |
| POST | `/classify` | Predict role + level only |

### POST /analyze

**Request:**
```json
{ "text": "Jane Doe\nSoftware Engineer\n..." }
```

**Response:**
```json
{
  "predicted_role": "full stack developer",
  "role_confidence": 0.48,
  "role_top3": [["full stack developer", 0.48], ["backend developer", 0.06], ["react developer", 0.06]],
  "predicted_level": "junior",
  "level_confidence": 0.90,
  "skills": ["JavaScript", "TypeScript", "React", "Tailwind CSS", "PostgreSQL", ...],
  "sections": { "summary": "...", "experience": "...", "education": "...", "skills": "..." },
  "contact": { "name": "Jane Doe", "email": "jane@example.com", "phone": "+91 9876543210" },
  "education": [{ "degree": "Bachelor of Science in Computer Science", "institution": "", "year": "" }],
  "years_experience": 3,
  "model_info": {
    "model_type": "TF-IDF + Logistic Regression",
    "dataset": "xezeorg/synthetic-resume (Kaggle)",
    "dataset_size": 11095,
    "role_accuracy": 0.919,
    "level_accuracy": 0.993
  }
}
```

## Setup

### 1. Install Python dependencies
```bash
pip install kagglehub scikit-learn pandas numpy joblib fastapi uvicorn
```

### 2. Download dataset & train models
```bash
cd mini-services/resume-model
python3 app/train.py
```
This downloads the dataset via `kagglehub` (~11K resumes), trains both classifiers, and saves them to `models/`:
- `role_classifier.joblib` (~50MB)
- `level_classifier.joblib` (~5MB)
- `skill_vocabulary.joblib`
- `skill_canonical_map.joblib`
- `metadata.json`

### 3. Start the service
```bash
cd mini-services/resume-model
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8001
```

### 4. Verify
```bash
curl http://localhost:8001/
# → {"status":"ok","service":"resume-model","version":"1.0.0"}

curl http://localhost:8001/info
# → {"dataset":"xezeorg/synthetic-resume (Kaggle)","role_classifier_accuracy":0.919,...}
```

## Integration with Next.js

The Next.js app calls this service via `src/lib/ai/resume-model-client.ts`:

```typescript
import { callResumeModel } from '@/lib/ai/resume-model-client'

const result = await callResumeModel(resumeText)
if (result.ok) {
  console.log(result.data.predicted_role)     // "full stack developer"
  console.log(result.data.role_confidence)    // 0.48
  console.log(result.data.skills)             // ["JavaScript", "React", ...]
}
```

Both `/api/ai/resume` (paste-text) and `/api/resumes/upload` (file upload) routes call the Python model first, then the LLM, and merge the results. If the Python service is down, the system degrades gracefully to LLM-only.

## File Structure

```
mini-services/resume-model/
├── app/
│   ├── __init__.py
│   ├── main.py          # FastAPI app with /analyze, /skills, /classify, /info endpoints
│   └── train.py         # Training script (downloads dataset, trains, saves models)
├── models/              # Trained model artifacts (created by train.py)
│   ├── role_classifier.joblib
│   ├── level_classifier.joblib
│   ├── skill_vocabulary.joblib
│   ├── skill_canonical_map.joblib
│   └── metadata.json
└── package.json
```
