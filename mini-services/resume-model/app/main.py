"""
FastAPI service exposing the custom-trained resume analysis model.

Endpoints:
    GET  /           — health check
    GET  /info       — model metadata
    POST /analyze    — analyze resume text → { role, level, skills, sections, contact, education }

Runs on port 8001. Started by the Next.js app via `bun run dev` in the
mini-services/resume-model directory.
"""
import os
import re
import json
import joblib
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# ---------- Paths ----------
MODELS_DIR = Path(__file__).resolve().parent.parent / "models"

# ---------- Lazy model loading ----------
_role_clf = None
_level_clf = None
_skill_vocab = None
_canonical_map = None
_metadata = None


def get_models():
    global _role_clf, _level_clf, _skill_vocab, _canonical_map, _metadata
    if _role_clf is None:
        if not MODELS_DIR.exists():
            raise RuntimeError(f"Models directory not found at {MODELS_DIR}. Run `python3 app/train.py` first.")
        _role_clf = joblib.load(MODELS_DIR / "role_classifier.joblib")
        _level_clf = joblib.load(MODELS_DIR / "level_classifier.joblib")
        _skill_vocab = joblib.load(MODELS_DIR / "skill_vocabulary.joblib")
        _canonical_map = joblib.load(MODELS_DIR / "skill_canonical_map.joblib")
        with open(MODELS_DIR / "metadata.json") as f:
            _metadata = json.load(f)
    return _role_clf, _level_clf, _skill_vocab, _canonical_map, _metadata


# ---------- FastAPI app ----------
app = FastAPI(
    title="AcademiaConnect Resume Model API",
    description="Custom ML model trained on the Kaggle synthetic-resume dataset (11K resumes, 37 roles, 3 levels).",
    version="1.0.0",
)

# CORS — allow the Next.js app to call this service
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to the Next.js origin
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Request / response schemas ----------
class AnalyzeRequest(BaseModel):
    text: str = Field(..., description="Plain-text resume content", min_length=20, max_length=50000)


class SkillHit(BaseModel):
    name: str
    category: str | None = None


class AnalyzeResponse(BaseModel):
    predicted_role: str
    role_confidence: float
    role_top3: list[tuple[str, float]]
    predicted_level: str
    level_confidence: float
    skills: list[str]
    sections: dict[str, str]
    contact: dict[str, str]
    education: list[dict[str, str]]
    years_experience: int
    model_info: dict[str, Any]


# ---------- Extraction helpers (mirrors train.py) ----------
SKILL_CATEGORIES = {
    "Languages": ["Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "Go", "Rust", "Ruby", "PHP",
                  "Swift", "Kotlin", "Scala", "R", "SQL", "Bash", "Dart", "HTML", "CSS", "C"],
    "Frontend": ["React", "Next.js", "Vue", "Vue.js", "Angular", "Svelte", "Redux", "Tailwind CSS",
                 "Bootstrap", "Sass", "SCSS", "Webpack", "Vite", "jQuery"],
    "Backend": ["Node.js", "Express", "NestJS", "Django", "Flask", "FastAPI", "Spring Boot", "Rails",
                "Laravel", "ASP.NET", ".NET Core", "Gin", "Echo"],
    "Mobile": ["Flutter", "React Native", "Ionic", "Android", "iOS", "SwiftUI"],
    "Data/ML": ["Machine Learning", "Deep Learning", "NLP", "Computer Vision", "TensorFlow", "PyTorch",
                "Keras", "scikit-learn", "Pandas", "NumPy", "XGBoost", "Spark", "PySpark"],
    "Cloud/DevOps": ["AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "Jenkins", "CI/CD",
                     "Ansible", "Prometheus", "Grafana", "Linux", "Nginx"],
    "Database": ["PostgreSQL", "MySQL", "MongoDB", "Redis", "Cassandra", "DynamoDB", "Elasticsearch",
                 "Neo4j", "SQLite", "Oracle", "Snowflake", "BigQuery"],
    "Testing": ["JUnit", "pytest", "Jest", "Mocha", "Cypress", "Playwright", "Selenium", "Cucumber"],
    "Tools": ["Git", "GitHub", "GitLab", "Jira", "Confluence", "Figma", "REST", "GraphQL"],
}


def categorize_skill(skill_name: str) -> str | None:
    for category, skills in SKILL_CATEGORIES.items():
        if skill_name in skills:
            return category
    return None


def extract_skills(text: str, skill_list: list[str]) -> list[dict[str, Any]]:
    """Extract skills from text using word-boundary regex matching."""
    found = []
    found_lower = set()
    for skill in skill_list:
        escaped = re.escape(skill)
        pattern = r"(?<![A-Za-z0-9+#.])" + escaped + r"(?![A-Za-z0-9+#.])"
        if re.search(pattern, text, re.IGNORECASE):
            if skill.lower() not in found_lower:
                found.append({"name": skill, "category": categorize_skill(skill)})
                found_lower.add(skill.lower())
    return found


def extract_sections(text: str) -> dict[str, str]:
    """Extract common resume sections by header detection."""
    sections = {
        "summary": "", "experience": "", "education": "",
        "skills": "", "projects": "", "certifications": "",
    }
    section_re = re.compile(r"\n([A-Z][A-Z /&]+)\n", re.DOTALL)
    matches = list(section_re.finditer(text))
    for i, m in enumerate(matches):
        header = m.group(1).strip().lower()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        body = text[start:end].strip()
        if "summary" in header or "profile" in header or "objective" in header:
            sections["summary"] = body
        elif "experience" in header or "employment" in header or "work history" in header:
            sections["experience"] = body
        elif "education" in header:
            sections["education"] = body
        elif "skill" in header:
            sections["skills"] = body
        elif "project" in header:
            sections["projects"] = body
        elif "certif" in header:
            sections["certifications"] = body
    return sections


def extract_contact(text: str) -> dict[str, str]:
    email_re = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
    phone_re = re.compile(r"(\+?\d[\d\s\-().]{8,}\d)")
    email = email_re.search(text)
    phone = phone_re.search(text)
    name = ""
    for line in text.split("\n"):
        line = line.strip()
        if not line:
            continue
        if email and email.group(0) in line:
            continue
        if phone and phone.group(0) in line:
            continue
        if "|" in line or "@" in line or "linkedin" in line.lower() or "github" in line.lower():
            continue
        if len(line) > 60:
            continue
        name = line
        break
    return {
        "name": name,
        "email": email.group(0) if email else "",
        "phone": phone.group(0) if phone else "",
    }


def extract_education(text: str) -> list[dict[str, str]]:
    edu = []
    degree_re = re.compile(
        r"(Bachelor(?:'s)?(?:\s+of\s+(?:Science|Arts|Engineering|Technology))?|"
        r"Master(?:'s)?(?:\s+of\s+(?:Science|Arts|Engineering|Technology|Business Administration))?|"
        r"MBA|Ph\.?D\.?|B\.?Tech\.?|M\.?Tech\.?|B\.E\.|M\.E\.|B\.S\.|M\.S\.|"
        r"Associate(?:'s)?(?:\s+of\s+(?:Science|Arts))?)"
        r"([^|\n]*?)(?:\||\n|$)",
        re.IGNORECASE,
    )
    for m in degree_re.finditer(text):
        degree = m.group(0).strip().rstrip("|\n ").strip()
        if degree and degree not in [e.get("degree", "") for e in edu]:
            edu.append({"degree": degree[:120], "institution": "", "year": ""})
    return edu[:5]


def estimate_years_experience(text: str) -> int:
    """Heuristic: scan for 'X years' patterns and take the max."""
    years_re = re.compile(r"(\d{1,2})\+?\s*(?:years|yrs)\s*(?:of)?\s*experience", re.IGNORECASE)
    matches = years_re.findall(text)
    if matches:
        return max(int(y) for y in matches if int(y) <= 40)
    # Fallback: count distinct job entries (heuristic)
    job_re = re.compile(r"\b(?:at|@)\s+[A-Z][a-zA-Z& ]{2,40}", re.IGNORECASE)
    return min(len(job_re.findall(text)) // 2, 15)


# ---------- Endpoints ----------
@app.get("/")
def health():
    return {"status": "ok", "service": "resume-model", "version": "1.0.0"}


@app.get("/info")
def info():
    try:
        _, _, _, _, meta = get_models()
        return meta
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest):
    try:
        role_clf, level_clf, skill_vocab, _, meta = get_models()
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

    text = req.text

    # 1. Predict role + top-3 with confidence
    role_proba = role_clf.predict_proba([text])[0]
    top3_idx = role_proba.argsort()[::-1][:3]
    role_top3 = [(role_clf.classes_[i], float(role_proba[i])) for i in top3_idx]
    predicted_role = role_clf.classes_[top3_idx[0]]
    role_confidence = float(role_proba[top3_idx[0]])

    # 2. Predict level
    level_proba = level_clf.predict_proba([text])[0]
    predicted_level = level_clf.classes_[level_proba.argmax()]
    level_confidence = float(level_proba.max())

    # 3. Extract skills
    skills_raw = extract_skills(text, skill_vocab)
    skills_out = [s["name"] for s in skills_raw]

    # 4. Extract sections, contact, education
    sections = extract_sections(text)
    contact = extract_contact(text)
    education = extract_education(text)

    # 5. Estimate years of experience
    years_exp = estimate_years_experience(text)

    return AnalyzeResponse(
        predicted_role=predicted_role,
        role_confidence=role_confidence,
        role_top3=role_top3,
        predicted_level=predicted_level,
        level_confidence=level_confidence,
        skills=skills_out,
        sections=sections,
        contact=contact,
        education=education,
        years_experience=years_exp,
        model_info={
            "model_type": meta["model_type"],
            "dataset": meta["dataset"],
            "dataset_size": meta["dataset_size"],
            "role_accuracy": meta["role_classifier_accuracy"],
            "level_accuracy": meta["level_classifier_accuracy"],
        },
    )


@app.post("/skills")
def extract_skills_endpoint(req: AnalyzeRequest):
    """Convenience endpoint: return only the extracted skills."""
    try:
        _, _, skill_vocab, _, _ = get_models()
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    return {"skills": extract_skills(req.text, skill_vocab)}


@app.post("/classify")
def classify_endpoint(req: AnalyzeRequest):
    """Convenience endpoint: return only the role + level prediction."""
    try:
        role_clf, level_clf, _, _, _ = get_models()
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    role_proba = role_clf.predict_proba([req.text])[0]
    top3_idx = role_proba.argsort()[::-1][:3]
    level_proba = level_clf.predict_proba([req.text])[0]
    return {
        "predicted_role": role_clf.classes_[top3_idx[0]],
        "role_confidence": float(role_proba[top3_idx[0]]),
        "role_top3": [(role_clf.classes_[i], float(role_proba[i])) for i in top3_idx],
        "predicted_level": level_clf.classes_[level_proba.argmax()],
        "level_confidence": float(level_proba.max()),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
