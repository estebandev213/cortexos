"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import { MessageSquare, Send, Loader2, BookOpen } from "lucide-react";
import Link from "next/link";
import { askQuestion, type SubjectOption } from "@/server/actions/chat";

type Confidence = "high" | "medium" | "low";

interface Message {
  id: string;
  question: string;
  answer: string;
  confidence: Confidence;
}

const confidenceBadge: Record<
  Confidence,
  { label: string; color: string; bg: string; border: string }
> = {
  high: {
    label: "High confidence",
    color: "#4ade80",
    bg: "rgba(34,197,94,0.12)",
    border: "rgba(34,197,94,0.3)",
  },
  medium: {
    label: "Medium confidence",
    color: "#f59e0b",
    bg: "rgba(245,158,11,0.12)",
    border: "rgba(245,158,11,0.3)",
  },
  low: {
    label: "Low confidence",
    color: "rgba(255,255,255,0.35)",
    bg: "rgba(255,255,255,0.05)",
    border: "rgba(255,255,255,0.1)",
  },
};

export function ChatClient({ subjects }: { subjects: SubjectOption[] }) {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(subjects[0]?.id ?? "");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend() {
    const q = question.trim();
    if (!q || !selectedSubjectId || isPending) return;

    setQuestion("");
    setError(null);

    startTransition(async () => {
      const result = await askQuestion({ question: q, subjectId: selectedSubjectId });
      if (result.success && result.answer) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            question: q,
            answer: result.answer!,
            confidence: result.confidence ?? "low",
          },
        ]);
      } else {
        setError(result.error ?? "Something went wrong");
      }
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 120px)" }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "rgba(99,102,241,0.12)",
              border: "1px solid rgba(99,102,241,0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <MessageSquare
              size={18}
              style={{ color: "#818cf8", filter: "drop-shadow(0 0 8px rgba(99,102,241,0.6))" }}
            />
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 600, color: "white", letterSpacing: "-0.02em" }}>
            Chat with your material
          </h1>
        </div>
        <p style={{ fontSize: 14, color: "var(--text-muted)", paddingLeft: 48, lineHeight: 1.6 }}>
          Ask questions answered exclusively from your own uploads.
        </p>
      </div>

      {/* Scope selector */}
      {subjects.length === 0 ? (
        <div
          className="ds-card"
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
            textAlign: "center",
            padding: "64px 24px",
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "rgba(99,102,241,0.1)",
              border: "1px solid rgba(99,102,241,0.22)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <BookOpen size={28} style={{ color: "#818cf8" }} />
          </div>
          <div>
            <p style={{ fontSize: 17, fontWeight: 600, color: "white", marginBottom: 6 }}>
              No material yet
            </p>
            <p style={{ fontSize: 14, color: "var(--text-faint)", lineHeight: 1.6 }}>
              Import a PDF, URL, or text to start chatting with your content.
            </p>
          </div>
          <Link href="/dashboard/import" style={{ textDecoration: "none" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "linear-gradient(135deg, #6d5dfc 0%, #5b21b6 100%)",
                color: "white",
                borderRadius: 8,
                padding: "9px 20px",
                fontSize: 13,
                fontWeight: 500,
                cursor: "pointer",
                boxShadow: "0 4px 16px rgba(99,102,241,0.35)",
              }}
            >
              Import content
            </div>
          </Link>
        </div>
      ) : (
        <>
          {/* Subject picker */}
          <div style={{ marginBottom: 20 }}>
            <label
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: "var(--text-faint)",
                display: "block",
                marginBottom: 6,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
              }}
            >
              Searching in
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => {
                setSelectedSubjectId(e.target.value);
                setMessages([]);
                setError(null);
              }}
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 8,
                color: "white",
                fontSize: 14,
                padding: "0 12px",
                height: 40,
                outline: "none",
                cursor: "pointer",
                minWidth: 220,
              }}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id} style={{ background: "#0f172a" }}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          {/* Message list */}
          <div
            className="ds-card"
            style={{
              flex: 1,
              overflowY: "auto",
              padding: messages.length === 0 ? 0 : "20px 24px",
              display: "flex",
              flexDirection: "column",
              gap: 24,
              marginBottom: 16,
            }}
          >
            {messages.length === 0 && !isPending ? (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                  textAlign: "center",
                  padding: "64px 24px",
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    background: "rgba(99,102,241,0.08)",
                    border: "1px solid rgba(99,102,241,0.18)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MessageSquare size={24} style={{ color: "rgba(99,102,241,0.6)" }} />
                </div>
                <p style={{ fontSize: 15, fontWeight: 500, color: "rgba(255,255,255,0.5)" }}>
                  Ask anything about{" "}
                  <span style={{ color: "rgba(255,255,255,0.75)" }}>{selectedSubject?.title}</span>
                </p>
                <p
                  style={{
                    fontSize: 13,
                    color: "var(--text-faint)",
                    lineHeight: 1.6,
                    maxWidth: 340,
                  }}
                >
                  Answers come exclusively from your uploads — no outside knowledge.
                </p>
              </div>
            ) : (
              <>
                {messages.map((msg) => {
                  const badge = confidenceBadge[msg.confidence];
                  return (
                    <div key={msg.id} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {/* User question */}
                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <div
                          style={{
                            maxWidth: "75%",
                            background: "#6366f1",
                            border: "1px solid rgba(99,102,241,0.5)",
                            borderRadius: "14px 14px 4px 14px",
                            padding: "10px 16px",
                            fontSize: 14,
                            color: "white",
                            lineHeight: 1.6,
                          }}
                        >
                          {msg.question}
                        </div>
                      </div>

                      {/* AI answer */}
                      <div
                        style={{
                          display: "flex",
                          gap: 12,
                          alignItems: "flex-start",
                          background: "#161616",
                          borderLeft: "3px solid #6366f1",
                          borderRadius: 10,
                          padding: "12px 16px",
                        }}
                      >
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: "50%",
                            background: "rgba(99,102,241,0.12)",
                            border: "1px solid rgba(99,102,241,0.25)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            marginTop: 2,
                          }}
                        >
                          <MessageSquare size={13} style={{ color: "#818cf8" }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                              marginBottom: 8,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 600,
                                color: "rgba(255,255,255,0.5)",
                                letterSpacing: "0.04em",
                                textTransform: "uppercase",
                              }}
                            >
                              CortexOS
                            </span>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 600,
                                letterSpacing: "0.04em",
                                borderRadius: 999,
                                padding: "2px 8px",
                                color: badge.color,
                                background: badge.bg,
                                border: `1px solid ${badge.border}`,
                              }}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p
                            style={{
                              fontSize: 14,
                              color: "rgba(255,255,255,0.85)",
                              lineHeight: 1.7,
                              whiteSpace: "pre-wrap",
                            }}
                          >
                            {msg.answer}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {isPending && (
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: "50%",
                        background: "rgba(99,102,241,0.12)",
                        border: "1px solid rgba(99,102,241,0.25)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Loader2
                        size={13}
                        style={{ color: "#818cf8", animation: "spin 1s linear infinite" }}
                      />
                    </div>
                    <span style={{ fontSize: 13, color: "var(--text-faint)", fontStyle: "italic" }}>
                      Searching your material…
                    </span>
                  </div>
                )}
              </>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Error */}
          {error && (
            <div
              style={{
                marginBottom: 12,
                padding: "10px 14px",
                borderRadius: 8,
                background: "rgba(239,68,68,0.08)",
                border: "1px solid rgba(239,68,68,0.2)",
                fontSize: 13,
                color: "#f87171",
              }}
            >
              {error}
            </div>
          )}

          {/* Input bar */}
          <div
            style={{
              display: "flex",
              gap: 10,
              alignItems: "center",
            }}
          >
            <input
              type="text"
              placeholder={`Ask about ${selectedSubject?.title ?? "your material"}…`}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isPending}
              style={{
                flex: 1,
                height: 46,
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.1)",
                background: "rgba(255,255,255,0.04)",
                color: "white",
                padding: "0 16px",
                fontSize: 14,
                outline: "none",
                transition: "border-color 150ms ease",
                opacity: isPending ? 0.5 : 1,
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "rgba(99,102,241,0.5)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)";
              }}
            />
            <button
              onClick={handleSend}
              disabled={!question.trim() || isPending}
              style={{
                width: 46,
                height: 46,
                borderRadius: 10,
                border: "none",
                background:
                  !question.trim() || isPending
                    ? "rgba(255,255,255,0.06)"
                    : "linear-gradient(135deg, #6d5dfc 0%, #5b21b6 100%)",
                cursor: !question.trim() || isPending ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                transition: "background 150ms ease",
                boxShadow:
                  !question.trim() || isPending ? "none" : "0 4px 16px rgba(99,102,241,0.35)",
              }}
            >
              {isPending ? (
                <Loader2
                  size={18}
                  style={{ color: "rgba(255,255,255,0.5)", animation: "spin 1s linear infinite" }}
                />
              ) : (
                <Send
                  size={16}
                  style={{ color: !question.trim() ? "rgba(255,255,255,0.25)" : "white" }}
                />
              )}
            </button>
          </div>
        </>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        select option { background: #0f172a; color: white; }
      `}</style>
    </div>
  );
}
