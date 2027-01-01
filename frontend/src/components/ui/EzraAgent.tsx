import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Send, Sparkles, Trash2, X } from "lucide-react";
import {
  askEzra,
  fetchIntegrationStatus,
  type EzraHistoryMessage,
} from "../../lib/api";

export function EzraAgent({ firstName }: { firstName?: string }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<EzraHistoryMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchIntegrationStatus(controller.signal)
      .then((s) => setAiConfigured(s.ai_configured))
      .catch(() => setAiConfigured(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, open]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const nextHistory = [...messages];
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const res = await askEzra(trimmed, nextHistory);
      setMessages((prev) => [...prev, { role: "model", text: res.reply }]);
    } catch (err: unknown) {
      setMessages(nextHistory);
      setInput(current => current || trimmed);
      setError(
        err instanceof Error ? err.message : "Unable to reach Ezra right now."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-5 bottom-5 z-50 flex flex-col items-end gap-3">
      {/* Floating Chat Drawer */}
      {open && (
        <div
          role="dialog"
          aria-label="Ezra AI Agent"
          className="glass-panel flex h-[430px] max-h-[calc(100dvh-7rem)] w-[calc(100vw-2.5rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.75),0_0_28px_rgba(255,46,159,0.22)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#38D9F5]/20 bg-[#0A0814]/90 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#FF62BA]/55 bg-gradient-to-br from-[#FF2E9F]/30 to-[#38D9F5]/25 shadow-[0_0_14px_rgba(255,46,159,0.4)]">
                <Sparkles className="h-4 w-4 text-[#FF72C6]" />
              </span>
              <div>
                <p className="font-display text-sm font-semibold text-[#F4F6FB]">
                  Ezra
                </p>
                <p className="font-mono text-[10px] text-[#7EE8FF]">
                  {aiConfigured === true
                    ? "AI Agent · Online"
                    : aiConfigured === false
                      ? "AI Agent · API Key Needed"
                      : "AI Agent · Checking"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setError(null);
                  }}
                  disabled={loading}
                  aria-label="Clear chat"
                  className="rounded-lg p-1.5 text-[#A4ADC0] transition hover:bg-white/5 hover:text-[#FF72C6] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Ezra"
                className="rounded-lg p-1.5 text-[#A4ADC0] transition hover:bg-white/5 hover:text-[#7EE8FF] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.length === 0 && !error && (
              <div className="space-y-2 py-8 text-center">
                <p className="font-display text-2xl font-semibold break-words text-[#F4F6FB]">
                  {firstName ? <>Hi, <bdi className="rr-neon-pink">{firstName}</bdi>!</> :
                    <>Hi, I&apos;m <span className="rr-neon-pink">Ezra</span>!</>}
                </p>
                <p className="mx-auto max-w-[240px] text-xs leading-relaxed text-[#A4ADC0]">
                  Ask me anything about code, architecture, security findings,
                  or GitHub repositories.
                </p>
              </div>
            )}

            {messages.map((msg, i) => (
              <div
                key={i}
                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "ml-auto border border-[#FF2E9F]/35 bg-[#FF2E9F]/15 text-[#F4F6FB]"
                    : "border border-[#38D9F5]/25 bg-[#0B1220]/90 text-[#E6EEF5]"
                }`}
              >
                {msg.text}
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#38D9F5]/25 bg-[#0B1220]/90 px-3.5 py-2 font-mono text-[11px] text-[#7EE8FF]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Ezra is thinking…
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-950/30 p-3 text-xs text-amber-200">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-[#38D9F5]/15 bg-[#07060F]/95 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={2000}
              placeholder="Ask Ezra anything..."
              aria-label="Message Ezra"
              className="min-w-0 flex-1 rounded-xl border border-[#38D9F5]/25 bg-[#05040A] px-3 py-2 text-xs text-[#F4F6FB] placeholder:text-[#A4ADC0]/70 focus:border-[#FF62BA] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message to Ezra"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FF72C6]/50 bg-gradient-to-r from-[#FF2E9F] to-[#FF62BA] text-white shadow-[0_0_16px_rgba(255,46,159,0.4)] transition hover:brightness-110 disabled:opacity-45 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Bottom-Right Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close Ezra AI Agent" : "Open Ezra AI Agent"}
        className="group inline-flex items-center gap-2.5 rounded-full border border-[#FF62BA]/55 bg-[#0A0814]/90 px-4 py-2.5 font-display text-sm font-semibold text-[#F4F6FB] shadow-[0_0_24px_rgba(255,46,159,0.4),0_0_18px_rgba(56,217,245,0.22)] backdrop-blur-xl transition-all hover:scale-105 hover:border-[#38D9F5]/75 hover:shadow-[0_0_30px_rgba(56,217,245,0.5),0_0_24px_rgba(255,46,159,0.45)] cursor-pointer"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#38D9F5] to-[#FF2E9F] text-[#05040A]">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <span>Ezra</span>
      </button>
    </div>
  );
}
