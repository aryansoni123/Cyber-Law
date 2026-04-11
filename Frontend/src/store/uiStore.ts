import { create } from 'zustand'

interface UIStore {
  kbOpen:      boolean
  sidebarOpen: boolean
  toast:       string | null
  openKB:       () => void
  closeKB:      () => void
  toggleSidebar:() => void
  showToast:    (msg: string) => void
  clearToast:   () => void
}

export const useUIStore = create<UIStore>()((set) => ({
  kbOpen:      false,
  sidebarOpen: true,
  toast:       null,

  openKB:        () => set({ kbOpen: true }),
  closeKB:       () => set({ kbOpen: false }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  showToast: (msg) => {
    set({ toast: msg })
    setTimeout(() => set({ toast: null }), 3500)
  },
  clearToast: () => set({ toast: null }),
}))
