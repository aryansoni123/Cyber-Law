import { useState } from 'react'
import { ChevronDown, Edit, Trash2, CheckCircle } from 'lucide-react'
import type { KBItem } from '@/api/types'

interface KBCardProps {
  item:     KBItem
  isAdmin:  boolean
  onEdit:   (item: KBItem) => void
  onDelete: (id: number) => void
}

export function KBCard({ item, isAdmin, onEdit, onDelete }: KBCardProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div
      className="skeuo-surface rounded-skeuo p-4 flex flex-col gap-3"
      style={{ transition: 'box-shadow 0.18s ease, transform 0.18s ease' }}
      onMouseEnter={e => {
        const el = e.currentTarget
        el.style.transform = 'translateY(-2px)'
        el.style.boxShadow = '6px 6px 18px rgba(180,155,80,0.4), -3px -3px 12px rgba(255,255,255,0.85)'
      }}
      onMouseLeave={e => {
        const el = e.currentTarget
        el.style.transform = ''
        el.style.boxShadow = ''
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono font-medium type-${item.type}`}>
            {item.type.replace('_', ' ')}
          </span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono font-medium severity-${item.severity}`}>
            {item.severity}
          </span>
          {item.is_real_case && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono font-medium"
              style={{ background: 'rgba(22,163,74,0.08)', color: '#14532D', border: '1px solid rgba(22,163,74,0.22)' }}>
              <CheckCircle className="w-2.5 h-2.5" aria-hidden="true" />
              Verified
            </span>
          )}
        </div>
        <span
          className="font-mono text-xs flex-shrink-0 px-1.5 py-0.5 rounded"
          style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--color-text-muted)', border: '1px solid rgba(201,168,76,0.18)', fontSize: '0.6rem' }}
        >
          Sec {item.section}
        </span>
      </div>

      {/* Title */}
      <h3 className="font-display font-semibold text-sm leading-tight" style={{ color: 'var(--color-text-primary)' }}>
        {item.title}
      </h3>

      {/* Keywords */}
      <div className="flex flex-wrap gap-1">
        {item.keywords.slice(0, 4).map(kw => (
          <span
            key={kw}
            className="font-mono px-1.5 py-0.5 rounded"
            style={{ background: 'rgba(180,155,80,0.09)', color: 'var(--color-text-muted)', fontSize: '0.6rem' }}
          >
            {kw}
          </span>
        ))}
      </div>

      {/* Expandable description */}
      <div>
        <button
          onClick={() => setExpanded(v => !v)}
          aria-expanded={expanded}
          aria-controls={`kb-desc-${item.id}`}
          className="flex items-center gap-1 text-xs font-body"
          style={{ color: 'var(--color-text-accent)', cursor: 'pointer', background: 'none', border: 'none' }}
        >
          <svg
            className="w-3.5 h-3.5 transition-transform duration-200"
            style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
          {expanded ? 'Hide' : 'Show description'}
        </button>

        <div
          id={`kb-desc-${item.id}`}
          style={{
            maxHeight: expanded ? '500px' : '0',
            overflow: 'hidden',
            opacity: expanded ? 1 : 0,
            transition: 'max-height 0.22s ease, opacity 0.18s ease',
          }}
        >
          <p className="text-xs font-body leading-relaxed mt-2" style={{ color: 'var(--color-text-secondary)' }}>
            {item.description}
          </p>
        </div>
      </div>

      {/* Admin controls */}
      {isAdmin && (
        <div className="flex items-center gap-2 pt-2 border-t" style={{ borderColor: 'rgba(201,168,76,0.13)' }}>
          <button
            onClick={() => onEdit(item)}
            aria-label={`Edit ${item.title}`}
            className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-body skeuo-btn-ghost"
          >
            <Edit className="w-3 h-3" aria-hidden="true" /> Edit
          </button>
          <button
            onClick={() => onDelete(item.id)}
            aria-label={`Delete ${item.title}`}
            className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-body"
            style={{ background: 'rgba(220,38,38,0.05)', border: '1px solid rgba(220,38,38,0.18)', color: '#9B3A1A', cursor: 'pointer' }}
          >
            <Trash2 className="w-3 h-3" aria-hidden="true" /> Delete
          </button>
        </div>
      )}
    </div>
  )
}
