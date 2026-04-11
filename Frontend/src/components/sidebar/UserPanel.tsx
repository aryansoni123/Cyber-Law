import { motion } from 'framer-motion'
import { Shield, User } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Badge } from '@/components/ui/Badge'
import { useStats } from '@/api/queries'

export function UserPanel() {
  const { user, isAdmin, setIsAdmin } = useAuthStore()
  const { data: stats } = useStats()

  const totalQueries = (stats?.stats as Record<string, unknown> | undefined)?.total_queries
  const formatted = typeof totalQueries === 'number'
    ? totalQueries.toLocaleString('en-IN')
    : '—'

  return (
    <div className="flex flex-col gap-3">
      {/* User card */}
      <div
        className="skeuo-surface p-3 flex items-center gap-3"
        aria-label="User profile"
      >
        {/* Avatar */}
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 font-display font-bold text-sm"
          style={{
            background: 'linear-gradient(145deg, #E8C96A, #C9A84C)',
            boxShadow: '2px 2px 6px #9A7830, -1px -1px 3px #F0D880',
            color: '#3A2E18',
          }}
          aria-hidden="true"
        >
          {user.initials}
        </div>
        <div className="flex-1 min-w-0">
          <p
            className="font-body font-semibold text-sm truncate"
            style={{ color: 'var(--color-text-primary)' }}
          >
            {user.name}
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <Badge variant={isAdmin ? 'admin' : 'user'}>
              {isAdmin ? 'Admin' : 'User'}
            </Badge>
          </div>
        </div>
      </div>

      {/* Role toggle */}
      <div
        className="skeuo-inset p-2.5 rounded-lg flex items-center justify-between"
        aria-label="Role toggle"
      >
        <div className="flex items-center gap-2">
          {isAdmin
            ? <Shield className="w-3.5 h-3.5" style={{ color: 'var(--color-gold)' }} aria-hidden="true" />
            : <User   className="w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} aria-hidden="true" />
          }
          <span className="font-mono text-xs" style={{ color: 'var(--color-text-secondary)' }}>
            {isAdmin ? 'Admin Mode' : 'User Mode'}
          </span>
        </div>
        <motion.button
          onClick={() => setIsAdmin(!isAdmin)}
          aria-label={`Switch to ${isAdmin ? 'user' : 'admin'} mode`}
          aria-pressed={isAdmin}
          className="relative w-10 h-5 rounded-full transition-colors duration-200 flex-shrink-0"
          style={{
            background: isAdmin
              ? 'linear-gradient(145deg, #E8C96A, #C9A84C)'
              : 'rgba(180,155,80,0.2)',
            boxShadow: isAdmin
              ? 'inset 2px 2px 4px #9A7830, inset -1px -1px 2px #F0D880'
              : 'inset 2px 2px 4px #D4C48A, inset -1px -1px 2px #FFFFFF',
          }}
          whileTap={{ scale: 0.95 }}
        >
          <motion.span
            className="absolute top-0.5 w-4 h-4 rounded-full"
            style={{
              background: '#FFF',
              boxShadow: '1px 1px 3px rgba(0,0,0,0.2)',
            }}
            animate={{ left: isAdmin ? '20px' : '2px' }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          />
        </motion.button>
      </div>

      {/* Enterprise panel */}
      <div
        className="rounded-lg p-3"
        style={{
          background: 'linear-gradient(135deg, rgba(201,168,76,0.08), rgba(248,237,192,0.4))',
          border: '1px solid rgba(201,168,76,0.25)',
        }}
        aria-label="Subscription information"
      >
        <p
          className="font-mono text-xs uppercase tracking-widest mb-1.5"
          style={{ color: 'var(--color-text-muted)', fontSize: '0.6rem' }}
        >
          Enterprise Plan
        </p>
        <p className="font-display font-bold text-base" style={{ color: 'var(--color-text-primary)' }}>
          Rs. 4,999<span className="font-body font-normal text-xs" style={{ color: 'var(--color-text-muted)' }}>/mo</span>
        </p>
        <p className="font-body text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
          {formatted} queries processed
        </p>
      </div>
    </div>
  )
}
