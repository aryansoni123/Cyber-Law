import { useState, useMemo, useEffect, useRef } from 'react'
import { X, PlusCircle, BookOpen, Database, Briefcase, Scroll } from 'lucide-react'
import { KBCard }     from './KBCard'
import { KBFilters }  from './KBFilters'
import { KBAddModal } from './KBAddModal'
import { Button }     from '@/components/ui/Button'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore }from '@/store/authStore'
import type { KBItem, KBType } from '@/api/types'

// ── Mock/initial KB data (localStorage-persisted) ───────────
const INIT_KB: KBItem[] = [
  { id: 1,  type: 'law',       section: '66C',     title: 'Identity Theft',               severity: 'high',     keywords: ['identity','impersonation','theft'],             description: "Fraudulently using another person's electronic signature, password, or unique identification feature.", is_real_case: false },
  { id: 2,  type: 'law',       section: '66D',     title: 'Cheating by Impersonation',    severity: 'high',     keywords: ['impersonation','cheating','fraud'],             description: 'Cheating by personating using a communication device or computer resource.',               is_real_case: false },
  { id: 3,  type: 'ipc',       section: '420',     title: 'Cheating & Dishonestly Inducing', severity: 'medium', keywords: ['cheating','fraud','dishonest'],                description: 'Whoever cheats and dishonestly induces the person deceived to deliver any property.',         is_real_case: false },
  { id: 4,  type: 'real_case', section: '66C',     title: 'State vs Akash Gupta 2019',    severity: 'high',     keywords: ['SIM swap','identity theft','banking'],          description: 'Landmark Delhi HC judgment on SIM swap fraud. Accused convicted under IT Act 66C.',          is_real_case: true  },
  { id: 5,  type: 'scenario',  section: '66B',     title: 'Stolen Device Data Theft',     severity: 'medium',   keywords: ['stolen','device','data'],                       description: 'Scenario: liability when data is accessed from a stolen device without consent.',              is_real_case: false },
  { id: 6,  type: 'law',       section: '66E',     title: 'Violation of Privacy',         severity: 'high',     keywords: ['privacy','voyeurism','intimate images'],        description: 'Intentionally capturing, publishing or transmitting image of private area without consent.', is_real_case: false },
  { id: 7,  type: 'law',       section: '67',      title: 'Obscene Material Online',      severity: 'high',     keywords: ['obscene','pornography','publishing'],            description: 'Publishing or transmitting obscene material in electronic form.',                             is_real_case: false },
  { id: 8,  type: 'ipc',       section: 'IPC 463', title: 'Forgery',                      severity: 'medium',   keywords: ['forgery','document','fake'],                    description: 'Making a false document or electronic record with intent to cause damage or injury.',          is_real_case: false },
  { id: 9,  type: 'real_case', section: '43',      title: 'NASSCOM vs Ajay Sood 2005',    severity: 'critical', keywords: ['spam','phishing','email'],                      description: 'Landmark spam case. Court imposed injunction plus Rs. 1 crore damages against spammers.',    is_real_case: true  },
  { id: 10, type: 'scenario',  section: '66F',     title: 'Critical Infrastructure Attack', severity: 'critical', keywords: ['cyberterrorism','infrastructure','attack'],    description: 'Scenario: attacker targets power grid control systems with botnet malware.',                 is_real_case: false },
]

function loadKB(): KBItem[] {
  try {
    const s = localStorage.getItem('cyberlex_kb')
    return s ? JSON.parse(s) as KBItem[] : INIT_KB
  } catch { return INIT_KB }
}
function saveKB(items: KBItem[]) {
  localStorage.setItem('cyberlex_kb', JSON.stringify(items))
}
function countTypes(items: KBItem[]) {
  return {
    total:     items.length,
    laws:      items.filter(i => i.type === 'law').length,
    ipc:       items.filter(i => i.type === 'ipc').length,
    cases:     items.filter(i => i.type === 'real_case').length,
    scenarios: items.filter(i => i.type === 'scenario').length,
  }
}

export function KBOverlay() {
  const { closeKB } = useUIStore()
  const { isAdmin } = useAuthStore()
  const panelRef = useRef<HTMLDivElement>(null)

  const [items, setItems]       = useState<KBItem[]>(loadKB)
  const [search, setSearch]     = useState('')
  const [typeFilter, setType]   = useState<KBType | 'all'>('all')
  const [showAdd, setShowAdd]   = useState(false)
  const [editItem, setEditItem] = useState<KBItem | null>(null)
  const [visible, setVisible]   = useState(false)

  // CSS-based mount animation
  useEffect(() => {
    requestAnimationFrame(() => setVisible(true))
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeKB() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [closeKB])

  const filtered = useMemo(() => items.filter(item => {
    const matchType   = typeFilter === 'all' || item.type === typeFilter
    const matchSearch = !search || [item.title, item.section, ...item.keywords, item.description]
      .join(' ').toLowerCase().includes(search.toLowerCase())
    return matchType && matchSearch
  }), [items, search, typeFilter])

  const counts = countTypes(items)

  const handleDelete = (id: number) => {
    const updated = items.filter(i => i.id !== id)
    setItems(updated); saveKB(updated)
  }
  const handleSave = (data: Omit<KBItem, 'id'>) => {
    let updated: KBItem[]
    if (editItem) {
      updated = items.map(i => i.id === editItem.id ? { ...data, id: editItem.id } : i)
    } else {
      const maxId = items.reduce((m, i) => Math.max(m, i.id), 0)
      updated = [...items, { ...data, id: maxId + 1 }]
    }
    setItems(updated); saveKB(updated)
    setShowAdd(false); setEditItem(null)
  }
  const openEdit = (item: KBItem) => { setEditItem(item); setShowAdd(true) }

  return (
    <>
      {/* Backdrop */}
      <div
        className="kb-backdrop"
        style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.22s ease' }}
        onClick={closeKB}
        aria-label="Close Knowledge Base"
      />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Knowledge Base"
        style={{
          position: 'fixed',
          top: '1rem', bottom: '1rem', right: '1rem',
          width: 'min(92vw, 900px)',
          zIndex: 60,
          display: 'flex',
          flexDirection: 'column',
          background: 'linear-gradient(145deg, #FEFCF5 0%, #F5EFD8 100%)',
          boxShadow: 'var(--shadow-overlay)',
          border: '1px solid rgba(201,168,76,0.3)',
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
          transform: visible ? 'scale(1) translateX(0)' : 'scale(0.96) translateX(30px)',
          opacity: visible ? 1 : 0,
          transition: 'transform 0.25s cubic-bezier(0.34,1.2,0.64,1), opacity 0.2s ease',
        }}
      >
        {/* Gold accent top line */}
        <div style={{ height: 3, background: 'linear-gradient(90deg, #C9A84C, #E8C96A, #C9A84C)', flexShrink: 0 }} />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 flex-shrink-0 border-b" style={{ borderColor: 'rgba(201,168,76,0.18)' }}>
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(145deg, #E8C96A, #C9A84C)', boxShadow: '2px 2px 5px #9A7830' }}
              aria-hidden="true"
            >
              <BookOpen className="w-4 h-4" style={{ color: '#3A2E18' }} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base" style={{ color: 'var(--color-text-primary)' }}>Knowledge Base</h2>
              <p className="font-mono" style={{ color: 'var(--color-text-muted)', fontSize: '0.62rem' }}>Cyber Law Repository — India</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Button
                variant="primary" size="sm"
                icon={<PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                onClick={() => { setEditItem(null); setShowAdd(true) }}
                aria-label="Add new knowledge base entry"
              >
                Add Entry
              </Button>
            )}
            <button
              onClick={closeKB}
              aria-label="Close Knowledge Base panel"
              className="skeuo-btn-ghost p-2 rounded-lg"
            >
              <X className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-5 px-5 py-2.5 flex-shrink-0 border-b gap-2" style={{ borderColor: 'rgba(201,168,76,0.13)' }}>
          {[
            { label: 'Total',     value: counts.total,     Icon: Database  },
            { label: 'Laws',      value: counts.laws,      Icon: Scroll    },
            { label: 'IPC',       value: counts.ipc,       Icon: Briefcase },
            { label: 'Cases',     value: counts.cases,     Icon: BookOpen  },
            { label: 'Scenarios', value: counts.scenarios, Icon: Scroll    },
          ].map(({ label, value, Icon }) => (
            <div key={label} className="flex flex-col items-center gap-0.5" aria-label={`${label}: ${value}`}>
              <Icon className="w-3.5 h-3.5" style={{ color: 'var(--color-gold)' }} aria-hidden="true" />
              <span className="font-display font-bold text-sm" style={{ color: 'var(--color-text-primary)' }}>{value}</span>
              <span className="font-mono" style={{ color: 'var(--color-text-muted)', fontSize: '0.58rem' }}>{label}</span>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="px-5 py-3 flex-shrink-0 border-b" style={{ borderColor: 'rgba(201,168,76,0.13)' }}>
          <KBFilters search={search} activeType={typeFilter} onSearch={setSearch} onTypeChange={setType} />
        </div>

        {/* Cards grid */}
        <div className="flex-1 overflow-y-auto p-5 min-h-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 gap-2 opacity-50">
              <BookOpen className="w-7 h-7" style={{ color: 'var(--color-text-muted)' }} aria-hidden="true" />
              <p className="font-body text-sm" style={{ color: 'var(--color-text-muted)' }}>No entries match your filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map(item => (
                <KBCard key={item.id} item={item} isAdmin={isAdmin} onEdit={openEdit} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit modal */}
      <KBAddModal
        isOpen={showAdd}
        editItem={editItem}
        onClose={() => { setShowAdd(false); setEditItem(null) }}
        onSave={handleSave}
      />
    </>
  )
}
