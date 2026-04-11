import { motion } from 'framer-motion'
import { Clock, MessageSquare } from 'lucide-react'
import type { QueryLogItem } from '@/api/types'

interface ChatHistoryProps {
  history: QueryLogItem[]
  isLoading: boolean
}

function groupByTime(items: QueryLogItem[]): Record<string, QueryLogItem[]> {
  const now   = Date.now()
  const day   = 86_400_000
  const groups: Record<string, QueryLogItem[]> = {
    Today:     [],
    Yesterday: [],
    Earlier:   [],
  }
  for (const item of items) {
    const age = now - item.created_at * 1000
    if      (age < day)     groups['Today'].push(item)
    else if (age < 2 * day) groups['Yesterday'].push(item)
    else                     groups['Earlier'].push(item)
  }
  return groups
}

function truncate(str: string, n: number) {
  return str.length > n ? str.slice(0, n) + '…' : str
}

export function ChatHistory({ history, isLoading }: ChatHistoryProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 py-2" aria-label="Loading history">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-9 rounded-lg" />
        ))}
      </div>
    )
  }

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-6 opacity-50">
        <MessageSquare className="w-5 h-5" style={{ color: 'var(--color-text-muted)' }} aria-hidden="true" />
        <p className="text-xs font-body" style={{ color: 'var(--color-text-muted)' }}>
          No queries yet
        </p>
      </div>
    )
  }

  const groups = groupByTime(history)

  return (
    <div className="flex flex-col gap-1" role="list" aria-label="Chat history">
      {Object.entries(groups).map(([label, items]) =>
        items.length > 0 ? (
          <div key={label} className="flex flex-col gap-0.5">
            <div
              className="flex items-center gap-1.5 px-2 py-1 mt-2"
            >
              <Clock className="w-2.5 h-2.5 flex-shrink-0" style={{ color: 'var(--color-text-muted)' }} aria-hidden="true" />
              <span
                className="font-mono text-xs uppercase tracking-widest"
                style={{ color: 'var(--color-text-muted)', fontSize: '0.6rem' }}
              >
                {label}
              </span>
            </div>
            {items.map((item, idx) => (
              <motion.button
                key={item.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04 }}
                role="listitem"
                aria-label={`Query: ${item.query}`}
                className="
                  w-full text-left px-3 py-2 rounded-lg text-xs
                  transition-all duration-150 group cursor-pointer
                "
                style={{ color: 'var(--color-text-secondary)' }}
                whileHover={{
                  backgroundColor: 'rgba(201,168,76,0.08)',
                  x: 2,
                }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="font-body leading-tight">
                  {truncate(item.query, 48)}
                </div>
                <div
                  className="font-mono mt-0.5"
                  style={{ color: 'var(--color-text-muted)', fontSize: '0.6rem' }}
                >
                  {item.intent_label?.replace(/_/g, ' ')} · {item.duration_ms}ms
                </div>
              </motion.button>
            ))}
          </div>
        ) : null
      )}
    </div>
  )
}
