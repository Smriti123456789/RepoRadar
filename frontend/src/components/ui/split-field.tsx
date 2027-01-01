// Single-step adaptation of Split Field by @renderloop (21st.dev).
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import * as React from "react"
import { Check, GitBranch, LoaderCircle } from "lucide-react"

const EASE = [0.22, 1, 0.36, 1] as const

function Swap({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  const reduced = useReducedMotion() ?? false
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={id}
        className={className}
        initial={{ opacity: 0, y: reduced ? 0 : 5 }}
        animate={{ opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.2, ease: EASE } }}
        exit={{ opacity: 0, y: reduced ? 0 : -4, transition: { duration: reduced ? 0 : 0.09, ease: "easeIn" } }}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  )
}

/** Two lines of text in one place. The place is as tall as the taller one, so the card keeps its height. */
function Stack({ lines, id, children }: { lines: string[]; id: string; children: React.ReactNode }) {
  return (
    <span className="grid">
      {lines.map((line, i) => (
        <span key={i} aria-hidden="true" className="invisible col-start-1 row-start-1">
          {line}
        </span>
      ))}
      <Swap id={id} className="col-start-1 row-start-1 block">
        {children}
      </Swap>
    </span>
  )
}

type Props = {
  onGitHub: () => void
  onSubmit: (values: FormData, signup: boolean) => Promise<void>
  onDone: () => void
}

export function SplitField({ onSubmit, onDone, onGitHub }: Props) {
  const guestOnly = import.meta.env.VITE_GUEST_ONLY === "true"
  const [signup, setSignup] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [done, setDone] = React.useState(false)
  const [message, setMessage] = React.useState("")
  const reduced = useReducedMotion()
  const title = signup ? "Create account" : "Sign in"
  const action = done ? "Signed in" : busy ? (signup ? "Creating account" : "Signing in") : title

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (guestOnly) {
      event.currentTarget.closest("dialog")?.close()
      document.getElementById("scene-5")?.scrollIntoView()
      return
    }
    if (busy) return
    setBusy(true)
    setMessage("")
    try {
      await onSubmit(new FormData(event.currentTarget), signup)
      setDone(true)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please try again.")
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} onInput={() => setMessage("")}>
      <h2 id="account-title" className="mt-5 text-4xl font-bold">
        <Stack lines={["Welcome back", "Create your account"]} id={title}>
          {signup ? "Create your account" : "Welcome back"}
        </Stack>
      </h2>
      {guestOnly && <p className="mt-2 text-sm text-[#ffd2e8]">
        Account preview · Sign-in and signup are unavailable. You can explore public repositories as a guest.
      </p>}
      <fieldset disabled={busy || guestOnly} className="mt-5 grid gap-4 text-sm disabled:opacity-65">
        <button type="button" className="rr-provider" onClick={onGitHub}>
          <GitBranch size={17} /> Continue with GitHub
        </button>
        <p className="text-center text-xs text-[#d0bfdc]">or continue with email</p>
        <AnimatePresence initial={false}>
          {signup && (
            <motion.div className="grid grid-cols-2 gap-3" initial={{height:0, opacity:0}}
              animate={{height:"auto", opacity:1}} exit={{height:0, opacity:0}}
              transition={{duration:reduced ? 0 : 0.22, ease:EASE}}>
              <label>First name<input name="first_name" autoComplete="given-name" maxLength={60} required /></label>
              <label>Last name<input name="last_name" autoComplete="family-name" maxLength={60} required /></label>
            </motion.div>
          )}
        </AnimatePresence>
        <label>Email<input type="email" name="email" autoComplete="username" maxLength={254} required /></label>
        <label>Password
          <span className="relative mt-2 block">
            <input key={title} type="password" name="password" required minLength={12} maxLength={128}
              autoComplete={signup ? "new-password" : "current-password"} aria-describedby="password-note" />
            {done && (
              <motion.span className="absolute inset-0 flex items-center justify-center gap-2 rounded-xl border border-emerald-300/60 bg-[#203533] text-emerald-200"
                initial={{opacity:0}} animate={{opacity:1}} transition={{duration:reduced ? 0 : 0.5}} onAnimationComplete={onDone}>
                <Check size={18} /> Signed in
              </motion.span>
            )}
          </span>
        </label>
      </fieldset>
      <p id="password-note" className="mt-2 text-xs text-[#d0bfdc]">{signup && !guestOnly && "Use at least 12 characters."}</p>
      <div role="alert" className="min-h-6 text-sm text-[#ffabc1]">
        {message && <motion.p initial={{x:reduced ? 0 : -5}} animate={{x:0}}>{message}</motion.p>}
      </div>
      <button className="account-action" disabled={busy}>
        <Swap id={action} className="flex items-center justify-center gap-2">
          {busy && !done && <LoaderCircle className="motion-safe:animate-spin" size={16} />}
          {guestOnly ? "Continue as guest" : action}
        </Swap>
      </button>
      <p className="mt-5 text-center text-sm text-[#d0bfdc]">
        {signup ? "Already have an account? " : "New to RepoRadar? "}
        <button type="button" disabled={busy} className="font-bold text-[#ffacd5] hover:underline"
          onClick={() => {setSignup(!signup); setMessage("")}}>
          {signup ? "Sign in" : "Sign up"}
        </button>
      </p>
    </form>
  )
}
