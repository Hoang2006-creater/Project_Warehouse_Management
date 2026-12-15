import { create } from 'zustand';

/**
 * Stores JWT Access Token strictly in application memory (never localStorage).
 * Refresh Token is managed exclusively via HttpOnly Cookie by the Backend.
 * Uses sessionEpoch + isLoggingOut to prevent stale in-flight requests from
 * restoring a session after logout.
 */
export const useAuthStore = create((set) => ({
  accessToken: null,
  user: null,
  isAuthenticated: false,
  isAuthInitialized: false,
  isLoggingOut: false,
  sessionEpoch: 0,

  setSession: (accessToken, user, expectedEpoch) =>
    set((state) => {
      if (state.isLoggingOut) {
        return state;
      }
      if (expectedEpoch !== undefined && state.sessionEpoch !== expectedEpoch) {
        return state;
      }
      return {
        accessToken,
        user,
        isAuthenticated: true,
        isAuthInitialized: true,
        isLoggingOut: false,
      };
    }),

  setUser: (user, expectedEpoch) =>
    set((state) => {
      if (state.isLoggingOut || !state.accessToken) {
        return state;
      }
      if (expectedEpoch !== undefined && state.sessionEpoch !== expectedEpoch) {
        return state;
      }
      return {
        user,
        isAuthenticated: Boolean(state.accessToken && user),
      };
    }),

  beginLogout: () =>
    set((state) => ({
      accessToken: null,
      user: null,
      isAuthenticated: false,
      isAuthInitialized: true,
      isLoggingOut: true,
      sessionEpoch: state.sessionEpoch + 1,
    })),

  finishLogout: () =>
    set({
      isLoggingOut: false,
    }),

  clearSession: (expectedEpoch) =>
    set((state) => {
      if (expectedEpoch !== undefined && state.sessionEpoch !== expectedEpoch) {
        return state;
      }
      return {
        accessToken: null,
        user: null,
        isAuthenticated: false,
        isAuthInitialized: true,
        sessionEpoch: state.sessionEpoch + 1,
      };
    }),

  markInitialized: () =>
    set({
      isAuthInitialized: true,
    }),
}));
