
from fastapi import FastAPI, HTTPException
import httpx

app = FastAPI(
    title="RepoRadar API",
    description="AI-powered GitHub repository intelligence platform",
    version="1.0.0"
)


@app.get("/")
def home():
    return {
        "message": "Welcome to RepoRadar!",
        "status": "Backend is running"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/api/github/{owner}/{repo}")
async def get_github_repository(owner: str, repo: str):

    url = f"https://api.github.com/repos/{owner}/{repo}"

    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "RepoRadar"
    }

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.get(url, headers=headers)

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to GitHub."
        )

    if response.status_code == 404:
        raise HTTPException(
            status_code=404,
            detail="Repository not found."
        )

    if response.status_code == 403:
        raise HTTPException(
            status_code=429,
            detail="GitHub API rate limit reached."
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=502,
            detail="GitHub API returned an error."
        )

    data = response.json()

    return {
        "name": data["name"],
        "full_name": data["full_name"],
        "description": data["description"],
        "github_url": data["html_url"],
        "stars": data["stargazers_count"],
        "forks": data["forks_count"],
        "language": data["language"],
        "default_branch": data["default_branch"]
    }


@app.get("/api/github/{owner}/{repo}/files")
async def get_repository_files(owner: str, repo: str):

    try:
        async with httpx.AsyncClient(timeout=30) as client:

            headers = {
                "Accept": "application/vnd.github+json",
                "User-Agent": "RepoRadar"
            }

            # Get repository's default branch
            repo_response = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}",
                headers=headers
            )

            if repo_response.status_code == 404:
                raise HTTPException(
                    status_code=404,
                    detail="Repository not found."
                )

            repo_response.raise_for_status()
            branch = repo_response.json()["default_branch"]

            # Fetch the complete file tree
            from urllib.parse import quote
            encoded_branch = quote(branch, safe="")

            tree_response = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}/git/trees/{encoded_branch}?recursive=1",
                headers=headers
            )

            tree_response.raise_for_status()

            tree_data = tree_response.json()

            files = [
                {
                    "path": item["path"],
                    "type": item["type"],
                    "size": item.get("size", 0)
                }
                for item in tree_data["tree"]
                if item["type"] in ["blob", "tree"]
            ]

            return {
                "repository": f"{owner}/{repo}",
                "branch": branch,
                "total_items": len(files),
                "tree_truncated": tree_data.get("truncated", False),
                "files": files
            }

    except httpx.HTTPStatusError:
        raise HTTPException(
            status_code=502,
            detail="GitHub API request failed."
        )

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to GitHub."
        )



import base64
from urllib.parse import quote


@app.get("/api/github/{owner}/{repo}/file")
async def get_file_content(owner: str, repo: str, path: str):

    # Avoid fetching files that may contain secrets
    blocked_names = {
        ".env", ".env.local", ".env.production",
        "id_rsa", "id_ed25519"
    }

    blocked_extensions = (".pem", ".key", ".p12", ".pfx")

    filename = path.split("/")[-1].lower()

    if filename in blocked_names or filename.endswith(blocked_extensions):
        raise HTTPException(
            status_code=403,
            detail="This file type is not allowed."
        )

    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "RepoRadar"
    }

    try:
        async with httpx.AsyncClient(timeout=20) as client:

            # Get the repository's default branch
            repo_response = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}",
                headers=headers
            )

            if repo_response.status_code == 404:
                raise HTTPException(
                    status_code=404,
                    detail="Repository not found."
                )

            repo_response.raise_for_status()
            branch = repo_response.json()["default_branch"]

            # Request the selected file
            encoded_path = quote(path, safe="/")

            file_response = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}/contents/{encoded_path}",
                params={"ref": branch},
                headers=headers
            )

            if file_response.status_code == 404:
                raise HTTPException(
                    status_code=404,
                    detail="File not found."
                )

            file_response.raise_for_status()
            file_data = file_response.json()

            if file_data.get("type") != "file":
                raise HTTPException(
                    status_code=400,
                    detail="The requested path is not a file."
                )

            if file_data.get("size", 0) > 100000:
                raise HTTPException(
                    status_code=413,
                    detail="File is too large to read."
                )

            if file_data.get("encoding") != "base64":
                raise HTTPException(
                    status_code=415,
                    detail="Unsupported file encoding."
                )

            content = base64.b64decode(
                file_data["content"]
            ).decode("utf-8", errors="replace")

            return {
                "repository": f"{owner}/{repo}",
                "file_path": path,
                "size": file_data["size"],
                "content": content
            }

    except httpx.HTTPStatusError:
        raise HTTPException(
            status_code=502,
            detail="GitHub API request failed."
        )

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to GitHub."
        )



@app.get("/api/github/{owner}/{repo}/analyze")
async def analyze_repository(owner: str, repo: str):

    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "RepoRadar"
    }

    ignored_folders = {
        "node_modules", "venv", ".venv", "__pycache__",
        "dist", "build", ".git", "vendor", "coverage",
        ".idea", ".vscode"
    }

    ignored_extensions = {
        ".png", ".jpg", ".jpeg", ".gif", ".webp",
        ".pdf", ".zip", ".exe", ".dll", ".pyc",
        ".lock", ".map", ".min.js"
    }

    language_map = {
        ".py": "Python",
        ".js": "JavaScript",
        ".jsx": "JavaScript",
        ".ts": "TypeScript",
        ".tsx": "TypeScript",
        ".java": "Java",
        ".cpp": "C++",
        ".c": "C",
        ".h": "C/C++",
        ".html": "HTML",
        ".css": "CSS",
        ".json": "JSON",
        ".md": "Markdown",
        ".go": "Go",
        ".rs": "Rust",
        ".php": "PHP",
        ".rb": "Ruby"
    }

    try:
        async with httpx.AsyncClient(timeout=30) as client:

            repo_response = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}",
                headers=headers
            )

            if repo_response.status_code == 404:
                raise HTTPException(
                    status_code=404,
                    detail="Repository not found."
                )

            repo_response.raise_for_status()
            repo_data = repo_response.json()
            branch = repo_data["default_branch"]

            tree_response = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}/git/trees/{quote(branch, safe='')}",
                params={"recursive": "1"},
                headers=headers
            )

            tree_response.raise_for_status()
            tree_data = tree_response.json()

            language_counts = {}
            source_files = []

            for item in tree_data["tree"]:

                if item["type"] != "blob":
                    continue

                path = item["path"]
                parts = path.lower().split("/")
                filename = parts[-1]

                if any(folder in ignored_folders for folder in parts):
                    continue

                if filename.startswith(".env") or filename in {
                    "id_rsa", "id_ed25519"
                }:
                    continue

                extension = (
                    "." + filename.rsplit(".", 1)[-1]
                    if "." in filename else ""
                )

                if extension in ignored_extensions:
                    continue

                if item.get("size", 0) > 20000:
                    continue

                language = language_map.get(extension)

                if language:
                    language_counts[language] = (
                        language_counts.get(language, 0) + 1
                    )

                    source_files.append({
                        "path": path,
                        "language": language,
                        "size": item.get("size", 0)
                    })

            # Prioritize actual source code over documentation
            source_files.sort(
                key=lambda file: (
                    file["language"] == "Markdown",
                    file["path"].count("/")
                )
            )

            analyzed_files = []

            for item in source_files[:20]:

                encoded_path = quote(item["path"], safe="/")

                file_response = await client.get(
                    f"https://api.github.com/repos/{owner}/{repo}/contents/{encoded_path}",
                    params={"ref": branch},
                    headers=headers
                )

                if file_response.status_code != 200:
                    continue

                file_data = file_response.json()

                if file_data.get("encoding") != "base64":
                    continue

                content = base64.b64decode(
                    file_data["content"]
                ).decode("utf-8", errors="replace")

                analyzed_files.append({
                    "path": item["path"],
                    "language": item["language"],
                    "content": content
                })

            return {
                "repository": repo_data["full_name"],
                "description": repo_data["description"],
                "branch": branch,
                "total_source_files_found": len(source_files),
                "files_analyzed": len(analyzed_files),
                "languages": language_counts,
                "files": analyzed_files,
                "tree_truncated": tree_data.get("truncated", False)
            }

    except httpx.HTTPStatusError:
        raise HTTPException(
            status_code=502,
            detail="GitHub API request failed."
        )

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to GitHub."
        )

        
