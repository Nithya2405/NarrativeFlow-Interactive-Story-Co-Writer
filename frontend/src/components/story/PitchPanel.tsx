"use client";

import { useState } from "react";
import { api } from "@/lib/api";

interface Pitch {
  title:        string;
  setting:      string;
  protagonist:  string;
  conflict:     string;
  twist:        string;
  opening_line: string;
}

interface Props {
  projectId:    number;
  accessToken:  string;
  genre:        string;
  tone:         string;
  onUsePitch:   (p: Pitch) => void;
}

export function PitchPanel({ projectId, accessToken, genre: initGenre, tone: initTone, onUsePitch }: Props) {
  const [loading,   setLoading]   = useState(false);
  const [pitch,     setPitch]     = useState<Pitch | null>(null);
  const [genre,     setGenre]     = useState(initGenre);
  const [tone,      setTone]      = useState(initTone);
  const [error,     setError]     = useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post(
        `/generate/pitch?project_id=${projectId}&genre=${encodeURIComponent(genre)}&tone=${encodeURIComponent(tone)}`,
        {}, accessToken
      ) as { pitch: Pitch };
      setPitch(res.pitch);
    } catch (e: any) {
      setError(e.message ?? "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="font-serif text-3xl font-light text-[var(--text-hi)] mb-1">
          Story Pitch Generator
        </h2>
        <p className="text-sm text-[var(--text-mid)]">
          Generate a structured story concept to kickstart your narrative.
        </p>
      </div>

      {/* Controls */}
      <div className="flex items-end gap-3 mb-6">
        <div>
          <label className="text-[10px] text-[var(--text-lo)] uppercase tracking-widest block mb-1">Genre</label>
          <select value={genre} onChange={e => setGenre(e.target.value)} className="ctrl-select">
            {["Fantasy","Sci-Fi","Mystery","Romance","Horror","Thriller","Literary","Historical"].map(g =>
              <option key={g} value={g}>{g}</option>
            )}
          </select>
        </div>
        <div>
          <label className="text-[10px] text-[var(--text-lo)] uppercase tracking-widest block mb-1">Tone</label>
          <select value={tone} onChange={e => setTone(e.target.value)} className="ctrl-select">
            {["Serious","Dark","Lyrical","Tense","Whimsical","Melancholic","Epic","Gritty"].map(t =>
              <option key={t} value={t}>{t}</option>
            )}
          </select>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          className="px-5 py-2 rounded-lg text-sm font-semibold bg-[var(--gold-dim)] text-[#1A1200] border border-[var(--gold)] hover:bg-[var(--gold)] transition-all disabled:opacity-50"
        >
          {loading ? "Generating…" : "✨ Generate Pitch"}
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-400 bg-red-900/15 border border-red-800/30 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {loading && <PitchSkeleton />}

      {pitch && !loading && (
        <div className="glass rounded-2xl overflow-hidden relative animate-fade-in">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--gold)]/40 to-transparent" />

          <div className="p-6">
            <h3 className="font-serif text-2xl text-[var(--gold)] mb-5">{pitch.title}</h3>

            <div className="space-y-4">
              {[
                ["SETTING",       pitch.setting],
                ["PROTAGONIST",   pitch.protagonist],
                ["CONFLICT",      pitch.conflict],
                ["TWIST",         pitch.twist],
              ].map(([label, val]) => (
                <div key={label}>
                  <p className="text-[10px] font-bold text-[var(--text-lo)] uppercase tracking-widest mb-1">{label}</p>
                  <p className="text-sm text-[var(--text-hi)] leading-relaxed">{val}</p>
                </div>
              ))}

              <div className="pt-4 border-t border-[var(--border)]">
                <p className="text-[10px] font-bold text-[var(--text-lo)] uppercase tracking-widest mb-1">OPENING LINE</p>
                <p className="font-serif text-base text-[var(--gold)] italic leading-relaxed">
                  "{pitch.opening_line}"
                </p>
              </div>
            </div>

            <button
              onClick={() => onUsePitch(pitch)}
              className="mt-6 w-full py-3 rounded-xl text-sm font-semibold text-[var(--teal-lt)] transition-all hover:opacity-90"
              style={{ background: "var(--teal)", border: "1px solid rgba(160,228,196,0.3)", boxShadow: "0 4px 16px rgba(26,107,80,0.3)" }}
            >
              🚀 Start Writing This Story
            </button>
          </div>
        </div>
      )}

      {!pitch && !loading && (
        <div className="text-center py-20">
          <div className="text-4xl mb-4 animate-float">💡</div>
          <p className="font-serif text-xl text-[var(--text-hi)] mb-2">No idea yet? Let AI spark one.</p>
          <p className="text-sm text-[var(--text-mid)]">Choose a genre and tone, then generate a structured premise.</p>
        </div>
      )}

      <style jsx>{`
        .ctrl-select {
          background: rgba(8,8,12,0.8);
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 8px;
          padding: 8px 32px 8px 12px;
          font-size: 13px;
          color: var(--text-hi);
          outline: none;
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%235A5248'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 10px center;
        }
        .ctrl-select:focus { border-color: var(--gold); }
      `}</style>
    </div>
  );
}

function PitchSkeleton() {
  return (
    <div className="glass rounded-2xl p-6 space-y-5">
      <div className="h-6 skeleton rounded w-1/3" />
      {[0,1,2,3,4].map(i => (
        <div key={i}>
          <div className="h-2 skeleton rounded w-16 mb-2" />
          <div className="h-3 skeleton rounded w-full mb-1" />
          <div className="h-3 skeleton rounded w-3/4" />
        </div>
      ))}
    </div>
  );
}
