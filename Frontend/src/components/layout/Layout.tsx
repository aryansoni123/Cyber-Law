import React, { Suspense } from 'react'
import { Topbar }  from './Topbar'
import { Sidebar } from '@/components/sidebar/Sidebar'
import { Toast }   from '@/components/ui/Toast'
import { useUIStore } from '@/store/uiStore'

const KBOverlay = React.lazy(() =>
  import('@/components/kb/KBOverlay').then(m => ({ default: m.KBOverlay }))
)

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  const { sidebarOpen, kbOpen } = useUIStore()

  return (
    <div className="chat-layout">
      {/* Sidebar — CSS transition instead of Framer Motion */}
      <aside
        style={{
          width: sidebarOpen ? 'var(--sidebar-width)' : '0',
          overflow: 'hidden',
          flexShrink: 0,
          transition: 'width 0.22s cubic-bezier(0.4,0,0.2,1)',
          zIndex: 20,
          position: 'relative',
        }}
        aria-label="Sidebar navigation"
        aria-hidden={!sidebarOpen}
      >
        <div style={{ width: 'var(--sidebar-width)', height: '100%' }}>
          <Sidebar />
        </div>
      </aside>

      {/* Main */}
      <div className="chat-main relative">
        <Topbar />
        <main
          className="flex-1 overflow-hidden"
          style={{ height: 'calc(100vh - var(--topbar-height))' }}
        >
          {children}
        </main>
      </div>

      {/* KB Overlay (lazy loaded) */}
      {kbOpen && (
        <Suspense fallback={null}>
          <KBOverlay />
        </Suspense>
      )}

      <Toast />
    </div>
  )
}
