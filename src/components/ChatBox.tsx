"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FiMoon, FiSend, FiSun, FiActivity } from "react-icons/fi";
import LoadingSpinner from "./LoadingSpinner";
import TypingIndicator from "./TypingIndicator";
import TypingText from "./TypingText";
import type { Urgency } from "@/lib/types";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  department?: string;
  urgency?: Urgency;
  confidence?: number;
  reason?: string;
  isTyping?: boolean;
};

function urgencyColor(urgency?: string) {
  switch (urgency) {
    case "critical":
      return "text-red-600 dark:text-red-400";
    case "high":
      return "text-orange-600 dark:text-orange-400";
    case "medium":
      return "text-amber-600 dark:text-amber-400";
    case "low":
      return "text-green-600 dark:text-green-400";
    default:
      return "text-slate-600 dark:text-slate-400";
  }
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const WELCOME: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm Connect Care. Tell me your symptoms in your own words — I'll suggest which department to visit. No diagnosis or prescriptions.",
};

export default function ChatBox() {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [dark, setDark] = useState(false);
  const [typingId, setTypingId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const stored = localStorage.getItem("connect-care-theme");
    const isDark = stored === "dark" || (!stored && prefersDark);
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("connect-care-theme", next ? "dark" : "light");
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = {
      id: newId(),
      role: "user",
      content: trimmed,
    };

    const historyForApi = messages
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((msgs) => [...msgs, userMsg]);
    setInput("");
    setLoading(true);

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: [...historyForApi, { role: "user" as const, content: trimmed }],
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setMessages((msgs) => [
          ...msgs,
          {
            id: newId(),
            role: "assistant",
            content:
              data.error ??
              "Sorry, something went wrong processing your request. Please try again.",
          },
        ]);
      } else {
        const assistantId = newId();
        setTypingId(assistantId);
        setMessages((msgs) => [
          ...msgs,
          {
            id: assistantId,
            role: "assistant",
            content: data.message as string,
            department: data.department,
            urgency: data.urgency,
            confidence: data.confidence,
            reason: data.reason,
            isTyping: true,
          },
        ]);
      }
    } catch {
      setMessages((msgs) => [
        ...msgs,
        {
          id: newId(),
          role: "assistant",
          content: "Sorry, I couldn't reach the server. Please check your connection and try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, messages]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  return (
    <div className="hospital-bg min-h-screen flex items-center justify-center p-3 sm:p-6">
      <div className="glass-panel w-full max-w-3xl h-[min(92vh,820px)] flex flex-col rounded-3xl overflow-hidden">
        {/* Header */}
        <header className="relative shrink-0 border-b border-[var(--glass-border)] bg-gradient-to-r from-blue-900 via-blue-700 to-blue-600 px-5 py-5 sm:px-8 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                <FiActivity className="h-6 w-6" aria-hidden />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Connect Care</h1>
                <p className="text-sm text-blue-100/90 mt-0.5">
                  AI Medical Symptom Triage Assistant
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl bg-white/15 p-2.5 hover:bg-white/25 transition"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? <FiSun className="h-5 w-5" /> : <FiMoon className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-5 sm:px-5 scroll-smooth">
          <div className="flex flex-col gap-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex chat-bubble-animate ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 shadow-sm ${
                    msg.role === "user"
                      ? "rounded-br-md text-white"
                      : "glass-panel rounded-bl-md text-[var(--foreground)]"
                  }`}
                  style={
                    msg.role === "user"
                      ? { background: "var(--user-bubble)" }
                      : { background: "var(--assistant-bubble)" }
                  }
                >
                  {msg.role === "assistant" ? (
                    <>
                      {msg.isTyping && typingId === msg.id ? (
                        <TypingText
                          text={msg.content}
                          onComplete={() => {
                            setMessages((prev) =>
                              prev.map((m) =>
                                m.id === msg.id ? { ...m, isTyping: false } : m
                              )
                            );
                            setTypingId(null);
                          }}
                        />
                      ) : (
                        <p className="text-sm sm:text-base whitespace-pre-wrap leading-relaxed">
                          {msg.content}
                        </p>
                      )}
                      {msg.department && !msg.isTyping && (
                        <div className="mt-2.5 pt-2.5 border-t border-blue-200/40 dark:border-blue-500/30 text-sm space-y-1">
                          <p>
                            <span aria-hidden>🏥 </span>
                            {msg.department}
                          </p>
                          <p className={urgencyColor(msg.urgency)}>
                            <span aria-hidden>⚡ </span>
                            {msg.urgency
                              ? msg.urgency.charAt(0).toUpperCase() + msg.urgency.slice(1)
                              : "—"}
                          </p>
                          {msg.reason && (
                            <p className="text-[var(--muted)] text-xs">
                              <span aria-hidden>💬 </span>
                              {msg.reason}
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-sm sm:text-base whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start chat-bubble-animate">
                <TypingIndicator />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Sticky input */}
        <div className="shrink-0 sticky bottom-0 border-t border-[var(--glass-border)] bg-[var(--input-bg)] backdrop-blur-md px-3 py-3 sm:px-5 sm:py-4">
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
          >
            <textarea
              ref={textareaRef}
              rows={1}
              className="flex-1 resize-none rounded-xl border border-blue-200/60 dark:border-blue-500/30 bg-white/80 dark:bg-slate-900/50 px-4 py-2.5 text-sm sm:text-base text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition max-h-[120px]"
              placeholder="Type your symptoms here…"
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              disabled={loading}
              aria-label="Symptom description"
              maxLength={2000}
            />
            <button
              type="submit"
              className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              {loading ? (
                <LoadingSpinner className="w-5 h-5 text-white" />
              ) : (
                <FiSend className="h-5 w-5" />
              )}
            </button>
          </form>
          <p className="mt-2 text-center text-[10px] sm:text-xs text-[var(--muted)]">
            Not medical advice. For emergencies, call your local emergency number immediately.
          </p>
        </div>
      </div>
    </div>
  );
}
