import { useRef, useState } from "react";
import { ArrowRight, FolderGit2, LockKeyhole, X } from "lucide-react";
import { requestJson } from "../../lib/api";
import { authorize, type User } from "../ui/AccountButton";

type Repository = { name: string; private: boolean };
type Page = { repos: Repository[]; more: boolean; app: string };

export function GitHubPicker({ user, disabled, onSelect }: {
  user: User | null;
  disabled: boolean;
  onSelect: (name: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const [repos, setRepos] = useState<Repository[]>([]);
  const [app, setApp] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function browse() {
    setError("");
    if (!user) return document.getElementById("rr-profile")?.click();
    if (!user.github) return authorize(true).catch(e => setError(e.message));
    const controller = new AbortController();
    request.current = controller;
    setRepos([]);
    setQuery("");
    setLoading(true);
    dialog.current?.showModal();
    try {
      for (let page = 1; ; page++) {
        const data = await requestJson<Page>("/auth/github/repos?page=" + page, {signal: controller.signal});
        if (controller.signal.aborted) return;
        setApp(data.app);
        setRepos(previous => previous.concat(data.repos));
        if (!data.more) break;
      }
    } catch (e) {
      if (!controller.signal.aborted) setError((e as Error).message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  const matches = repos.filter(r => r.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="mt-5">
      <button type="button" className="rr-provider cursor-pointer px-4" disabled={disabled} onClick={browse}>
        <FolderGit2 size={17} /> {user?.github ? "My repositories" : user ? "Connect GitHub" : "Sign in to browse your repositories"}
      </button>
      {!user?.github && error && <p role="alert" className="mt-2 text-sm text-[#ffb5db]">{error}</p>}
      <dialog ref={dialog} className="rr-account" aria-label="My repositories" onClose={() => request.current?.abort()}>
        <div className="flex items-center justify-between">
          <h3 className="text-3xl">My repositories</h3>
          <button aria-label="Close repositories" onClick={() => dialog.current?.close()}><X size={18} /></button>
        </div>
        <p className="my-3 text-sm text-[#d0bfdc]">@{user?.github} · Select a repository to analyze it.</p>
        <input type="search" placeholder="Search by owner or repository" aria-label="Search repositories"
          value={query} onChange={e => setQuery(e.target.value)} />
        <div className="my-3 max-h-[42dvh] overflow-y-auto text-sm">
          {matches.map(repo => (
            <button key={repo.name} className="flex w-full items-center gap-2 rounded-xl px-2 py-3 text-left hover:bg-white/10"
              onClick={() => {dialog.current?.close(); onSelect(repo.name);}}>
              {repo.private ? <LockKeyhole aria-label="Private" size={15} className="shrink-0 text-[#ffacd5]" /> : <FolderGit2 size={15} className="shrink-0" />}
              <span className="min-w-0 flex-1 break-words">{repo.name}</span><ArrowRight size={14} />
            </button>
          ))}
          {loading && <p role="status">Loading repositories…</p>}
          {error && <p role="alert">{error} <button className="underline" onClick={() => authorize(true).catch(e => setError(e.message))}>Reconnect</button></p>}
          {!loading && !error && !matches.length && <p>{query ? "No matching repositories." : "Grant RepoRadar access to your repositories on GitHub."}</p>}
        </div>
        <div className="flex justify-between text-sm text-[#ffacd5]">
          {app && <a href={"https://github.com/apps/" + encodeURIComponent(app) + "/installations/new"} target="_blank" rel="noreferrer">Manage access ↗</a>}
          <button disabled={loading} onClick={browse}>Refresh</button>
        </div>
      </dialog>
    </div>
  );
}
