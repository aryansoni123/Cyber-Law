import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input  } from '@/components/ui/Input'
import type { KBItem, KBType, Severity } from '@/api/types'

interface KBAddModalProps {
  isOpen:    boolean
  editItem?: KBItem | null
  onClose:   () => void
  onSave:    (item: Omit<KBItem, 'id'>) => void
}

const TYPES:      KBType[]   = ['law', 'ipc', 'real_case', 'scenario']
const SEVERITIES: Severity[] = ['low', 'medium', 'high', 'critical']

const EMPTY: Omit<KBItem, 'id'> = {
  type: 'law', section: '', title: '', severity: 'medium',
  keywords: [], description: '', is_real_case: false,
}

export function KBAddModal({ isOpen, editItem, onClose, onSave }: KBAddModalProps) {
  const [form, setForm] = useState<Omit<KBItem, 'id'>>(EMPTY)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setForm(editItem
        ? { type: editItem.type, section: editItem.section, title: editItem.title,
            severity: editItem.severity, keywords: editItem.keywords,
            description: editItem.description, is_real_case: editItem.is_real_case }
        : EMPTY)
      requestAnimationFrame(() => setVisible(true))
    } else {
      setVisible(false)
    }
  }, [isOpen, editItem])

  const handleSave = () => {
    if (!form.title.trim() || !form.section.trim()) return
    onSave(form)
    setForm(EMPTY)
  }

  if (!isOpen) return null

  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        zIndex: 200,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.18s ease',
      }}
    >
      {/* Backdrop */}
      <div
        style={{
          position: 'absolute', inset: 0,
          background: 'rgba(42,32,8,0.5)',
          backdropFilter: 'blur(4px)',
        }}
        onClick={onClose}
      />
      {/* Panel */}
      <div
        className="relative z-10 w-full skeuo-surface-deep p-6 flex flex-col gap-5"
        style={{
          maxWidth: '520px',
          maxHeight: '85vh',
          overflowY: 'auto',
          transform: visible ? 'scale(1)' : 'scale(0.94)',
          transition: 'transform 0.22s cubic-bezier(0.34,1.2,0.64,1)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg" style={{ color: 'var(--color-text-primary)' }}>
            {editItem ? 'Edit Entry' : 'Add KB Entry'}
          </h2>
          <button onClick={onClose} aria-label="Close modal" className="skeuo-btn-ghost p-1.5 rounded-lg">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <Input label="Title" id="kb-add-title" value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder="e.g. Identity Theft under IT Act" />

          <Input label="Section" id="kb-add-section" value={form.section}
            onChange={e => setForm(f => ({ ...f, section: e.target.value }))}
            placeholder="e.g. 66C, IPC 420" />

          <div className="flex gap-3">
            <div className="flex-1 flex flex-col gap-1.5">
              <label className="text-xs font-mono font-medium uppercase tracking-widest" style={{ color: 'var(--color-text-secondary)' }}>Type</label>
              <select id="kb-add-type" value={form.type}
                onChange={e => setForm(f => ({ ...f, type: e.target.value as KBType }))}
                className="skeuo-inset px-3 py-2.5 text-sm font-body outline-none"
                style={{ color: 'var(--color-text-primary)', borderRadius: 'var(--radius-sm)' }}
                aria-label="Select type">
                {TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="flex-1 flex flex-col gap-1.5">
              <label className="text-xs font-mono font-medium uppercase tracking-widest" style={{ color: 'var(--color-text-secondary)' }}>Severity</label>
              <select id="kb-add-severity" value={form.severity}
                onChange={e => setForm(f => ({ ...f, severity: e.target.value as Severity }))}
                className="skeuo-inset px-3 py-2.5 text-sm font-body outline-none"
                style={{ color: 'var(--color-text-primary)', borderRadius: 'var(--radius-sm)' }}
                aria-label="Select severity">
                {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <Input label="Keywords (comma-separated)" id="kb-add-keywords"
            value={form.keywords.join(', ')}
            onChange={e => setForm(f => ({ ...f, keywords: e.target.value.split(',').map(k => k.trim()).filter(Boolean) }))}
            placeholder="identity theft, phishing, fraud" />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-mono font-medium uppercase tracking-widest" style={{ color: 'var(--color-text-secondary)' }}>Description</label>
            <textarea id="kb-add-description" value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={4}
              className="skeuo-inset px-3 py-2.5 text-sm font-body outline-none resize-none"
              style={{ color: 'var(--color-text-primary)', borderRadius: 'var(--radius-sm)' }}
              placeholder="Brief description..."
              aria-label="Description" />
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer" htmlFor="kb-real-case">
            <input type="checkbox" id="kb-real-case" checked={form.is_real_case}
              onChange={e => setForm(f => ({ ...f, is_real_case: e.target.checked }))}
              className="w-4 h-4 accent-[#C9A84C]"
              aria-label="Mark as verified real case" />
            <span className="text-sm font-body" style={{ color: 'var(--color-text-secondary)' }}>
              Mark as verified real case
            </span>
          </label>
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Cancel">Cancel</Button>
          <Button variant="primary" size="sm" onClick={handleSave} aria-label="Save">
            {editItem ? 'Save Changes' : 'Add Entry'}
          </Button>
        </div>
      </div>
    </div>
  )
}
