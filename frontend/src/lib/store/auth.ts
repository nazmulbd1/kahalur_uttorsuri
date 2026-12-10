import { create } from "zustand";
import type { User } from "@/types";
import * as authApi from "@/lib/api/auth";

interface AuthState {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  transientError: boolean;
  fetchUser: () => Promise<void>;
  login: (
    identifier: string,
    password: string
  ) => Promise<{ success: boolean; message: string; code?: string; user?: User | null }>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
}

let activeFetchPromise: Promise<void> | null = null;

function clearMockCookie() {
  if (typeof window !== "undefined") {
    document.cookie =
      "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  isAuthenticated: false,
  transientError: false,

  fetchUser: async () => {
    if (activeFetchPromise) return activeFetchPromise;

    activeFetchPromise = (async () => {
      const delays = [0, 1200, 2500];
      for (let attempt = 0; attempt < delays.length; attempt++) {
        if (delays[attempt] > 0) {
          await new Promise((r) => setTimeout(r, delays[attempt]));
        }
        try {
          const res = await authApi.getMe();
          if (res.success && res.data && res.data.status === "approved") {
            set({
              user: res.data,
              isAuthenticated: true,
              loading: false,
              transientError: false,
            });
          } else if (
            res.success &&
            res.data &&
            res.data.status === "deletion_requested"
          ) {
            set({
              user: res.data,
              isAuthenticated: false,
              loading: false,
              transientError: false,
            });
          } else {
            set({
              user: null,
              isAuthenticated: false,
              loading: false,
              transientError: false,
            });
          }
          return;
        } catch (error) {
          const status = (error as { response?: { status?: number } })?.response
            ?.status;
          if (status === 401 || status === 403) {
            // প্রকৃত auth ব্যর্থতা (সেশন শেষ/বাতিল) → শুধু তখনই লগআউট
            clearMockCookie();
            set({
              user: null,
              isAuthenticated: false,
              loading: false,
              transientError: false,
            });
            return;
          }
          // Render cold-start / নেটওয়ার্ক সাময়িক ত্রুটি হলে রিট্রাই করে সেশন ধরে রাখি
          if (attempt === delays.length - 1) {
            set({ loading: false, transientError: true });
          }
        }
      }
    })().finally(() => {
      activeFetchPromise = null;
    });

    return activeFetchPromise;
  },

  login: async (identifier, password) => {
    const res = await authApi.login(identifier, password);
    if (res.success && res.data) {
      const loggedUser = res.data.user;
      const code = res.code || (res.data as { code?: string })?.code;
      if (loggedUser.status === "approved") {
        set({
          user: loggedUser,
          isAuthenticated: true,
          loading: false,
          transientError: false,
        });
        if (typeof window !== "undefined") {
          document.cookie =
            "auth_token=mock; path=/; max-age=31536000; SameSite=Lax";
        }
      } else if (loggedUser.status === "deletion_requested") {
        set({
          user: loggedUser,
          isAuthenticated: false,
          loading: false,
          transientError: false,
        });
        if (typeof window !== "undefined") {
          document.cookie =
            "auth_token=mock; path=/; max-age=31536000; SameSite=Lax";
        }
      } else {
        set({
          user: loggedUser,
          isAuthenticated: false,
          loading: false,
          transientError: false,
        });
        clearMockCookie();
      }
      return { success: true, message: res.message, code, user: loggedUser };
    }
    return { success: false, message: res.message, code: res.code };
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      set({
        user: null,
        isAuthenticated: false,
        loading: false,
        transientError: false,
      });
      clearMockCookie();
    }
  },

  setUser: (user) =>
    set({
      user,
      isAuthenticated: Boolean(user && user.status === "approved"),
    }),
}));
