# AIVORA

**Academic Full-Stack & Machine Learning Project**

Developed as part of my engineering studies, AIVORA is a local workbench for tabular machine learning. Upload a CSV, compare classification or regression models, and test the selected pipeline through a prediction API.

![AIVORA homepage with the model runner and API testing entry points](docs/screenshots/01-homepage.png)

## Problem and goal

Moving from a CSV experiment to a reusable prediction API often means stitching together data validation, training, preprocessing, and serving code. AIVORA brings those steps into one workflow and keeps the model, feature schema, and preprocessing together across training and inference.

## What it does

- Validates uploaded CSVs and previews row counts and column names before training.
- Trains and compares multiple scikit-learn estimators for classification or regression. Ranks them by holdout accuracy or mean squared error, respectively.
- Saves preprocessing and the fitted estimator together. The pipeline handles missing feature values and categories unseen during training.
- Runs direct predictions through FastAPI and supports single and batch predictions for saved APIs. Generates a standalone Flask service for a selected artifact.
- Stores model and API metadata and records prediction counts and timings in a local dashboard.

## Architecture and stack

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Web | Next.js, React, TypeScript | Dashboard, training wizard, and prediction forms |
| API | FastAPI, SQLAlchemy, MySQL | Input validation, workflow endpoints, metadata, and usage logs |
| ML | pandas, scikit-learn, joblib | CSV parsing, preprocessing, model comparison, and artifact persistence |
| Generated service | Flask | Standalone HTTP inference for a pinned pipeline |

The browser calls FastAPI. FastAPI stores metadata and usage logs in MySQL and keeps uploaded CSVs, trained pipelines, manifests, and generated Python files on disk under `backend/`. The generated Flask service loads the selected pipeline directly. Preserve the database and runtime directories together when moving an installation.

## User workflow

1. Create a model from **Runner Model** and upload a CSV.
2. Review the dataset, choose classification or regression, and select feature columns and one target.
3. Train the candidates and compare their holdout metrics.
4. Generate an API for the selected model. Open **Test API**, enter feature values, and run a prediction.

## Screenshots

All captures use the running application with the included synthetic dataset.

| Dataset upload | Dataset analysis |
| --- | --- |
| ![Training data upload with demo.csv selected](docs/screenshots/02-dataset-upload.png) | ![Dataset analysis showing row and column counts and feature names](docs/screenshots/03-dataset-analysis.png) |
| The runner accepts the demo CSV. | The analysis step previews the dataset before feature selection. |

| Model training | Algorithm comparison |
| --- | --- |
| ![Training screen for the regression run](docs/screenshots/04-model-training.png) | ![Training results showing candidate regressors and holdout metrics](docs/screenshots/05-algorithm-comparison.png) |
| The runner shows progress while awaiting the training response. | Holdout metrics explain the selection on the synthetic data. |

| API generation | Prediction |
| --- | --- |
| ![Confirmation that the Flask prediction API was generated](docs/screenshots/06-api-generation.png) | ![API test form with a successful prediction for synthetic input](docs/screenshots/07-api-prediction.png) |
| The selected artifact becomes a saved API and a Flask file. | The application tests the saved API through FastAPI. |

## Run locally

Use **Python 3.12**, **Node.js 24** with npm, and **MySQL**. Create a dedicated MySQL database and local account first. The account needs read and write access to AIVORA's tables and permission to create missing tables on startup.

### Backend

In PowerShell, from the repository root:

```powershell
cd backend
python --version
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Confirm that `python --version` reports Python 3.12. Edit the private `backend/.env` with your local database configuration.

| Variable | Purpose |
| --- | --- |
| `DB_HOST`, `DB_PORT` | MySQL address, typically `127.0.0.1:3306` |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Local account credentials and the existing database name |
| `CORS_ORIGINS` | Comma-separated browser origins. Defaults include localhost and 127.0.0.1 on port 3000. |
| `NEXT_PUBLIC_API_URL` | Optional public API base in `frontend/.env.local`, including `/api` and without a trailing slash. Default: `http://127.0.0.1:8000/api`. |

```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The backend provides `/healthz` and interactive API documentation at `/docs`. On macOS or Linux, use `python3.12 -m venv venv`, `./venv/bin/python`, and `cp`.

### Frontend

In a separate terminal, from the repository root:

```console
cd frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To reproduce the demo, upload [demo.csv](backend/data/demo.csv), select **regression**, choose `temperature` and `shift` as features and `units` as the target, then generate an API. Try `temperature=24` and `shift=morning` in the test form.

To run the generated Flask service separately, execute its Python file from `backend/generated_apis` using the backend virtual environment. The service listens on `127.0.0.1:5000` and exposes `/health`, `/info`, and `/predict`. Its model artifact must remain accessible.

## Tests and checks

Run `python -m unittest discover -s tests -v` from `backend` with its virtual environment active. The integration tests start FastAPI with isolated SQLite and temporary artifacts. They cover CSV validation, training, direct and batch prediction, generated Flask inference, and access checks.

From `frontend`, run `npm run typecheck` and `npm run build`. The [GitHub Actions workflow](.github/workflows/checks.yml) defines the backend and frontend checks.

## Technical skills demonstrated

- **Full-stack development** ? Built a typed Next.js and React workflow that connects CSV upload, training, and prediction to FastAPI.
- **Backend engineering and API design** ? Implemented request validation, SQLAlchemy persistence with MySQL, and single and batch prediction endpoints.
- **Applied machine learning** ? Compared scikit-learn estimators on a reproducible holdout split and saved preprocessing with the fitted model for inference.
- **Software architecture and testing** ? Separated the browser workflow, API, and model artifacts, then exercised the core workflow with isolated integration tests.

## Engineering decisions

- **Preprocessing at inference.** Split the dataset before fitting transformations, then serialize the fitted preprocessing and estimator as one pipeline. Training and serving use the same transformations.
- **Persistence across restarts.** Store model metadata in SQL and keep artifacts on disk. Each new API pins its model artifact and input schema, so retraining does not change an existing API's inputs.
- **Bounded inputs and file generation.** Validate CSV size and shape on the server, write uploads only after validation, sanitize generated filenames, and keep generated services bound to loopback with debug disabled.

## Limitations and next steps

- Designed for local academic use and demonstration. A shared deployment would need authentication, tenant isolation, and resource quotas.
- Supports one target column and UTF-8 CSVs up to 10 MiB, 50,000 rows, and 100 columns. Training runs synchronously. Background jobs would help with larger workloads.
- Holdout results describe the current dataset and split. The regression screen currently formats MSE and MAE as percentages. Use the raw values returned by the API when interpreting those metrics. Use cross-validation or independent data for stronger evaluation, and retrain older artifacts when their schemas or preprocessing are incompatible.
- Only load joblib artifacts from storage you control. The automated suite uses SQLite, so verify MySQL connectivity and permissions on the target installation.
