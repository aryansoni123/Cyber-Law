import React from 'react'
import type { DocType, KBType, Severity } from '@/api/types'

type BadgeVariant = DocType | KBType | Severity | 'admin' | 'user' | 'intent' | 'verified'

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

const variantClass: Record<string, string> = {
  law:       'type-law',
  real_case: 'type-real_case',
  scenario:  'type-scenario',
  ipc:       'type-ipc',
  low:       'severity-low',
  medium:    'severity-medium',
  high:      'severity-high',
  critical:  'severity-critical',
  admin:     'admin-badge',
  user:      'user-badge',
  intent:    'bg-amber-50 border border-amber-200 text-amber-800',
  verified:  'bg-emerald-50 border border-emerald-200 text-emerald-700',
}

export function Badge({ variant = 'law', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center gap-1 px-2 py-0.5 rounded-full
        text-xs font-mono font-medium
        ${variantClass[variant] ?? ''}
        ${className}
      `}
    >
      {children}
    </span>
  )
}
