"use client";

import { useMemo } from "react";
import { Project, Message } from "@/app/story/[id]/page";

interface Props {
  project:   Project;
  messages:  Message[];
  streaming: boolean;
}

export function StoryStats({ project, messages, streaming }: Props) {
  const aiMessages = messages.filter(m => m.role === "assistant");
  const turns      = aiMessages.length;
  const words      = project.word_count;

  /* Reading time at 200 wpm */
  const readMins   = Math.max(1, Math.round(words / 200));

  /* Character mentions in all AI text */
  const allText    = useMemo(() =>
    aiMessages.map(m => m.content).join(" ").toLowerCase(),
  [aiMessages]);

  /* Latest 3 AI excerpts for quick reference */
  const excerpts = useMemo(() =>
    aiMessages.slice(-3).reverse().map(m => {
      const trimmed = m.content.trim().slice(0, 140);
      return trimmed.length < m.content.trim().length ? trimmed + "…" : trimmed;
    }),
  [aiMessages]);

  return (
    <aside
      className="w-52 shrink-0 flex flex-col bg-[var(--bg-sidebar)] border-l border-[var(--border)] overflow-y-auto"
      aria-label="Story statistics"
    >
      <div className="px-4 pt-4 pb-2 border-b border-[var(--border)]">
        <p className="text-[10px] font-medium text-[var(--text-lo)] uppercase tracking-widest">
          Story Stats
        </p>
      </div>

      <div className="px-4 py-3 space-y-4 flex-1">
        {/* Counters */}
        <div className="space-y-2">
          <StatRow icon="📝" label="Words" value={words.toLocaleString()} highlight />
          <StatRow icon="⏱" label="Read time" value={`~${readMins} min`} />
          <StatRow icon="✨" label="Generations" value={String(turns)} />
          <StatRow icon="💬" label="Turns" value={String(messages.length)} />
        </div>

        {/* Memory */}
        {project.warm_memory && (
          <Section title="🧠 Memory">
            <p className="text-[11px] text-[var(--text-mid)] leading-relaxed">
              {project.warm_memory.slice(0, 200)}
              {project.warm_memory.length > 200 ? "…" : ""}
            </p>
          </Section>
        )}

        {/* Recent story excerpts */}
        {excerpts.length > 0 && (
          <Section title="📖 Recent">
            {excerpts.map((ex, i) => (
              <p key={i} className="text-[11px] text-[var(--text-mid)] leading-relaxed italic border-l-2 border-[var(--gold-dim)] pl-2 mb-2">
                "{ex}"
              </p>
            ))}
          </Section>
        )}

        {/* Status */}
        <Section title="Status">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${streaming ? "bg-[var(--gold)] animate-pulse" : "bg-[var(--teal-lt)]"}`} />
            <span className="text-[11px] text-[var(--text-mid)]">
              {streaming ? "Generating…" : words > 0 ? "Writing" : "Ready"}
            </span>
          </div>
        </Section>

        {/* Genre label */}
        <div className="rounded-lg bg-[rgba(255,255,255,0.03)] border border-[var(--border)] px-3 py-2 text-center">
          <p className="text-[10px] text-[var(--text-lo)] uppercase tracking-widest mb-0.5">Genre</p>
          <p className="text-sm font-medium text-[var(--gold)]">{project.genre}</p>
          <p className="text-[10px] text-[var(--text-lo)] mt-0.5">{project.tone}</p>
        </div>
      </div>
    </aside>
  );
}

function StatRow({ icon, label, value, highlight }: {
  icon:      string;
  label:     string;
  value:     string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[11px] text-[var(--text-lo)] flex items-center gap-1.5">
        <span>{icon}</span>{label}
      </span>
      <span className={`text-xs font-medium ${highlight ? "text-[var(--gold)]" : "text-[var(--text-mid)]"}`}>
        {value}
      </span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-medium text-[var(--text-lo)] uppercase tracking-widest mb-1.5">
        {title}
      </p>
      {children}
    </div>
  );
}
