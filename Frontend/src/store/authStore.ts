import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'

interface AuthUser {
  name: 'Arin Soni'
  initials: 'AS'
}

interface AuthStore {
  user: AuthUser
  isAdmin: boolean
  sessionId: string
  setIsAdmin: (v: boolean) => void
  newSession: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: { name: 'Arin Soni', initials: 'AS' },
      isAdmin: false,
      sessionId: uuidv4(),
      setIsAdmin: (v) => set({ isAdmin: v }),
      newSession: () => {
        const id = uuidv4()
        localStorage.setItem('cyberlex_session_id', id)
        set({ sessionId: id })
      },
    }),
    {
      name: 'cyberlex_auth',
      onRehydrateStorage: () => (state) => {
        if (state?.sessionId) {
          localStorage.setItem('cyberlex_session_id', state.sessionId)
        }
      },
    }
  )
)
