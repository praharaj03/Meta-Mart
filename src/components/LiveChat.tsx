"use client";
import { useState } from "react";
import Link from "next/link";
import { fetchJSON, jsonRequest } from "@/lib/client";
import Modal from "./Modal";
export default function LiveChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (process.env.NEXT_PUBLIC_CHAT_ENABLED !== "true") return null;
  return (
    <>
      <button
        className="fixed right-4 bottom-5 button-primary z-40"
        onClick={() => setOpen(true)}
      >
        Shopping help
      </button>
      {open && (
        <Modal title="Shopping assistant" onClose={() => setOpen(false)}>
          <p className="muted text-xs mb-4">
            AI can make mistakes. Your messages are sent to Google to generate
            replies. Don’t include personal or payment details.
          </p>
          <div
            className="max-h-60 overflow-y-auto space-y-3"
            aria-live="polite"
          >
            {messages.map((m, i) => (
              <p
                key={i}
                className={
                  m.role === "user" ? "text-emerald-200" : "text-slate-300"
                }
              >
                {m.content}
              </p>
            ))}
          </div>
          <form
            className="mt-4 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy || !input.trim()) return;
              const next = [
                ...messages,
                { role: "user" as const, content: input.trim() },
              ].slice(-9);
              setMessages(next);
              setInput("");
              setBusy(true);
              setError("");
              try {
                const result = await fetchJSON<{ reply: string }>(
                  "/api/chat",
                  jsonRequest({ messages: next }),
                );
                setMessages([
                  ...next,
                  { role: "assistant", content: result.reply },
                ]);
              } catch (e) {
                setError(
                  e instanceof Error ? e.message : "Unable to send message",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="sr-only" htmlFor="chat-input">
              Your question
            </label>
            <input
              id="chat-input"
              required
              className="field flex-1"
              value={input}
              maxLength={1000}
              onChange={(e) => setInput(e.target.value)}
            />
            <button disabled={busy} className="button-primary">
              {busy ? "…" : "Send"}
            </button>
          </form>
          {error && (
            <p role="alert" className="error text-xs mt-3">
              {error}
            </p>
          )}
          <Link
            className="text-sm text-emerald-300 mt-4 inline-block"
            href="/contact"
          >
            Contact support
          </Link>
        </Modal>
      )}
    </>
  );
}
