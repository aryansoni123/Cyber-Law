import { Search } from 'lucide-react'
import type { KBType } from '@/api/types'

interface KBFiltersProps {
  search:       string
  activeType:   KBType | 'all'
  onSearch:     (v: string) => void
  onTypeChange: (v: KBType | 'all') => void
}

const TYPES: Array<{ value: KBType | 'all'; label: string }> = [
  { value: 'all',       label: 'All'       },
  { value: 'law',       label: 'Laws'      },
  { value: 'ipc',       label: 'IPC'       },
  { value: 'real_case', label: 'Cases'     },
  { value: 'scenario',  label: 'Scenarios' },
]

export function KBFilters({ search, activeType, onSearch, onTypeChange }: KBFiltersProps) {
  return (
    <div className="flex flex-col gap-3">
      {/* Search */}
      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none"
          style={{ color: 'var(--color-text-muted)' }}
          aria-hidden="true"
        />
        <input
          id="kb-search"
          type="search"
          className="skeuo-inset w-full pl-9 pr-3 py-2 text-sm font-body outline-none"
          style={{ color: 'var(--color-text-primary)', borderRadius: 'var(--radius-sm)' }}
          placeholder="Search laws, sections, keywords..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          aria-label="Search knowledge base"
        />
      </div>

      {/* Type filter pills */}
      <div className="flex gap-1.5 flex-wrap" role="group" aria-label="Filter by type">
        {TYPES.map((t) => (
          <button
            key={t.value}
            onClick={() => onTypeChange(t.value)}
            aria-pressed={activeType === t.value}
            aria-label={`Filter by ${t.label}`}
            className="px-3 py-1 rounded-full text-xs font-mono font-medium transition-all duration-150"
            style={activeType === t.value ? {
              background: 'linear-gradient(145deg, #E8C96A, #C9A84C)',
              boxShadow: '2px 2px 5px #9A7830, -1px -1px 3px #F0D880',
              color: '#3A2E18',
              border: 'none',
            } : {
              background: 'rgba(201,168,76,0.08)',
              border: '1px solid rgba(201,168,76,0.25)',
              color: 'var(--color-text-secondary)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  )
}
