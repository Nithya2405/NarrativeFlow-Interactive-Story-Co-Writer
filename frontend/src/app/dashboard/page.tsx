"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { api, ApiError } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";

interface Project {
  id:         number;
  title:      string;
  genre:      string;
  word_count: number;
  updated_at: string;
}

const GENRE_ICONS: Record<string, string> = {
  Fantasy:  "⚔️",
  "Sci-Fi": "🚀",
  Mystery:  "🔍",
  Romance:  "💫",
  Horror:   "🩸",
  default:  "📖",
};

export default function DashboardPage() {
  const router = useRouter();
  const { user, accessToken, logout } = useAuthStore();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading]   = useState(true);
  const [creating, setCreating] = useState(false);
  const [showNew, setShowNew]   = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newGenre, setNewGenre] = useState("Fantasy");

  useEffect(() => {
    if (!accessToken) { router.push("/auth"); return; }
    loadProjects();
  }, [accessToken]);

  const loadProjects = async () => {
    try {
      const data = await api.get("/projects/", accessToken);
      setProjects(data as Project[]);
    } catch {
      // handle error
    } finally {
      setLoading(false);
    }
  };

  const createProject = async () => {
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const proj = await api.post("/projects/", { title: newTitle, genre: newGenre }, accessToken);
      router.push(`/story/${(proj as Project).id}`);
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/auth");
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* ── Sidebar ──────────────────────────────────────────────────────── */}
      <aside className="w-60 flex-shrink-0 bg-[var(--bg-sidebar)] border-r border-[var(--border)] flex flex-col">
        {/* Logo */}
        <div className="p-5 border-b border-[var(--border)]">
          <span className="font-serif text-xl text-[var(--gold)] tracking-wide">✒️ NarrativeFlow</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {[
            { icon: "⊞", label: "Dashboard",  href: "/dashboard",   active: true  },
            { icon: "📚", label: "My Stories", href: "/dashboard",   active: false },
            { icon: "👤", label: "Characters", href: "/characters",  active: false },
            { icon: "⚙️", label: "Settings",   href: "/settings",    active: false },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => router.push(item.href)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                item.active
                  ? "bg-[rgba(201,168,76,0.12)] text-[var(--gold)] border border-[rgba(201,168,76,0.25)]"
                  : "text-[var(--text-mid)] hover:bg-[rgba(255,255,255,0.04)] hover:text-[var(--text-hi)]"
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        {/* User + Logout */}
        <div className="p-4 border-t border-[var(--border)]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-[var(--teal)] flex items-center justify-center text-sm font-bold text-[var(--teal-lt)]">
              {user?.full_name?.[0] ?? user?.email?.[0]?.toUpperCase() ?? "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-[var(--text-hi)] truncate">
                {user?.full_name ?? "Writer"}
              </p>
              <p className="text-xs text-[var(--text-lo)] truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full text-xs text-[var(--text-lo)] hover:text-red-400 transition-colors py-1.5 rounded flex items-center gap-2"
          >
            <span>↪</span> Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main ─────────────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[rgba(9,9,13,0.9)] backdrop-blur border-b border-[var(--border)] px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl font-light text-[var(--text-hi)]">
              Good {greeting()}, {user?.full_name?.split(" ")[0] ?? "Writer"}.
            </h1>
            <p className="text-sm text-[var(--text-mid)]">
              {projects.length} story{projects.length !== 1 ? "s" : ""}
              {projects.length > 0 &&
                ` · ${projects.reduce((s, p) => s + p.word_count, 0).toLocaleString()} words written`}
            </p>
          </div>
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-[var(--gold-dim)] to-[var(--gold)] text-[#1A1200] hover:opacity-90 transition-all"
            style={{ boxShadow: "0 3px 16px rgba(201,168,76,0.25)" }}
          >
            ＋ New Story
          </button>
        </div>

        {/* Content */}
        <div className="px-8 py-8">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1,2,3].map(i => (
                <div key={i} className="h-40 skeleton rounded-xl" />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <EmptyState onNew={() => setShowNew(true)} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((p) => (
                <ProjectCard
                  key={p.id}
                  project={p}
                  onClick={() => router.push(`/story/${p.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* ── New story modal ───────────────────────────────────────────────── */}
      {showNew && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass rounded-2xl p-6 w-full max-w-sm mx-4 gold-top-rule relative animate-fade-in">
            <h2 className="font-serif text-xl text-[var(--text-hi)] mb-4">New Story</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-[var(--text-lo)] uppercase tracking-widest block mb-1.5">
                  Title
                </label>
                <input
                  autoFocus
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && createProject()}
                  placeholder="The story's working title…"
                  className="w-full bg-[rgba(8,8,12,0.8)] border border-[var(--border)] rounded-lg px-4 py-3 text-sm text-[var(--text-hi)] placeholder-[var(--text-lo)] focus:outline-none focus:border-[var(--gold)] transition-all"
                />
              </div>
              <div>
                <label className="text-xs text-[var(--text-lo)] uppercase tracking-widest block mb-1.5">
                  Genre
                </label>
                <select
                  value={newGenre}
                  onChange={e => setNewGenre(e.target.value)}
                  className="w-full bg-[rgba(8,8,12,0.8)] border border-[var(--border)] rounded-lg px-4 py-3 text-sm text-[var(--text-hi)] focus:outline-none focus:border-[var(--gold)] transition-all"
                >
                  {["Fantasy","Sci-Fi","Mystery","Romance","Horror","Thriller","Literary"].map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowNew(false)}
                  className="flex-1 py-2.5 rounded-lg text-sm text-[var(--text-mid)] border border-[var(--border)] hover:border-[var(--border-hi)] transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={createProject}
                  disabled={!newTitle.trim() || creating}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold bg-[var(--gold-dim)] text-[#1A1200] hover:bg-[var(--gold)] transition-all disabled:opacity-50"
                >
                  {creating ? "Creating…" : "Create"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project, onClick }: { project: Project; onClick: () => void }) {
  const icon = GENRE_ICONS[project.genre] ?? GENRE_ICONS.default;
  const ago  = formatDistanceToNow(new Date(project.updated_at), { addSuffix: true });
  return (
    <div
      onClick={onClick}
      className="glass glass-hover rounded-xl p-5 cursor-pointer relative overflow-hidden group transition-all hover:shadow-xl"
      style={{ boxShadow: "0 4px 24px rgba(0,0,0,0.3)" }}
    >
      <div className="absolute top-0 left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-[var(--gold)]/25 to-transparent" />
      <div className="flex items-start justify-between mb-3">
        <span className="text-2xl">{icon}</span>
        <span className="text-xs text-[var(--text-lo)] bg-[rgba(255,255,255,0.05)] px-2 py-0.5 rounded-full">
          {project.genre}
        </span>
      </div>
      <h3 className="font-serif text-lg text-[var(--text-hi)] group-hover:text-[var(--gold)] transition-colors mb-1 truncate">
        {project.title}
      </h3>
      <div className="flex items-center justify-between mt-4">
        <span className="text-xs text-[var(--text-lo)]">
          {project.word_count.toLocaleString()} words
        </span>
        <span className="text-xs text-[var(--text-lo)]">{ago}</span>
      </div>
      <div className="mt-3 pt-3 border-t border-[var(--border)]">
        <span className="text-xs text-[var(--gold)] font-medium group-hover:underline">
          Open story →
        </span>
      </div>
    </div>
  );
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="text-5xl mb-4 animate-float">✒️</div>
      <h2 className="font-serif text-3xl font-light text-[var(--text-hi)] mb-2">
        Your stories begin here.
      </h2>
      <p className="text-[var(--text-mid)] mb-8 max-w-sm">
        Create your first story and start collaborating with your AI co-author.
      </p>
      <button
        onClick={onNew}
        className="px-6 py-3 rounded-lg font-semibold bg-gradient-to-r from-[var(--gold-dim)] to-[var(--gold)] text-[#1A1200] hover:opacity-90 transition-all"
      >
        Create Your First Story
      </button>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}
