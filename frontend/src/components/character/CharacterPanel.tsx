"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Character {
  id:           number;
  project_id:   number;
  name:         string;
  role:         string;
  age:          string | null;
  appearance:   string | null;
  personality:  string[] | null;
  motivation:   string | null;
  fear:         string | null;
  voice_sample: string | null;
}

interface Props {
  projectId:   number;
  accessToken: string;
}

const PERSONALITY_TRAITS = [
  "Stoic","Empathetic","Haunted","Cynical","Methodical","Reckless",
  "Loyal","Ambitious","Timid","Charismatic","Secretive","Idealistic",
  "Pragmatic","Vengeful","Compassionate","Cunning",
];

const ROLES = ["Protagonist","Antagonist","Supporting","Minor","Narrator"];

export function CharacterPanel({ projectId, accessToken }: Props) {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [expanded,   setExpanded]   = useState<number | null>(null);
  const [showForm,   setShowForm]   = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [form,       setForm]       = useState<Omit<Character, "id" | "project_id">>({
    name: "", role: "Supporting", age: "", appearance: "",
    personality: [], motivation: "", fear: "", voice_sample: "",
  });

  useEffect(() => {
    api.get(`/characters/project/${projectId}`, accessToken)
      .then(d => setCharacters(d as Character[]))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [projectId, accessToken]);

  const toggleTrait = (trait: string) => {
    setForm(f => ({
      ...f,
      personality: f.personality?.includes(trait)
        ? f.personality.filter(t => t !== trait)
        : [...(f.personality ?? []), trait],
    }));
  };

  const saveCharacter = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const created = await api.post(`/characters/project/${projectId}`, form, accessToken) as Character;
      setCharacters(prev => [...prev, created]);
      setForm({ name: "", role: "Supporting", age: "", appearance: "", personality: [], motivation: "", fear: "", voice_sample: "" });
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const deleteCharacter = async (charId: number) => {
    await api.delete(`/characters/${charId}`, accessToken);
    setCharacters(prev => prev.filter(c => c.id !== charId));
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-serif text-3xl font-light text-[var(--text-hi)]">Character Cast</h2>
          <p className="text-sm text-[var(--text-mid)] mt-0.5">
            Define your characters. They shape every scene the AI writes.
          </p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--gold-dim)] text-[#1A1200] border border-[var(--gold)] hover:bg-[var(--gold)] transition-all"
        >
          {showForm ? "✕ Cancel" : "+ New Character"}
        </button>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1,2].map(i => <div key={i} className="h-12 skeleton rounded-xl" />)}
        </div>
      )}

      {/* Existing characters */}
      <div className="space-y-3 mb-6">
        {characters.map(char => (
          <CharacterCard
            key={char.id}
            char={char}
            expanded={expanded === char.id}
            onToggle={() => setExpanded(expanded === char.id ? null : char.id)}
            onDelete={() => deleteCharacter(char.id)}
          />
        ))}
        {!loading && characters.length === 0 && !showForm && (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">👤</div>
            <p className="font-serif text-lg text-[var(--text-hi)]">No characters yet.</p>
            <p className="text-sm text-[var(--text-mid)] mt-1">Add your protagonist to get started.</p>
          </div>
        )}
      </div>

      {/* New character form */}
      {showForm && (
        <div className="glass rounded-2xl overflow-hidden relative animate-fade-in">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--gold)]/30 to-transparent" />
          <div className="p-5 space-y-4">
            <h3 className="font-serif text-lg text-[var(--text-hi)]">New Character</h3>

            <div className="grid grid-cols-2 gap-4">
              <FormField label="Name *">
                <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                  placeholder="Character name" className="form-input" />
              </FormField>
              <FormField label="Role">
                <select value={form.role} onChange={e => setForm({...form, role: e.target.value})} className="form-input form-select">
                  {ROLES.map(r => <option key={r} value={r.toLowerCase()}>{r}</option>)}
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField label="Age">
                <input value={form.age ?? ""} onChange={e => setForm({...form, age: e.target.value})}
                  placeholder="e.g. Late 30s" className="form-input" />
              </FormField>
              <FormField label="Appearance">
                <input value={form.appearance ?? ""} onChange={e => setForm({...form, appearance: e.target.value})}
                  placeholder="Brief physical description" className="form-input" />
              </FormField>
            </div>

            <FormField label="Personality Traits (select up to 4)">
              <div className="flex flex-wrap gap-2 mt-1">
                {PERSONALITY_TRAITS.map(trait => {
                  const selected = form.personality?.includes(trait);
                  return (
                    <button
                      key={trait}
                      type="button"
                      onClick={() => toggleTrait(trait)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                        selected
                          ? "bg-[var(--teal)] text-[var(--teal-lt)] border border-[rgba(160,228,196,0.4)]"
                          : "bg-[rgba(255,255,255,0.04)] text-[var(--text-mid)] border border-[var(--border)] hover:border-[var(--border-hi)]"
                      }`}
                    >
                      {trait}
                    </button>
                  );
                })}
              </div>
            </FormField>

            <FormField label="Motivation">
              <textarea value={form.motivation ?? ""} onChange={e => setForm({...form, motivation: e.target.value})}
                rows={2} placeholder="What does this character want most?" className="form-input resize-none" />
            </FormField>

            <FormField label="Fear / Flaw">
              <input value={form.fear ?? ""} onChange={e => setForm({...form, fear: e.target.value})}
                placeholder="What terrifies or limits them?" className="form-input" />
            </FormField>

            <FormField label='Voice Sample (a line in their voice)'>
              <input value={form.voice_sample ?? ""} onChange={e => setForm({...form, voice_sample: e.target.value})}
                placeholder='"A line only they would say."' className="form-input" />
            </FormField>

            <button
              onClick={saveCharacter}
              disabled={!form.name.trim() || saving}
              className="w-full py-3 rounded-xl text-sm font-semibold bg-[var(--gold-dim)] text-[#1A1200] border border-[var(--gold)] hover:bg-[var(--gold)] transition-all disabled:opacity-50"
            >
              {saving ? "Saving…" : "Add Character"}
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        .form-input {
          width: 100%;
          background: rgba(8,8,12,0.8);
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 13px;
          color: var(--text-hi);
          outline: none;
          transition: border-color 0.15s;
        }
        .form-input:focus { border-color: var(--gold); }
        .form-select {
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%235A5248'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 10px center;
          padding-right: 28px;
        }
      `}</style>
    </div>
  );
}

function CharacterCard({ char, expanded, onToggle, onDelete }: {
  char:     Character;
  expanded: boolean;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const roleColors: Record<string, string> = {
    protagonist: "text-[var(--gold)]", antagonist: "text-red-400",
    supporting: "text-[var(--teal-lt)]", default: "text-[var(--text-mid)]",
  };
  const roleColor = roleColors[char.role.toLowerCase()] ?? roleColors.default;

  return (
    <div className={`glass rounded-xl overflow-hidden transition-all ${expanded ? "ring-1 ring-[var(--gold)]/30" : ""}`}>
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-[rgba(255,255,255,0.03)] transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="w-7 h-7 rounded-lg bg-[rgba(255,255,255,0.05)] flex items-center justify-center text-sm">
            {char.role === "protagonist" ? "🌟" : char.role === "antagonist" ? "👁️" : "👤"}
          </span>
          <div className="text-left">
            <p className="text-sm font-medium text-[var(--text-hi)]">{char.name}</p>
            <p className={`text-[11px] capitalize ${roleColor}`}>{char.role}</p>
          </div>
        </div>
        <span className="text-[var(--text-lo)] text-xs">{expanded ? "▾" : "▸"}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-2.5 animate-fade-in border-t border-[var(--border)] pt-3">
          {[
            ["Age",         char.age],
            ["Appearance",  char.appearance],
            ["Motivation",  char.motivation],
            ["Fear / Flaw", char.fear],
          ].filter(([,v]) => v).map(([label, val]) => (
            <div key={label as string}>
              <p className="text-[10px] font-bold text-[var(--text-lo)] uppercase tracking-widest mb-0.5">{label as string}</p>
              <p className="text-xs text-[var(--text-mid)]">{val as string}</p>
            </div>
          ))}

          {char.personality && char.personality.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-[var(--text-lo)] uppercase tracking-widest mb-1">Traits</p>
              <div className="flex flex-wrap gap-1.5">
                {char.personality.map(t => (
                  <span key={t} className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--teal)] text-[var(--teal-lt)] border border-[rgba(160,228,196,0.3)]">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {char.voice_sample && (
            <div>
              <p className="text-[10px] font-bold text-[var(--text-lo)] uppercase tracking-widest mb-0.5">Voice</p>
              <p className="text-xs text-[var(--gold)] italic">"{char.voice_sample}"</p>
            </div>
          )}

          <button
            onClick={onDelete}
            className="mt-2 text-[11px] text-red-400/70 hover:text-red-400 transition-colors flex items-center gap-1.5"
          >
            🗑 Remove character
          </button>
        </div>
      )}
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-medium text-[var(--text-lo)] uppercase tracking-widest mb-1">{label}</p>
      {children}
    </div>
  );
}
