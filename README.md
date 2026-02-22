# Insurance Bundle Recommender — DataQuest Hackathon

An end-to-end machine learning system that predicts the most suitable insurance coverage bundle for customers based on their profile, policy history, and behavioral features. Built with a trained XGBoost classifier, served via a FastAPI backend, and presented through an interactive Streamlit dashboard with SHAP-powered explainability.

## Architecture

```mermaid
graph LR
    User[Customer Profile] --> Frontend[Streamlit UI]
    Frontend --> API[FastAPI /predict]
    API --> Model[XGBoost Classifier]
    Model --> API
    API --> SHAP[SHAP Explainer]
    SHAP --> API
    API --> Frontend
    Frontend --> Result[Predicted Bundle + Explanation]
```

## Quick Start

```bash
# Clone the repo
git clone https://github.com/Mindctrll/dataquest.git
cd dataquest

# Run with Docker
docker-compose up --build
```

The app will be available at:
- **Streamlit UI**: http://localhost:8501
- **FastAPI Docs**: http://localhost:8000/docs

### Without Docker

```bash
pip install -r requirements.txt

# Start API
uvicorn api.main:app --host 0.0.0.0 --port 8000

# Start Frontend (in another terminal)
streamlit run frontend/app.py
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/predict` | Predict coverage bundle for a single customer |
| `POST` | `/predict/batch` | Predict bundles for multiple customers |
| `POST` | `/explain` | Get SHAP explanation for a prediction |

## Tech Stack

- **Model**: XGBoost (multi-class classification, 10 bundle types)
- **Backend**: FastAPI + Uvicorn
- **Frontend**: Streamlit + Plotly
- **Explainability**: SHAP (TreeExplainer)
- **Deployment**: Docker + Docker Compose
- **CI/CD**: GitHub Actions

## Project Structure

```
├── api/                  # FastAPI backend
├── frontend/             # Streamlit dashboard
├── model/                # Trained model + feature engineering
├── explainability/       # SHAP visualizations
├── reports/              # Technical report
├── notebooks/            # EDA notebooks
├── submission/           # Original Phase I submission
└── .github/workflows/    # CI pipeline
```

## Bundle Types

| ID | Bundle Name |
|----|-------------|
| 0 | Auto Comprehensive |
| 1 | Auto Liability Basic |
| 2 | Basic Health |
| 3 | Family Comprehensive |
| 4 | Health Dental Vision |
| 5 | Home Premium |
| 6 | Home Standard |
| 7 | Premium Health Life |
| 8 | Renter Basic |
| 9 | Renter Premium |

## Team

- **Team Mindctrl** — DataQuest Hackathon 2025
