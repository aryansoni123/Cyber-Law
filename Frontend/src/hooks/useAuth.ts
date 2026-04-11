import { useAuthStore } from '@/store/authStore'

export function useAuth() {
  const { user, isAdmin, sessionId, setIsAdmin, newSession } = useAuthStore()
  return { user, isAdmin, sessionId, setIsAdmin, newSession }
}
