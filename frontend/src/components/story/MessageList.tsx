"use client";

import { useEffect, useRef } from "react";
import { Message } from "@/app/story/[id]/page";

interface Props {
  messages:   Message[];
  streamText: string;
  streaming:  boolean;
}

export function MessageList({ messages, streamText, streaming }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, streamText]);

  const hasContent = messages.length > 0 || streaming;

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
      {!hasContent && <EmptyState />}

      {messages.map((msg, i) =>
        msg.role === "user"
          ? <UserBubble key={msg.id} message={msg} delay={i} />
          : <AIBubble key={msg.id} message={msg} delay={i} />
      )}

      {/* Live streaming bubble */}
      {streaming && streamText && (
        <AIBubble
          message={{
            id: -1,
            role: "assistant",
            content: streamText,
            word_count: streamText.split(" ").length,
            created_at: new Date().toISOString(),
          }}
          isStreaming
          delay={messages.length}
        />
      )}

      {/* Skeleton pulse if streaming but no text yet */}
      {streaming && !streamText && (
        <div className="flex gap-3 animate-fade-in">
          <AvatarAI />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-3 skeleton rounded w-3/4" />
            <div className="h-3 skeleton rounded w-1/2" />
            <div className="h-3 skeleton rounded w-2/3" />
          </div>
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}

function AIBubble({ message, isStreaming, delay = 0 }: {
  message:    Message;
  isStreaming?: boolean;
  delay?:     number;
}) {
  const paragraphs = message.content.split("\n").filter(p => p.trim());

  return (
    <div
      className="flex gap-3 animate-fade-in"
      style={{ animationDelay: `${Math.min(delay * 40, 200)}ms` }}
    >
      <AvatarAI active={isStreaming} />
      <div
        className="relative flex-1 glass rounded-2xl rounded-tl-sm px-5 py-4 overflow-hidden"
        style={{
          boxShadow: isStreaming
            ? "0 0 0 1px rgba(201,168,76,0.4), 0 4px 20px rgba(0,0,0,0.4)"
            : "0 4px 20px rgba(0,0,0,0.3)",
        }}
      >
        {/* Gold top accent rule */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(201,168,76,0.35)] to-transparent" />

        <div className="space-y-3">
          {paragraphs.map((p, i) => (
            <p key={i} className="font-prose text-[var(--text-hi)] leading-relaxed">
              {p}
              {isStreaming && i === paragraphs.length - 1 && (
                <span className="animate-blink text-[var(--gold)] ml-0.5">▌</span>
              )}
            </p>
          ))}
        </div>

        {isStreaming && (
          <div className="absolute bottom-3 right-4 text-[10px] text-[var(--gold)] font-medium flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)] animate-pulse" />
            Generating…
          </div>
        )}

        {!isStreaming && (
          <div className="mt-3 pt-2 border-t border-[var(--border)] flex items-center justify-between">
            <span className="text-[10px] text-[var(--text-lo)]">
              {message.word_count} words
            </span>
            <span className="text-[10px] text-[var(--text-lo)]">
              {new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function UserBubble({ message, delay = 0 }: { message: Message; delay?: number }) {
  return (
    <div
      className="flex gap-3 animate-fade-in"
      style={{ animationDelay: `${Math.min(delay * 40, 200)}ms` }}
    >
      <AvatarUser />
      <div
        className="flex-1 rounded-2xl rounded-tl-sm px-4 py-3"
        style={{ background: "rgba(22,22,30,0.9)", border: "1px solid rgba(255,255,255,0.07)" }}
      >
        <p className="text-sm text-[var(--text-mid)] leading-relaxed">{message.content}</p>
        <p className="mt-2 text-[10px] text-[var(--text-lo)]">
          {new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    </div>
  );
}

function AvatarAI({ active }: { active?: boolean }) {
  return (
    <div
      className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-sm font-bold text-[var(--teal-lt)] transition-all ${
        active ? "animate-pulse-gold" : ""
      }`}
      style={{
        background: "var(--teal)",
        border: active ? "1px solid rgba(160,228,196,0.5)" : "1px solid rgba(26,107,80,0.5)",
        boxShadow: active ? "0 0 12px rgba(26,107,80,0.6)" : "none",
      }}
    >
      N
    </div>
  );
}

function AvatarUser() {
  return (
    <div
      className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-xs font-bold"
      style={{
        background: "rgba(30,32,56,0.9)",
        border: "1px solid rgba(60,64,100,0.5)",
        color: "#A0A8DC",
      }}
    >
      W
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[60vh] text-center py-16">
      <div className="text-5xl mb-5 animate-float">📖</div>
      <h3 className="font-serif text-2xl font-light text-[var(--text-hi)] mb-2">
        The page is blank.
      </h3>
      <p className="text-sm text-[var(--text-mid)] max-w-sm">
        Set the scene, name a character, or simply type{" "}
        <em className="text-[var(--gold)]">"Begin the story."</em>
      </p>
    </div>
  );
}
