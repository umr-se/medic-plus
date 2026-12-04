"use client";

import { useEffect, useState } from "react";

import { api, getErrorMessage } from "@/lib/api";
import type { ChatConversation, ChatMessage } from "@/lib/types";

export default function AdminChatHistoryPage() {
  const [conversations, setConversations] = useState<ChatConversation[] | null>(null);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [selected, setSelected] = useState<ChatConversation | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<ChatConversation[]>("/chat/conversations")
      .then(setConversations)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  const openConversation = async (conversation: ChatConversation) => {
    setError(null);
    setSelected(conversation);
    setMessages(null);
    try {
      setMessages(await api<ChatMessage[]>(`/chat/conversations/${conversation.user_id}`));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1240 }}>
        <div className="mb-4">
          <h1 className="page-heading h2 mb-1">Chat History</h1>
          <p className="text-white-50 mb-0">Review doctor, patient, and coordinator conversations with the Medic+ assistant.</p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="row g-4">
          <div className="col-lg-5">
            <div className="content-card p-3 h-100">
              <h2 className="h5 mb-3">Conversations</h2>
              {!conversations && !error && <p className="text-muted mb-0">Loading conversations…</p>}
              {conversations?.length === 0 && <p className="text-muted mb-0">No chat conversations yet.</p>}
              <div className="list-group list-group-flush">
                {conversations?.map((conversation) => (
                  <button
                    key={conversation.user_id}
                    type="button"
                    className={`list-group-item list-group-item-action${selected?.user_id === conversation.user_id ? " active" : ""}`}
                    onClick={() => void openConversation(conversation)}
                  >
                    <span className="d-flex justify-content-between gap-2">
                      <strong>{conversation.user_name}</strong>
                      <small className="text-capitalize">{conversation.role}</small>
                    </span>
                    <span className="d-block text-truncate small mt-1">{conversation.latest_message}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="content-card p-4 h-100 admin-chat-thread">
              {!selected && <p className="text-muted mb-0">Select a conversation to review its messages.</p>}
              {selected && (
                <>
                  <div className="border-bottom pb-3 mb-3">
                    <h2 className="h5 mb-1">{selected.user_name}</h2>
                    <p className="text-muted text-capitalize mb-0">{selected.role}</p>
                  </div>
                  {!messages && <p className="text-muted">Loading messages…</p>}
                  {messages?.map((message) => (
                    <div key={message.id} className={`chat-message chat-message-${message.sender}`}>
                      <small className="d-block mb-1 text-capitalize">{message.sender}</small>
                      {message.content}
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
