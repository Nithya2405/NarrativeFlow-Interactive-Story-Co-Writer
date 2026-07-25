"use client";

import { useState, useRef, useEffect } from "react";

interface Props {
  streaming:    boolean;
  onSubmit:     (prompt: string) => void;
  onContinue:   () => void;
  onRegenerate: () => void;
  onStop:       () => void;
  onClear:      () => void;
  onExport:     (format: "txt" | "pdf") => void;
}

export function InputBar({ streaming, onSubmit, onContinue, onRegenerate, onStop, onClear, onExport }: Props) {
  const [value,       setValue]       = useState("");
  const [exportOpen,  setExportOpen]  = useState(false);
  const textareaRef   = useRef<HTMLTextAreaElement>(null);

  /* Auto-resize textarea */
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  const handleGenerate = () => {
    if (streaming) { onStop(); return; }
    if (!value.trim()) return;
    onSubmit(value.trim());
    setValue("");
  };

  return (
    <div
      className="shrink-0 border-t border-[var(--border)] bg-[rgba(9,9,13,0.9)] backdrop-blur px-5 py-3"
      style={{ boxShadow: "0 -4px 20px rgba(0,0,0,0.3)" }}
    >
      {/* Textarea */}
      <div
        className="flex items-end gap-3 rounded-xl px-4 py-3 mb-3 transition-all"
        style={{
          background: "rgba(8,8,12,0.8)",
          border: "1px solid rgba(255,255,255,0.09)",
        }}
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe a scene, name a character, or say 'Begin the story…'"
          rows={1}
          className="flex-1 bg-transparent text-sm text-[var(--text-hi)] placeholder-[var(--text-lo)] resize-none outline-none leading-relaxed"
          style={{ fontFamily: "var(--font-dm-sans)" }}
        />
        <span className="text-[10px] text-[var(--text-lo)] shrink-0 pb-0.5">⏎ Enter</span>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Primary: Generate / Stop */}
        <ActionBtn
          onClick={handleGenerate}
          primary
          disabled={!streaming && !value.trim()}
        >
          {streaming ? "⬛ Stop" : "✨ Generate"}
        </ActionBtn>

        <ActionBtn onClick={onContinue} disabled={streaming}>▶ Continue</ActionBtn>
        <ActionBtn onClick={onRegenerate} disabled={streaming}>🔄 Regenerate</ActionBtn>
        <ActionBtn onClick={onClear} disabled={streaming} danger>🗑 Clear</ActionBtn>

        {/* Export dropdown */}
        <div className="relative ml-auto">
          <ActionBtn onClick={() => setExportOpen(v => !v)}>
            📤 Export ▾
          </ActionBtn>
          {exportOpen && (
            <div
              className="absolute bottom-full right-0 mb-1 rounded-lg overflow-hidden text-sm shadow-xl z-20"
              style={{ background: "rgba(16,14,10,0.97)", border: "1px solid rgba(255,255,255,0.10)" }}
            >
              {[["txt","📄 Plain Text"],["pdf","📑 PDF Manuscript"]]
                .map(([fmt, label]) => (
                  <button
                    key={fmt}
                    className="block w-full text-left px-4 py-2.5 text-xs text-[var(--text-mid)] hover:bg-[rgba(201,168,76,0.10)] hover:text-[var(--text-hi)] transition-colors whitespace-nowrap"
                    onClick={() => { onExport(fmt as "txt" | "pdf"); setExportOpen(false); }}
                  >
                    {label}
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Hint */}
      <p className="text-center text-[10px] text-[var(--text-lo)] mt-2">
        Shift+Enter for new line · Enter to generate
      </p>
    </div>
  );
}

function ActionBtn({
  children, onClick, primary, danger, disabled,
}: {
  children:  React.ReactNode;
  onClick:   () => void;
  primary?:  boolean;
  danger?:   boolean;
  disabled?: boolean;
}) {
  const base = "px-3 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed";
  const cls  = primary
    ? `${base} bg-[var(--gold-dim)] text-[#1A1200] border border-[var(--gold)] hover:bg-[var(--gold)] active:scale-[0.98]`
    : danger
    ? `${base} bg-[rgba(180,30,30,0.15)] text-red-400 border border-[rgba(180,30,30,0.3)] hover:bg-[rgba(180,30,30,0.25)]`
    : `${base} bg-[rgba(255,255,255,0.04)] text-[var(--text-mid)] border border-[var(--border)] hover:bg-[rgba(255,255,255,0.08)] hover:text-[var(--text-hi)]`;
  return (
    <button className={cls} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}
