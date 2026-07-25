"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { api } from "@/lib/api";
import { StorySidebar } from "@/components/story/StorySidebar";
import { MessageList } from "@/components/story/MessageList";
import { InputBar } from "@/components/story/InputBar";
import { StoryStats } from "@/components/story/StoryStats";
import { PitchPanel } from "@/components/story/PitchPanel";
import { CharacterPanel } from "@/components/character/CharacterPanel";

export interface Message {
  id:         number;
  role:       "user" | "assistant";
  content:    string;
  word_count: number;
  created_at: string;
}

export interface Project {
  id:          number;
  title:       string;
  genre:       string;
  tone:        string;
  synopsis:    string | null;
  directives:  string | null;
  warm_memory: string | null;
  word_count:  number;
  model:       string;
  is_archived: boolean;
}

export type Panel = "story" | "cast" | "pitch";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export default function StoryWorkspace() {
  const { id }          = useParams<{ id: string }>();
  const router          = useRouter();
  const { accessToken } = useAuthStore();

  const [project,    setProject]    = useState<Project | null>(null);
  const [messages,   setMessages]   = useState<Message[]>([]);
  const [streaming,  setStreaming]   = useState(false);
  const [streamText, setStreamText] = useState("");
  const [panel,      setPanel]      = useState<Panel>("story");
  const [wordLimit,  setWordLimit]   = useState(400);
  const [loading,    setLoading]     = useState(true);
  const [models,     setModels]      = useState<string[]>([]);
  const [ollamaOk,   setOllamaOk]    = useState(true);

  const abortRef    = useRef<AbortController | null>(null);
  const bottomRef   = useRef<HTMLDivElement>(null);

  /* ── load project + messages ─────────────────────────────────────────── */
  useEffect(() => {
    if (!accessToken) { router.push("/auth"); return; }
    Promise.all([
      api.get(`/projects/${id}`, accessToken),
      api.get(`/projects/${id}/messages`, accessToken),
      api.get(`/generate/health`, accessToken),
      api.get(`/generate/models`, accessToken),
    ]).then(([proj, msgs, health, modelData]) => {
      setProject(proj as Project);
      setMessages(msgs as Message[]);
      setOllamaOk((health as any).ollama_online);
      setModels(((modelData as any).models ?? []) as string[]);
    }).catch(() => {})
      .finally(() => setLoading(false));
  }, [id, accessToken]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamText]);

  /* ── streaming via fetch + ReadableStream ────────────────────────────── */
  const generate = useCallback(async (prompt: string, isContinue = false) => {
    if (!accessToken || streaming) return;
    setStreaming(true);
    setStreamText("");

    abortRef.current = new AbortController();
    const body = JSON.stringify({
      project_id:  Number(id),
      prompt,
      is_continue: isContinue,
      word_limit:  wordLimit,
    });

    try {
      const res = await fetch(`${BASE}/generate/stream`, {
        method:  "POST",
        headers: {
          "Content-Type":  "application/json",
          "Authorization": `Bearer ${accessToken}`,
        },
        body,
        signal: abortRef.current.signal,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!res.body) throw new Error("No body");

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let full      = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        /* SSE lines: "data: {json}\n\n" or "data: [DONE]\n\n" */
        const lines = text.split("\n").filter(l => l.startsWith("data:"));
        for (const line of lines) {
          const raw = line.slice(5).trim();
          if (raw === "[DONE]") break;
          try {
            const parsed = JSON.parse(raw);
            const token  = parsed.token ?? "";
            full += token;
            setStreamText(full);
          } catch {}
        }
      }

      /* Persist as message locally (backend already saved it) */
      const aiMsg: Message = {
        id:         Date.now(),
        role:       "assistant",
        content:    full,
        word_count: full.split(" ").length,
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, aiMsg]);
      setStreamText("");

      /* Refresh project word count */
      api.get(`/projects/${id}`, accessToken).then(p => setProject(p as Project));

    } catch (err: any) {
      if (err.name !== "AbortError") {
        setStreamText("⚠️ Generation failed. Is Ollama running?");
      }
    } finally {
      setStreaming(false);
    }
  }, [accessToken, id, streaming, wordLimit]);

  const handleSubmit = async (prompt: string) => {
    if (!prompt.trim()) return;
    const userMsg: Message = {
      id:         Date.now(),
      role:       "user",
      content:    prompt,
      word_count: prompt.split(" ").length,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    await generate(prompt, false);
  };

  const handleContinue    = () => generate("", true);
  const handleStopStream  = () => abortRef.current?.abort();

  const handleRegenerate = async () => {
    const res = await api.post(`/generate/regenerate`, { project_id: Number(id), word_limit: wordLimit }, accessToken);
    if ((res as any).last_user_prompt) {
      setMessages(prev => {
        const copy = [...prev];
        // Remove last assistant message
        for (let i = copy.length - 1; i >= 0; i--) {
          if (copy[i].role === "assistant") { copy.splice(i, 1); break; }
        }
        return copy;
      });
      await generate((res as any).last_user_prompt, false);
    }
  };

  const handleClear = async () => {
    await api.delete(`/projects/${id}/messages`, accessToken);
    setMessages([]);
    setProject(prev => prev ? { ...prev, word_count: 0, warm_memory: null } : prev);
  };

  const handleExport = async (format: "txt" | "pdf") => {
    const blob = await api.post(`/export/`, { project_id: Number(id), format }, accessToken) as Blob;
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `${project?.title ?? "story"}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleProjectUpdate = async (updates: Partial<Project>) => {
    const updated = await api.patch(`/projects/${id}`, updates, accessToken) as Project;
    setProject(updated);
  };

  if (loading) return <LoadingScreen />;
  if (!project) return <div className="flex items-center justify-center h-screen text-[var(--text-lo)]">Project not found.</div>;

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-base)]">
      {/* ── Left Sidebar ───────────────────────────────────────────────── */}
      <StorySidebar
        project={project}
        onProjectUpdate={handleProjectUpdate}
        ollamaOk={ollamaOk}
        models={models}
        wordLimit={wordLimit}
        onWordLimitChange={setWordLimit}
        onBack={() => router.push("/dashboard")}
      />

      {/* ── Centre: chat + input ────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Top bar */}
        <TopBar project={project} panel={panel} onPanelChange={setPanel} />

        {/* Panel content */}
        {panel === "cast" ? (
          <CharacterPanel projectId={Number(id)} accessToken={accessToken!} />
        ) : panel === "pitch" ? (
          <PitchPanel
            projectId={Number(id)}
            accessToken={accessToken!}
            genre={project.genre}
            tone={project.tone}
            onUsePitch={(p) => handleProjectUpdate({ title: p.title, synopsis: p.setting })}
          />
        ) : (
          <>
            <MessageList
              messages={messages}
              streamText={streamText}
              streaming={streaming}
            />
            <div ref={bottomRef} />
            <InputBar
              streaming={streaming}
              onSubmit={handleSubmit}
              onContinue={handleContinue}
              onRegenerate={handleRegenerate}
              onStop={handleStopStream}
              onClear={handleClear}
              onExport={handleExport}
            />
          </>
        )}
      </div>

      {/* ── Right Stats panel ───────────────────────────────────────────── */}
      <StoryStats
        project={project}
        messages={messages}
        streaming={streaming}
      />
    </div>
  );
}

function TopBar({ project, panel, onPanelChange }: {
  project: Project;
  panel:   Panel;
  onPanelChange: (p: Panel) => void;
}) {
  const GENRE_ICONS: Record<string, string> = {
    Fantasy: "⚔️", "Sci-Fi": "🚀", Mystery: "🔍", Romance: "💫", Horror: "🩸",
  };
  return (
    <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--border)] bg-[rgba(9,9,13,0.7)] backdrop-blur shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <h2 className="font-serif text-lg text-[var(--text-hi)] truncate">{project.title}</h2>
        <span className="text-sm text-[var(--gold)] shrink-0">
          {GENRE_ICONS[project.genre] ?? "📖"} {project.genre}
        </span>
      </div>
      <div className="flex gap-1 shrink-0">
        {([["story","💬 Story"],["cast","👤 Cast"],["pitch","💡 Pitch"]] as [Panel,string][]).map(([p, label]) => (
          <button
            key={p}
            onClick={() => onPanelChange(p)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              panel === p
                ? "bg-[var(--gold-dim)] text-[#1A1200] border border-[var(--gold)]"
                : "text-[var(--text-mid)] hover:bg-[rgba(255,255,255,0.06)] hover:text-[var(--text-hi)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex items-center justify-center h-screen bg-[var(--bg-base)]">
      <div className="text-center">
        <div className="text-4xl mb-4 animate-float">✒️</div>
        <p className="text-[var(--text-mid)] text-sm">Loading your story…</p>
      </div>
    </div>
  );
}
