<div align="center">
  <img src="frontend/src/assets/reporadar-logo.png" width="96" alt="">
  <h1>RepoRadar</h1>
  <p><strong>Understand a GitHub repository before you clone it.</strong></p>
  <p>
    <a href="https://reporadar-pied.vercel.app/"><strong>Open live demo</strong></a>
    &nbsp; · &nbsp; <a href="#run-locally">Quick start</a>
    &nbsp; · &nbsp; <a href="documentation/architecture.md">Architecture</a>
  </p>
  <p>
    <img alt="React 19" src="https://img.shields.io/badge/React_19-251A34?style=flat-square&logo=react&logoColor=FFACD5">
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-251A34?style=flat-square&logo=typescript&logoColor=D7BAFF">
    <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-251A34?style=flat-square&logo=fastapi&logoColor=FFACD5">
    <img alt="Gemini" src="https://img.shields.io/badge/Gemini-251A34?style=flat-square&logo=googlegemini&logoColor=D7BAFF">
  </p>
</div>

[![RepoRadar’s scroll-driven opening scene](documentation/screenshots/landing-hero.png)](https://reporadar-pied.vercel.app/)

## Explore a repository in a minute

Open [the analyzer](https://reporadar-pied.vercel.app/#scene-5), enter `psf/requests` and select **Analyze Repository**. Try finding where a request starts, which modules it touches and what you would review before installing the library.

> **Public demo** · Explore public repositories as a guest. Sign-in is a preview on Vercel. [Connecting a GitHub account](documentation/github.md) requires a configured GitHub App and account storage.

![A real Requests report showing files, languages, modules and project history](documentation/screenshots/overview.png)

| 01 · Read the source | 02 · Map the architecture |
| :--- | :--- |
| ![Requests file tree and README preview](documentation/screenshots/dashboard-explorer.png) | ![Interactive module map for Requests](documentation/screenshots/architecture-graph.png) |
| Filter paths, open a file and read it alongside the repository tree. | Select a module to inspect its files and follow sampled imports. |
| **03 · Review security** | **04 · Ask about the code** |
| ![Scan results and coverage limits](documentation/screenshots/security.png) | ![Gemini explaining Requests in the report](documentation/screenshots/assistant.png) |
| Check for possible secrets, suspicious scripts and known dependency advisories. Read the coverage notes with the findings. | Ask the report assistant about the selected file. Try *“What does this function return when a request fails?”* |

Copy the report as Markdown for a pull request or download the JSON for further analysis.

### Meet Ezra

Open **Ezra** from the bottom corner for general coding questions, even before you choose a repository. For a question about the file on screen, use **AI Code Assistant** inside the report.

![Ezra answering a question about choosing a Python library](documentation/screenshots/ezra.png)

<details>
<summary><strong>Behind the opening scroll · Two frames from the film</strong></summary>

| Activation | Clarity |
| :---: | :---: |
| ![RepoRadar begins mapping the project](documentation/screenshots/cinematic-activation.png) | ![The project takes shape as an architecture map](documentation/screenshots/cinematic-clarity.png) |

[Watch the scroll story](https://reporadar-pied.vercel.app/)

</details>

## How analysis works

```mermaid
flowchart LR
    A["GitHub URL or owner/repo"] --> B{"Valid input?"}
    B -->|No| C["Show correction"]
    C --> A
    B -->|Yes| D["Read GitHub metadata and file tree"]
    D --> E["Sample source files"]
    E --> F["Stream report to browser"]
    classDef pink fill:#49243F,stroke:#FFACD5,color:#FFF5FC
    classDef violet fill:#251A34,stroke:#D7BAFF,color:#FFF5FC
    class A,F pink
    class B,C,D,E violet
```

RepoRadar reads files through GitHub’s API. It never installs dependencies or executes the repository. The initial report works without Gemini.

### Where your data goes

```mermaid
flowchart TD
    UI["React and TypeScript"] <-->|"JSON and progress events"| API["FastAPI"]
    API -->|"Repository and file requests"| GH["GitHub REST API"]
    API -->|"Pinned dependencies during a scan"| OSV["OSV"]
    API -->|"Chat and optional file context"| AI["Google Gemini"]
    classDef pink fill:#49243F,stroke:#FFACD5,color:#FFF5FC
    classDef violet fill:#251A34,stroke:#D7BAFF,color:#FFF5FC
    class UI,API pink
    class GH,OSV,AI violet
```

## What the report covers

Import analysis samples up to 10 source files. The security scan checks up to 40 selected files. Findings need human review, and a clean report cannot guarantee safety.

Gemini receives chat messages and, for repository questions, metadata and up to 4,000 characters of the open file. Security scans may send dependency names and versions to OSV.

## Run locally

Use Python 3.12 and Node.js 22. From the repository root, open two terminals.

**1. Start the API** · PowerShell

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8002 --no-access-log
```

**2. Start the website**

```sh
cd frontend
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

Open [RepoRadar](http://127.0.0.1:5173/), select **Analyze** and try `psf/requests`. Public analysis works without API keys.

<details>
<summary><strong>Optional integrations and checks</strong></summary>

- **Gemini** — Copy [backend/.env.example](backend/.env.example) to `backend/.env` if it doesn’t exist. Set `GEMINI_API_KEY` and restart the API. Keep secrets out of the frontend and Git.
- **Accounts** — Local email signup uses SQLite. See [GitHub setup](documentation/github.md) to browse authorized repositories without copying URLs.
- **Tests** — In `backend`, run `.\.venv\Scripts\python.exe -m unittest discover -s tests`. In `frontend`, run `npm run build`.

</details>
