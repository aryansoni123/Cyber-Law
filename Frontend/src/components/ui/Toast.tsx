import { useEffect, useState } from 'react'
import { CheckCircle, X } from 'lucide-react'
import { useUIStore } from '@/store/uiStore'

export function Toast() {
  const { toast, clearToast } = useUIStore()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (toast) {
      requestAnimationFrame(() => setVisible(true))
    } else {
      setVisible(false)
    }
  }, [toast])

  if (!toast) return null

  return (
    <div className="toast-container" role="status" aria-live="polite">
      <div
        className="flex items-center gap-3 px-4 py-3 rounded-skeuo skeuo-surface"
        style={{
          minWidth: '220px',
          maxWidth: '360px',
          transform: visible ? 'translateY(0) scale(1)' : 'translateY(12px) scale(0.97)',
          opacity: visible ? 1 : 0,
          transition: 'transform 0.22s cubic-bezier(0.34,1.2,0.64,1), opacity 0.18s ease',
        }}
      >
        <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--color-gold)' }} aria-hidden="true" />
        <p className="flex-1 text-sm font-body" style={{ color: 'var(--color-text-primary)' }}>{toast}</p>
        <button onClick={clearToast} aria-label="Dismiss" className="skeuo-btn-ghost p-1 flex-shrink-0 rounded">
          <X className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
