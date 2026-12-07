"""
Train custom ML models on the Kaggle synthetic-resume dataset.

Trains three models:
1. Role classifier   — TF-IDF + Logistic Regression (51 roles)
2. Level classifier  — TF-IDF + Logistic Regression (junior/mid-level/senior)
3. Skill vocabulary  — compiled from dataset + curated tech dictionary

Saves all three to models/ as joblib files.

Usage:
    cd mini-services/resume-model
    python3 app/train.py
"""
import os
import re
import json
import joblib
from pathlib import Path
from collections import Counter

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, accuracy_score

# ---------- Config ----------
DATASET_DIR = Path("/home/z/.cache/kagglehub/datasets/xezeorg/synthetic-resume/versions/1/synthetic-resumes")
MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
MODELS_DIR.mkdir(parents=True, exist_ok=True)

FILENAME_RE = re.compile(r"synthetic_(.+)_(junior|mid-level|senior|staff-lead|principal-director)_(\d+)\.txt")

# Curated tech skill dictionary (used to extract skills from any resume text).
# Built from common industry skills; supplemented by skills mined from the dataset.
SKILL_DICTIONARY = [
    # Languages
    "Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "Go", "Rust", "Ruby", "PHP",
    "Swift", "Kotlin", "Scala", "R", "MATLAB", "Perl", "Dart", "Elixir", "Clojure", "Haskell",
    "SQL", "PL/SQL", "Bash", "PowerShell", "Lua", "Objective-C", "VBA", "Groovy",
    # Frontend
    "React", "Next.js", "Vue", "Vue.js", "Nuxt", "Angular", "Svelte", "SvelteKit",
    "Redux", "MobX", "Zustand", "Ember", "Backbone", "jQuery", "HTML", "HTML5", "CSS", "CSS3",
    "Tailwind CSS", "Bootstrap", "Material UI", "Chakra UI", "Sass", "SCSS", "Less",
    "Webpack", "Vite", "Rollup", "Parcel", "Babel", "ESLint", "Prettier",
    # Backend
    "Node.js", "Express", "NestJS", "Fastify", "Koa", "Django", "Flask", "FastAPI",
    "Spring Boot", "Spring", "Hibernate", "JUnit", "Maven", "Gradle",
    "Rails", "Sinatra", "Laravel", "Symfony", "CodeIgniter", "CakePHP",
    "ASP.NET", ".NET Core", "ASP.NET MVC", "Entity Framework",
    "Gin", "Echo", "Fiber", "Actix", "Rocket",
    # Mobile
    "Flutter", "React Native", "Ionic", "Xamarin", "NativeScript",
    "Android", "iOS", "SwiftUI", "Jetpack Compose", "UIKit",
    # Data / ML
    "Machine Learning", "Deep Learning", "NLP", "Computer Vision", "Reinforcement Learning",
    "TensorFlow", "PyTorch", "Keras", "scikit-learn", "Pandas", "NumPy", "SciPy",
    "Matplotlib", "Seaborn", "Plotly", "Bokeh", "Dash",
    "XGBoost", "LightGBM", "CatBoost", "spaCy", "NLTK", "Hugging Face", "Transformers",
    "OpenCV", "PIL", "scikit-image", "TensorBoard", "MLflow", "Kubeflow", "Airflow",
    "Spark", "PySpark", "Databricks", "Hadoop", "Hive", "Presto", "Trino", "Dask",
    # Cloud / DevOps
    "AWS", "Azure", "GCP", "Google Cloud", "Firebase", "Vercel", "Netlify", "Heroku",
    "Docker", "Kubernetes", "K8s", "Helm", "Istio", "Terraform", "Ansible", "Puppet", "Chef",
    "Jenkins", "GitLab CI", "GitHub Actions", "CircleCI", "Travis CI", "Bamboo", "TeamCity",
    "ArgoCD", "Spinnaker", "Prometheus", "Grafana", "Datadog", "New Relic", "Splunk",
    "Linux", "Unix", "Bash", "Shell", "Nginx", "Apache", "HAProxy", "Consul", "Vault",
    # Databases
    "PostgreSQL", "MySQL", "MongoDB", "Redis", "Cassandra", "DynamoDB", "Firestore",
    "Elasticsearch", "Neo4j", "SQLite", "Oracle", "SQL Server", "MariaDB", "CouchDB",
    "InfluxDB", "TimescaleDB", "Snowflake", "BigQuery", "Redshift", "Databricks SQL",
    # Messaging / Streaming
    "Kafka", "RabbitMQ", "ActiveMQ", "Pulsar", "NATS", "Redis Pub/Sub", "Celery", "Sidekiq",
    # Testing
    "JUnit", "TestNG", "Mockito", "PyTest", "pytest", "Unittest", "Jest", "Vitest",
    "Mocha", "Chai", "Sinon", "Cypress", "Playwright", "Selenium", "Appium", "Detox",
    "Robot Framework", "Cucumber", "Allure", "TestCafe", "Testing Library",
    # Security
    "OWASP", "Burp Suite", "Metasploit", "Nmap", "Wireshark", "Nessus", "Snort",
    "Penetration Testing", "Vulnerability Assessment", "SIEM", "SOAR", "IAM",
    # Tools / Other
    "Git", "GitHub", "GitLab", "Bitbucket", "Jira", "Confluence", "Slack", "Notion",
    "Figma", "Sketch", "Adobe XD", "Photoshop", "Illustrator", "InDesign",
    "REST", "GraphQL", "gRPC", "WebSocket", "SOAP", "Microservices", "SOA",
    "Agile", "Scrum", "Kanban", "SAFe", "TDD", "BDD", "CI/CD", "DevOps", "SRE",
    # Blockchain / Web3
    "Solidity", "Web3.js", "Ethers.js", "Hardhat", "Truffle", "Ganache", "IPFS",
    "Smart Contracts", "Ethereum", "Polygon", "Solana",
    # IoT / Embedded
    "Arduino", "Raspberry Pi", "ESP32", "MQTT", "Embedded C", "RTOS", "FreeRTOS",
    # Game dev
    "Unity", "Unreal Engine", "Godot", "Cocos2d", "Phaser", "DirectX", "OpenGL", "Vulkan",
]


def load_dataset():
    """Load all resumes from the dataset, parsing role + level from filename."""
    rows = []
    for fname in os.listdir(DATASET_DIR):
        m = FILENAME_RE.match(fname)
        if not m:
            continue
        role = m.group(1).replace("_", " ")
        level = m.group(2)
        # Normalize staff-lead/principal-director to senior for the 3-class model
        level_norm = "senior" if level in ("staff-lead", "principal-director") else level
        with open(os.path.join(DATASET_DIR, fname), "r", encoding="utf-8", errors="ignore") as f:
            text = f.read()
        rows.append({
            "filename": fname,
            "text": text,
            "role": role,
            "level": level_norm,
            "level_raw": level,
        })
    return pd.DataFrame(rows)


def build_skill_vocabulary(df):
    """Compile skill vocabulary: curated dictionary + skills mined from SKILLS sections."""
    vocab = set(SKILL_DICTIONARY)

    # Mine skills from SKILLS sections of all resumes
    skills_section_re = re.compile(r"SKILLS\s*\n(.+?)(?=\n[A-Z][A-Z /&]+\n|\Z)", re.DOTALL)
    line_split_re = re.compile(r"[\n,;•|\u2022]")

    mined_counter = Counter()
    for text in df["text"]:
        m = skills_section_re.search(text)
        if not m:
            continue
        skills_text = m.group(1)
        # Split by lines/commas and clean
        for raw in line_split_re.split(skills_text):
            raw = raw.strip(" -*:\t")
            if not raw or len(raw) > 60:
                continue
            # Take the part after a colon (e.g., "Languages: Python, Java")
            if ":" in raw:
                raw = raw.split(":", 1)[1].strip()
            # Split again by comma if we hit a "label: a, b, c" pattern
            for piece in re.split(r"[,/]", raw):
                piece = piece.strip(" -*:\t")
                if 2 <= len(piece) <= 50 and not piece[0].isdigit():
                    mined_counter[piece] += 1

    # Add mined skills that appear in >= 50 resumes (likely real skill names)
    for skill, count in mined_counter.most_common():
        if count >= 50:
            vocab.add(skill)
        else:
            break

    # Build case-insensitive lookup map (lowercase -> original canonical form)
    # Prefer the curated dictionary's casing
    canonical = {}
    for skill in SKILL_DICTIONARY:
        canonical[skill.lower()] = skill
    for skill in vocab:
        if skill.lower() not in canonical:
            canonical[skill.lower()] = skill

    return sorted(vocab, key=lambda s: (-len(s), s)), canonical  # longest first for regex


def extract_skills(text, skill_list):
    """Extract skills from text using word-boundary regex matching."""
    found = []
    found_lower = set()
    for skill in skill_list:
        # Build a regex that matches the skill as a whole word/phrase
        # Escape special characters
        escaped = re.escape(skill)
        # Allow common separators
        pattern = r"(?<![A-Za-z0-9+#.])" + escaped + r"(?![A-Za-z0-9+#.])"
        if re.search(pattern, text, re.IGNORECASE):
            if skill.lower() not in found_lower:
                found.append(skill)
                found_lower.add(skill.lower())
    return found


def extract_sections(text):
    """Extract common resume sections by header detection."""
    sections = {"summary": "", "experience": "", "education": "", "skills": "", "projects": "", "certifications": ""}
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


def extract_contact(text):
    """Extract email, phone, name (first non-empty line)."""
    email_re = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
    phone_re = re.compile(r"(\+?\d[\d\s\-().]{8,}\d)")
    email = email_re.search(text)
    phone = phone_re.search(text)
    # Name = first non-empty line that isn't contact info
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


def extract_education(text):
    """Extract education entries (degree + institution heuristic)."""
    edu = []
    # Look for common degree patterns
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


def train_role_classifier(df):
    """Train a TF-IDF + Logistic Regression pipeline to predict job role from resume text."""
    print(f"\n[1/3] Training role classifier on {len(df)} resumes, {df['role'].nunique()} classes...")
    X_train, X_test, y_train, y_test = train_test_split(
        df["text"], df["role"], test_size=0.2, random_state=42, stratify=df["role"]
    )
    pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(
            max_features=30000,
            ngram_range=(1, 2),
            min_df=3,
            max_df=0.85,
            sublinear_tf=True,
            stop_words="english",
        )),
        ("clf", LogisticRegression(
            max_iter=2000,
            C=5.0,
            class_weight="balanced",
            solver="liblinear",
        )),
    ])
    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"  Role classifier accuracy: {acc:.4f}")
    print(classification_report(y_test, y_pred, target_names=pipeline.classes_, zero_division=0)[:1500])
    return pipeline, acc


def train_level_classifier(df):
    """Train a TF-IDF + Logistic Regression pipeline to predict experience level."""
    print(f"\n[2/3] Training level classifier on {len(df)} resumes, {df['level'].nunique()} classes...")
    X_train, X_test, y_train, y_test = train_test_split(
        df["text"], df["level"], test_size=0.2, random_state=42, stratify=df["level"]
    )
    pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(
            max_features=10000,
            ngram_range=(1, 2),
            min_df=5,
            max_df=0.85,
            sublinear_tf=True,
            stop_words="english",
        )),
        ("clf", LogisticRegression(
            max_iter=1000,
            C=3.0,
            class_weight="balanced",
        )),
    ])
    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"  Level classifier accuracy: {acc:.4f}")
    print(classification_report(y_test, y_pred, zero_division=0))
    return pipeline, acc


def main():
    print("=" * 70)
    print("AcademiaConnect AI — Custom Resume Model Training")
    print("=" * 70)

    # 1. Load dataset
    print(f"\nLoading dataset from {DATASET_DIR}...")
    df = load_dataset()
    print(f"Loaded {len(df)} resumes.")
    print(f"Roles: {df['role'].nunique()}, Levels: {df['level'].nunique()}")

    # 2. Build skill vocabulary
    print("\n[0/3] Building skill vocabulary...")
    skill_vocab, canonical_map = build_skill_vocabulary(df)
    print(f"  Skill vocabulary size: {len(skill_vocab)}")

    # 3. Train classifiers
    role_clf, role_acc = train_role_classifier(df)
    level_clf, level_acc = train_level_classifier(df)

    # 4. Save all artifacts
    print(f"\n[3/3] Saving models to {MODELS_DIR}/...")
    joblib.dump(role_clf, MODELS_DIR / "role_classifier.joblib")
    joblib.dump(level_clf, MODELS_DIR / "level_classifier.joblib")
    joblib.dump(skill_vocab, MODELS_DIR / "skill_vocabulary.joblib")
    joblib.dump(canonical_map, MODELS_DIR / "skill_canonical_map.joblib")

    # Save metadata
    metadata = {
        "dataset": "xezeorg/synthetic-resume (Kaggle)",
        "dataset_size": len(df),
        "num_roles": int(df["role"].nunique()),
        "num_levels": int(df["level"].nunique()),
        "roles": sorted(df["role"].unique().tolist()),
        "levels": sorted(df["level"].unique().tolist()),
        "skill_vocab_size": len(skill_vocab),
        "role_classifier_accuracy": float(role_acc),
        "level_classifier_accuracy": float(level_acc),
        "model_type": "TF-IDF + Logistic Regression",
    }
    with open(MODELS_DIR / "metadata.json", "w") as f:
        json.dump(metadata, f, indent=2)

    print("\n" + "=" * 70)
    print("TRAINING COMPLETE")
    print("=" * 70)
    print(json.dumps(metadata, indent=2))
    print(f"\nSaved to: {MODELS_DIR}")


if __name__ == "__main__":
    main()
