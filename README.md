# RepoRadar

An AI-powered GitHub Repository Intelligence Platform that helps developers understand large and complex codebases quickly.

## Overview

RepoRadar transforms overwhelming GitHub repositories into clear, navigable architectural insights. It combines a React + TypeScript + Vite frontend with a FastAPI backend to analyze repository structure, detect languages, visualize architecture, and power AI-driven code exploration.

## Project Structure

```text
RepoRadar-Rebuild/
├── frontend/          # React + TypeScript + Vite + Tailwind CSS application
├── backend/           # Python + FastAPI REST API service
├── documentation/     # Architecture and technical documentation
├── .gitignore
└── README.md
```

## Tech Stack

### Frontend
- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- *(Planned for later phases: GSAP + ScrollTrigger, Three.js, React Flow)*

### Backend
- Python 3.12+
- FastAPI + Uvicorn
- Pydantic Settings
- *(Planned for later phases: GitHub REST API client, Gemini API integration)*

## Getting Started (Phase 1 Foundation)

### Prerequisites
- Node.js 20+ (with `npm`)
- Python 3.11+

### Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

Health check endpoint:
- `GET http://localhost:8000/api/v1/health`

### Frontend Setup

```powershell
cd frontend
npm.cmd install
copy .env.example .env
npm.cmd run dev
```

Frontend dev server runs at `http://localhost:5173`.

## Development Phases

- **Phase 1 (Current):** Project architecture, clean folder structure, React/Vite/Tailwind foundation, FastAPI foundation, health-check endpoint, and environment configuration.
- **Phase 2+ (Planned):** Cinematic scroll-driven landing experience, GitHub repository ingestion, architecture graph visualization, and Gemini AI analysis.
