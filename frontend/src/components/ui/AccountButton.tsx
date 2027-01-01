import { useEffect, useRef, useState } from "react";
import { GitBranch, UserRound, X } from "lucide-react";
import { API_BASE, requestJson } from "../../lib/api";
import { RepoRadarLogo } from "./RepoRadarLogo";
import { SplitField } from "./split-field";

export type User = { first_name: string; last_name: string; email: string; github?: string | null };
export type AccountProps = { user: User | null; setUser: (user: User | null) => void };

async function account(path: string, data?: FormData): Promise<User | null> {
  const response = await fetch(API_BASE + "/auth/" + path, {
    credentials: "include",
    method: path === "me" ? "GET" : "POST",
    ...(data && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(data)),
    }),
  }).catch(() => { throw new Error("Cannot connect to RepoRadar. Please retry."); });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(typeof result.detail === "string" ? result.detail : "Check your details and use a valid email address.");
  }
  return result;
}

export async function authorize(connect = false) {
  const { url } = await requestJson<{url:string}>(`/auth/oauth/github?connect=${connect}`, {method:"POST"});
  window.location.assign(url);
}

const notices: Record<string,string> = {
  cancelled: "Sign-in cancelled.",
  existing: "This email already has an account. Use your original sign-in method, then connect GitHub from your profile.",
  failed: "Could not sign in. Check that your GitHub account has a verified primary email and try again.",
  expired: "Session expired. Sign in again to connect GitHub.",
};

export function AccountButton({ onOpen, user, setUser }: AccountProps & { onOpen: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const next = useRef<User | null>(null);

  useEffect(() => {
    if (import.meta.env.VITE_GUEST_ONLY === "true") return;
    let active = true;
    const url = new URL(location.href);
    const status = url.searchParams.get("account");
    if (status) {
      url.searchParams.delete("account");
      history.replaceState(null, "", url);
      if (Object.hasOwnProperty.call(notices, status)) {
        setError(notices[status]);
        setOpen(true);
        dialog.current?.showModal();
      }
    }
    account("me").then(profile => { if (active) setUser(profile); }).catch(() => {});
    return () => { active = false; };
  }, [setUser]);

  async function logout(disconnect = false) {
    setPending(true);
    try {
      await account(disconnect ? "github/disconnect" : "logout");
      setUser(disconnect && user ? {...user, github:null} : null);
      dialog.current?.close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button id="rr-profile" className="grid size-9 cursor-pointer place-items-center rounded-full border border-white/30 bg-linear-to-br from-[#ffd2e8] to-[#bba7ed] text-xs font-bold text-[#170f21] transition hover:brightness-110"
        aria-label={user ? "My account" : "Sign in or create account"} title={user ? "My account" : "Sign in or create account"}
        aria-haspopup="dialog" onClick={() => {onOpen(); setError(""); setOpen(true); dialog.current?.showModal();}}>
        {user ? (Array.from(user.first_name)[0] + (Array.from(user.last_name)[0] ?? "")).toUpperCase() : <UserRound size={18} />}
      </button>
      <dialog ref={dialog} className="rr-account" aria-labelledby="account-title"
        onCancel={event => { if (pending) event.preventDefault(); }} onClose={() => setOpen(false)}>
        <div className="flex items-center justify-between">
          <RepoRadarLogo size={25} />
          <button disabled={pending} aria-label="Close account" onClick={() => dialog.current?.close()}
            className="rounded-full bg-white/10 p-2 hover:bg-white/20"><X size={16} /></button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-[#ffb5db]">{error}</p>}
        {open && (user ? (
          <div className="mt-6 break-words">
            <h2 id="account-title" className="text-3xl font-bold">{user.first_name} {user.last_name}</h2>
            <p className="mb-6 text-[#d0bfdc]">{user.email}</p>
            {user.github && <p className="mb-2">GitHub · @{user.github}</p>}
            <button disabled={pending} className="rr-provider mb-4 w-full"
              onClick={() => user.github ? logout(true) : authorize(true).catch(e => setError(e.message))}>
              <GitBranch size={16} />{user.github ? "Disconnect GitHub" : "Connect GitHub"}
            </button>
            <button disabled={pending} className="account-action" onClick={() => logout()}>Log out</button>
          </div>
        ) : (
          <SplitField onGitHub={() => authorize().catch(e => setError(e.message))} onSubmit={async (values, signup) => {
            setPending(true);
            try {
              next.current = await account(signup ? "signup" : "login", values);
            } catch (e) {
              setPending(false);
              throw e;
            }
          }} onDone={() => {
            setPending(false);
            setUser(next.current);
            dialog.current?.close();
          }} />
        ))}
      </dialog>
    </>
  );
}
