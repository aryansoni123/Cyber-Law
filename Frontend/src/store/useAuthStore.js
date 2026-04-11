import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  user: {
    name: 'Arin Soni',
    email: 'arin.soni@cyberlaw.com',
  },
  role: 'USER', // 'USER' | 'ADMIN'
  isAuthenticated: true,
  
  setRole: (role) => set({ role }),
  login: (user) => set({ user, isAuthenticated: true }),
  logout: () => set({ user: null, isAuthenticated: false, role: 'USER' }),
}));
