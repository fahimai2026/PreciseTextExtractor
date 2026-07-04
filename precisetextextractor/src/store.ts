import { create } from 'zustand';
import { User } from 'firebase/auth';

interface AuthState {
    user: User | null;
    isAuthLoaded: boolean;
    isAdmin: boolean;
    isBackendConnected: boolean | null;
    setUser: (user: User | null, isAdmin?: boolean) => void;
    setAuthLoaded: (loaded: boolean) => void;
    setBackendConnected: (connected: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    isAuthLoaded: false,
    isAdmin: false,
    isBackendConnected: null,
    setUser: (user, isAdmin = false) => set({ user, isAdmin }),
    setAuthLoaded: (loaded) => set({ isAuthLoaded: loaded }),
    setBackendConnected: (connected) => set({ isBackendConnected: connected })
}));
