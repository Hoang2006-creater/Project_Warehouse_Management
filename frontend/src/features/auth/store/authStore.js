import { create } from 'zustand';

/**
 * Stores JWT Access Token strictly in application memory (never localStorage).
 * Refresh Token is managed exclusively via HttpOnly Cookie by the Backend.
 */
export const useAuthStore = create((set) => ({
  accessToken: null,
  user: null,
  isAuthenticated: false,
  isAuthInitialized: false,

  setSession: (accessToken, user) =>
    set({
      accessToken,
      user,
      isAuthenticated: true,
      isAuthInitialized: true,
    }),

  setUser: (user) =>
    set((state) => ({
      user,
      isAuthenticated: Boolean(state.accessToken && user),
    })),

  clearSession: () =>
    set({
      accessToken: null,
      user: null,
      isAuthenticated: false,
      isAuthInitialized: true,
    }),

  markInitialized: () =>
    set({
      isAuthInitialized: true,
    }),
}));
