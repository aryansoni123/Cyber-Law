import { useUIStore } from '@/store/uiStore'

export function useToast() {
  const { toast, showToast, clearToast } = useUIStore()
  return { toast, showToast, clearToast }
}
