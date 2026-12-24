# AI-Powered Multi-Disaster Monitoring and Dynamic Resource Allocation System

## Technology Stack

- Frontend: React, TypeScript, Vite, Leaflet
- Backend: Python Flask
- Database: Supabase PostgreSQL
- Authentication: Supabase Auth
- Machine Learning: scikit-learn, XGBoost
- Resource Optimization: PuLP

## Recommended Development Environment

- Python 3.13.7
- Node.js 26.14.0
- npm 12.2.3
- Git
- VS Code

These are the versions used in the integration environment.

## Team Branches

| Member | Branch |
|--------|--------|
| Member 1 | feature/government-frontend |
| Member 2 | feature/community-frontend |
| Member 3 | feature/core-backend |
| Member 4 | feature/ai-integration |

The main branch contains the integrated project.

## Backend Setup

Open a terminal inside the project directory.

    cd backend
    python -m venv .venv

Activate the virtual environment.

macOS/Linux:

    source .venv/bin/activate

Windows PowerShell:

    .venv\Scripts\Activate.ps1

Install dependencies:

    python -m pip install -r requirements.txt

Create a local .env file using .env.example.

Configure SUPABASE_URL and SUPABASE_KEY using the
project's approved Supabase URL and publishable key.

SUPABASE_SECRET_KEY is required only for trusted backend
operations. Obtain authorized configuration from the
backend administrator when necessary.

Start the backend:

    python app.py

Backend URL:

    http://localhost:5001

Health check:

    http://localhost:5001/api/health

## Frontend Setup

Open a separate terminal.

    cd frontend
    npm ci

Create .env.local using .env.example.

Configure the Supabase URL and publishable key.

Keep the following settings:

    VITE_FLASK_API_URL=http://localhost:5001/api
    VITE_USE_LIVE_API=true

Start the frontend:

    npm run dev

Frontend URL:

    http://localhost:3000

## Current Demonstration Scope

- Government authentication and dashboard
- Disaster monitoring
- Affected villages and severity assessment
- Citizen authentication and reporting
- Ground report approval and rejection
- Verified village data and severity updates
- Historical ML analysis

Some modules are still under development.

Historical ML predictions are experimental and must not
automatically modify operational disaster records.

## Development Rules

- Work only on your assigned branch.
- Do not directly modify the main branch.
- Preserve completed modules.
- Do not remove existing Coming Soon pages.
- Do not commit environment files or credentials.
- Never expose Supabase secret keys in the frontend.
- Do not run database-writing test scripts against the
  shared database without team approval.
- Coordinate changes to shared files and database schemas.
- Submit completed changes for integration review.

## Data and Model Artifacts

Raw historical datasets and experimental models are
maintained locally.

Do not redistribute datasets, report records or derived
model artifacts without verifying applicable permissions.

