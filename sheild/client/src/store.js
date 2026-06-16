import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isLoading: false,
      activeSosId: null,

      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      setLoading: (isLoading) => set({ isLoading }),

      login: (user, token) => {
        set({ user, token });
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
      },

      logout: () => {
        set({ user: null, token: null });
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      },

      updateUser: (updatedUser) => {
        set((state) => ({
          user: { ...state.user, ...updatedUser },
        }));
      },

      setActiveSosId: (activeSosId) => set({ activeSosId }),
    }),
    {
      name: "sheild-store",
      getStorage: () => localStorage,
    }
  )
);
