import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '@/lib/api';
import { User } from '@paisen/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User | null) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,

      login: async (email: string, password: string) => {
        const response = await api.post('/auth/login', { email, password });
        const { user, accessToken } = response.data;

        // Set token in axios defaults
        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

        set({
          user,
          accessToken,
          isAuthenticated: true,
        });
      },

      register: async (email: string, password: string, name?: string) => {
        const response = await api.post('/auth/register', { email, password, name });
        const { user, accessToken } = response.data;

        // Set token in axios defaults
        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

        set({
          user,
          accessToken,
          isAuthenticated: true,
        });
      },

      logout: () => {
        delete api.defaults.headers.common['Authorization'];
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
        });
      },

      setUser: (user: User | null) => {
        set({ user });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        // Restore token to axios when rehydrating
        if (state?.accessToken) {
          api.defaults.headers.common['Authorization'] = `Bearer ${state.accessToken}`;
        }
      },
    },
  ),
);
