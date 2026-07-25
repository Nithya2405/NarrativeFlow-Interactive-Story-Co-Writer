"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/store/auth";
import { ApiError } from "@/lib/api";

type Mode = "login" | "register";

export default function AuthPage() {
  const router = useRouter();
  const { login, register, isLoading } = useAuthStore();

  const [mode, setMode]           = useState<Mode>("login");
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [fullName, setFullName]   = useState("");
  const [error, setError]         = useState<string | null>(null);
  const [showPass, setShowPass]   = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password, fullName || undefined);
      }
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0 -z-10"
        style={{
          background: "radial-gradient(ellipse at 30% 20%, rgba(201,168,76,0.06) 0%, transparent 60%), radial-gradient(ellipse at 70% 80%, rgba(26,107,80,0.05) 0%, transparent 60%)",
        }}
      />

      {/* Card */}
      <div className="w-full max-w-md mx-4 glass rounded-2xl p-8 shadow-2xl gold-top-rule relative overflow-hidden animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3 animate-float inline-block">✒️</div>
          <h1 className="font-serif text-3xl font-light text-[var(--gold)] tracking-wide">
            NarrativeFlow
          </h1>
          <p className="text-[var(--text-mid)] text-sm mt-1">
            {mode === "login" ? "Welcome back, writer." : "Begin your story."}
          </p>
        </div>

        {/* Tab toggle */}
        <div className="flex rounded-lg bg-[rgba(255,255,255,0.04)] p-1 mb-6">
          {(["login", "register"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setError(null); }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                mode === m
                  ? "bg-[var(--gold-dim)] text-[#1A1200] shadow-sm"
                  : "text-[var(--text-mid)] hover:text-[var(--text-hi)]"
              }`}
            >
              {m === "login" ? "Sign In" : "Create Account"}
            </button>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-xs font-medium text-[var(--text-lo)] uppercase tracking-widest mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="w-full bg-[rgba(8,8,12,0.8)] border border-[var(--border)] rounded-lg px-4 py-3 text-sm text-[var(--text-hi)] placeholder-[var(--text-lo)] focus:outline-none focus:border-[var(--gold)] focus:ring-1 focus:ring-[var(--gold)]/30 transition-all"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-lo)] uppercase tracking-widest mb-1.5">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
              className="w-full bg-[rgba(8,8,12,0.8)] border border-[var(--border)] rounded-lg px-4 py-3 text-sm text-[var(--text-hi)] placeholder-[var(--text-lo)] focus:outline-none focus:border-[var(--gold)] focus:ring-1 focus:ring-[var(--gold)]/30 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-lo)] uppercase tracking-widest mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={8}
                className="w-full bg-[rgba(8,8,12,0.8)] border border-[var(--border)] rounded-lg px-4 py-3 pr-12 text-sm text-[var(--text-hi)] placeholder-[var(--text-lo)] focus:outline-none focus:border-[var(--gold)] focus:ring-1 focus:ring-[var(--gold)]/30 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-lo)] hover:text-[var(--text-mid)] text-xs"
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {mode === "login" && (
            <div className="text-right">
              <button
                type="button"
                className="text-xs text-[var(--text-lo)] hover:text-[var(--gold)] transition-colors"
              >
                Forgot password?
              </button>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="bg-red-900/20 border border-red-800/40 rounded-lg px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-lg text-sm font-semibold bg-gradient-to-r from-[var(--gold-dim)] to-[var(--gold)] text-[#1A1200] hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            style={{ boxShadow: "0 4px 20px rgba(201,168,76,0.25)" }}
          >
            {isLoading
              ? "Please wait…"
              : mode === "login"
              ? "Sign In"
              : "Create Account"}
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-xs text-[var(--text-lo)] mt-6">
          {mode === "login" ? "New to NarrativeFlow? " : "Already have an account? "}
          <button
            onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(null); }}
            className="text-[var(--gold)] hover:underline"
          >
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
