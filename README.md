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

Paste a GitHub URL or enter `owner/repo`. RepoRadar reads the repository through GitHub’s API and builds an interactive report in your browser. It never installs or runs the project.

| Explore | What you can do |
| --- | --- |
| **Architecture** | Select a module on the map, open its files and trace sampled imports. |
| **Code quality** | Review languages, dependencies, Python complexity and detected test files. |
| **Security** | Check for possible secrets, suspicious scripts and known advisories for pinned dependencies via OSV. |
| **AI assistance** | Ask Ezra a coding question or use the report assistant to explain an open file. |
| **Reports** | Copy a Markdown summary or download the analysis as JSON. |

> **Live demo** · Public repositories work without an account. Sign-in is a preview on Vercel. GitHub connection requires a configured GitHub App and account storage.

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

## What the report covers

Import analysis samples up to 10 source files. The security scan checks up to 40 selected files. Findings need human review, and a clean report cannot guarantee safety.

Gemini receives chat messages and, for repository questions, metadata and up to 4,000 characters of the open file. Security scans may send dependency names and versions to OSV.
