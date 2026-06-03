import { motion } from 'framer-motion'
import { Menu, Scale, Wifi, WifiOff } from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import { usePing } from '@/api/queries'
import { API_BASE_URL } from '@/config/api'

export function Topbar() {
  const { toggleSidebar } = useUIStore()
  const { data: ping, isError, isFetching } = usePing()

  const isOnline = !isError && ping?.status === 'ok'

  return (
    <>
      {isError && !isFetching && (
        <div className="offline-banner" role="alert">
          Backend Offline — responses require a running server at {API_BASE_URL}
        </div>
      )}
      <header
        className="flex items-center justify-between px-4 border-b flex-shrink-0"
        style={{
          height: 'var(--topbar-height)',
          background: 'linear-gradient(180deg, var(--color-cream) 0%, var(--color-parchment) 100%)',
          borderColor: 'rgba(201,168,76,0.2)',
          boxShadow: '0 2px 8px rgba(180,155,80,0.12)',
        }}
        aria-label="CyberLex top navigation bar"
      >
        {/* Left: Sidebar toggle + Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSidebar}
            aria-label="Toggle sidebar navigation"
            className="skeuo-btn-ghost p-2 rounded-lg flex items-center justify-center"
          >
            <Menu className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{
                background: 'linear-gradient(145deg, #E8C96A, #C9A84C)',
                boxShadow: '2px 2px 6px #9A7830, -1px -1px 3px #F0D880',
              }}
              aria-hidden="true"
            >
              <Scale className="w-4 h-4" style={{ color: '#3A2E18' }} aria-hidden="true" />
            </div>
            <span
              className="font-display font-bold text-lg tracking-tight"
              style={{ color: 'var(--color-text-primary)' }}
            >
              CyberLex
            </span>
            <span
              className="font-mono text-xs px-1.5 py-0.5 rounded"
              style={{
                background: 'rgba(201,168,76,0.12)',
                color: 'var(--color-text-muted)',
                border: '1px solid rgba(201,168,76,0.25)',
                fontSize: '0.6rem',
                letterSpacing: '0.08em',
              }}
            >
              ENTERPRISE
            </span>
          </div>
        </div>

        {/* Right: Connection status */}
        <div className="flex items-center gap-2">
          <motion.div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
            style={{
              background: isOnline
                ? 'rgba(74,158,110,0.1)'
                : 'rgba(196,83,42,0.1)',
              border: `1px solid ${isOnline ? 'rgba(74,158,110,0.3)' : 'rgba(196,83,42,0.3)'}`,
            }}
            animate={{ opacity: isFetching ? 0.7 : 1 }}
          >
            {isOnline ? (
              <Wifi className="w-3 h-3" style={{ color: '#2E7D52' }} aria-label="Backend online" />
            ) : (
              <WifiOff className="w-3 h-3" style={{ color: '#9B3A1A' }} aria-label="Backend offline" />
            )}
            <span
              className="font-mono text-xs font-medium"
              style={{ color: isOnline ? '#2E7D52' : '#9B3A1A', fontSize: '0.7rem' }}
            >
              {isFetching ? 'Checking...' : isOnline ? 'Online' : 'Offline'}
            </span>
          </motion.div>
        </div>
      </header>
    </>
  )
}
