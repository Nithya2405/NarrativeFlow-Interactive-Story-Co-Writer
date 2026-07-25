"use client";

import { useState } from "react";
import { Project } from "@/app/story/[id]/page";

interface Props {
  project:          Project;
  onProjectUpdate:  (u: Partial<Project>) => void;
  ollamaOk:         boolean;
  models:           string[];
  wordLimit:        number;
  onWordLimitChange:(v: number) => void;
  onBack:           () => void;
}

const GENRES = ["Fantasy","Sci-Fi","Mystery","Romance","Horror","Thriller","Literary","Historical"];
const TONES  = ["Serious","Dark","Lyrical","Tense","Whimsical","Melancholic","Epic","Gritty"];

export function StorySidebar({
  project, onProjectUpdate, ollamaOk, models, wordLimit, onWordLimitChange, onBack,
}: Props) {
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [modelOpen,    setModelOpen]    = useState(false);
  const [editTitle,    setEditTitle]    = useState(project.title);
  const [titleFocus,   setTitleFocus]   = useState(false);

  const saveTitle = () => {
    if (editTitle.trim() && editTitle !== project.title) {
      onProjectUpdate({ title: editTitle.trim() });
    }
  };

  return (
    <aside className="w-64 shrink-0 flex flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border)] overflow-y-auto">
      {/* Logo + Back */}
      <div className="px-4 pt-4 pb-3 border-b border-[var(--border)] flex items-center justify-between">
        <button onClick={onBack} className="text-[var(--gold)] font-serif text-lg hover:opacity-80 transition-opacity">
          ✒️ NarrativeFlow
        </button>
        <button
          onClick={onBack}
          className="text-xs text-[var(--text-lo)] hover:text-[var(--text-mid)] transition-colors px-2 py-1 rounded border border-[var(--border)] hover:border-[var(--border-hi)]"
        >
          ← Back
        </button>
      </div>

      {/* Ollama status */}
      <div className="px-4 py-2.5 border-b border-[var(--border)] flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full shrink-0 ${ollamaOk ? "bg-[var(--teal-lt)] animate-pulse-gold" : "bg-red-500"}`} />
        <span className={`text-xs ${ollamaOk ? "text-[#A0E4C4]" : "text-red-400"}`}>
          {ollamaOk ? "Ollama Connected" : "Ollama Offline"}
        </span>
      </div>

      {/* Settings expander */}
      <Expander label="⚙️  Story Settings" open={settingsOpen} onToggle={() => setSettingsOpen(v => !v)}>
        {/* Title */}
        <Field label="Title">
          <input
            value={editTitle}
            onChange={e => setEditTitle(e.target.value)}
            onBlur={() => { setTitleFocus(false); saveTitle(); }}
            onFocus={() => setTitleFocus(true)}
            onKeyDown={e => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="sidebar-input"
          />
        </Field>

        {/* Genre */}
        <Field label="Genre">
          <select
            value={project.genre}
            onChange={e => onProjectUpdate({ genre: e.target.value })}
            className="sidebar-input"
          >
            {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </Field>

        {/* Tone */}
        <Field label="Tone">
          <select
            value={project.tone}
            onChange={e => onProjectUpdate({ tone: e.target.value })}
            className="sidebar-input"
          >
            {TONES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>

        {/* Word limit */}
        <Field label={`Words / response: ${wordLimit}`}>
          <input
            type="range"
            min={50} max={1500} step={50}
            value={wordLimit}
            onChange={e => onWordLimitChange(Number(e.target.value))}
            className="w-full accent-[var(--gold)] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-[var(--text-lo)] mt-0.5">
            <span>50</span><span>1500</span>
          </div>
        </Field>

        {/* Directives */}
        <Field label="Writer Directives">
          <textarea
            value={project.directives ?? ""}
            onChange={e => onProjectUpdate({ directives: e.target.value })}
            rows={3}
            placeholder="Custom instructions for the AI…"
            className="sidebar-input resize-none"
          />
        </Field>
      </Expander>

      {/* Model expander */}
      <Expander label="🤖  Model" open={modelOpen} onToggle={() => setModelOpen(v => !v)}>
        <Field label="Ollama Model">
          <select
            value={project.model}
            onChange={e => onProjectUpdate({ model: e.target.value })}
            className="sidebar-input"
          >
            {models.length > 0
              ? models.map(m => <option key={m} value={m}>{m}</option>)
              : <option value={project.model}>{project.model}</option>
            }
          </select>
        </Field>
        <p className="text-[10px] text-[var(--text-lo)] px-1 mt-1">
          Install models with: <code className="font-mono bg-black/30 px-1 rounded">ollama pull llama3.2</code>
        </p>
      </Expander>

      {/* Memory expander */}
      {project.warm_memory && (
        <Expander label="🧠  Story Memory" open={false} onToggle={() => {}}>
          <p className="text-[11px] text-[var(--text-mid)] leading-relaxed px-1">
            {project.warm_memory}
          </p>
        </Expander>
      )}

      <div className="flex-1" />

      {/* Footer */}
      <div className="px-4 py-3 border-t border-[var(--border)]">
        <p className="text-[10px] text-[var(--text-lo)] text-center">
          NarrativeFlow v2.0  ·  Local AI
        </p>
      </div>

      <style jsx>{`
        .sidebar-input {
          width: 100%;
          background: rgba(8,8,12,0.8);
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 6px;
          padding: 6px 10px;
          font-size: 12px;
          color: var(--text-hi);
          outline: none;
          transition: border-color 0.15s;
        }
        .sidebar-input:focus { border-color: var(--gold); }
        select.sidebar-input { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%235A5248'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 10px center; padding-right: 28px; }
      `}</style>
    </aside>
  );
}

function Expander({
  label, open, onToggle, children,
}: { label: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div className="border-b border-[var(--border)]">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-2.5 text-xs text-[var(--text-mid)] hover:text-[var(--text-hi)] hover:bg-[rgba(255,255,255,0.025)] transition-all"
      >
        <span>{label}</span>
        <span className="text-[var(--text-lo)] text-[10px]">{open ? "▾" : "▸"}</span>
      </button>
      {open && <div className="px-3 pb-3 space-y-3">{children}</div>}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-medium text-[var(--text-lo)] uppercase tracking-wider mb-1">{label}</p>
      {children}
    </div>
  );
}
