/**
 * Zustand auth store.
 * Persists tokens in localStorage, auto-refreshes on 401.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { api } from "@/lib/api";

export interface User {
  id: number;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName?: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
  setTokens: (access: string, refresh: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,

      setTokens: (access, refresh) => {
        set({ accessToken: access, refreshToken: refresh });
      },

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const data = await api.post("/auth/login", { email, password });
          set({
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
          });
          await get().fetchMe();
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (email, password, fullName) => {
        set({ isLoading: true });
        try {
          const data = await api.post("/auth/register", {
            email,
            password,
            full_name: fullName,
          });
          set({
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
          });
          await get().fetchMe();
        } finally {
          set({ isLoading: false });
        }
      },

      logout: async () => {
        const { accessToken } = get();
        if (accessToken) {
          try {
            await api.post("/auth/logout", {}, accessToken);
          } catch {}
        }
        set({ user: null, accessToken: null, refreshToken: null });
      },

      fetchMe: async () => {
        const { accessToken } = get();
        if (!accessToken) return;
        const user = await api.get("/auth/me", accessToken);
        set({ user });
      },
    }),
    {
      name: "narrativeflow-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        accessToken:  s.accessToken,
        refreshToken: s.refreshToken,
        user:         s.user,
      }),
    }
  )
);
