"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { ChatMessage } from "@/lib/types";

export default function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || loading || loaded) return;
    setLoading(true);
    api<ChatMessage[]>("/chat/messages")
      .then(setMessages)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => {
        setLoading(false);
        setLoaded(true);
      });
  }, [loaded, loading, open]);

  useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  if (!user || user.role === "admin") return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;

    const optimistic: ChatMessage = {
      id: `pending-${Date.now()}`,
      sender: "user",
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((current) => [...current, optimistic]);
    setDraft("");
    setError(null);
    setSending(true);
    try {
      const answer = await api<ChatMessage>("/chat/messages", {
        method: "POST",
        body: JSON.stringify({ content }),
      });
      setMessages((current) => [...current, answer]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={`chat-widget${open ? " is-open" : ""}`}>
      {open && (
        <section className="chat-panel" aria-label="Medic+ assistant">
          <header className="chat-header">
            <div>
              <strong>Medic+ Assistant</strong>
              <span>Hospital information assistant</span>
            </div>
            <button type="button" className="chat-close" onClick={() => setOpen(false)} aria-label="Close chat">
              <i className="fa fa-times" aria-hidden="true" />
            </button>
          </header>

          <div className="chat-messages" ref={messagesRef} aria-live="polite">
            {loading && <p className="chat-status">Loading your conversation…</p>}
            {!loading && messages.length === 0 && (
              <p className="chat-status">
                Ask about {user.role === "patient" ? "doctors and schedules" : user.role === "doctor" ? "your patients, room, or schedule" : "rooms 1–10"}.
              </p>
            )}
            {messages.map((message) => (
              <div key={message.id} className={`chat-message chat-message-${message.sender}`}>
                {message.content}
              </div>
            ))}
            {sending && <p className="chat-status">Thinking…</p>}
          </div>

          {error && <div className="chat-error">{error}</div>}

          <form className="chat-composer" onSubmit={handleSubmit}>
            <label className="visually-hidden" htmlFor="chat-message">Message</label>
            <textarea
              id="chat-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask the assistant…"
              maxLength={4000}
              rows={2}
              disabled={sending}
            />
            <button type="submit" className="btn btn-brand" disabled={!draft.trim() || sending}>
              <i className="fa fa-paper-plane" aria-hidden="true" />
              <span className="visually-hidden">Send</span>
            </button>
          </form>
        </section>
      )}

      <button type="button" className="chat-launcher" onClick={() => setOpen((current) => !current)} aria-label="Open Medic+ assistant">
        <i className="fa fa-comment" aria-hidden="true" />
      </button>
    </div>
  );
}
