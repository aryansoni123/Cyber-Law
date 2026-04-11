import { memo } from 'react'
import { ResponseSection } from './ResponseSection'
import type { QueryResponse, AnswerSection } from '@/api/types'
import { Clock, Cpu } from 'lucide-react'

interface AIResponseProps {
  response: QueryResponse
}

const SECTION_META = [
  { number: 1, label: 'Identified Issue'        },
  { number: 2, label: 'Applicable Laws'         },
  { number: 3, label: 'Explanation'             },
  { number: 4, label: 'Punishment'              },
  { number: 5, label: 'What You Should Do Next' },
]

/**
 * Parse the LLM markdown answer into 5 named sections.
 * The LLM always produces: **1. Identified Issue** ... **2. Applicable Laws** ...
 */
function parseAnswer(answer: string): AnswerSection[] {
  const sections: AnswerSection[] = []

  // Match **N. Label** markers — works even with extra whitespace
  const pattern = /\*\*\s*(\d)\s*\.\s*([^*\n]+?)\s*\*\*/g
  const matches = [...answer.matchAll(pattern)]

  for (let i = 0; i < matches.length; i++) {
    const match   = matches[i]
    const num     = parseInt(match[1], 10)
    const label   = match[2].trim()
    const start   = match.index! + match[0].length
    const end     = matches[i + 1]?.index ?? answer.length
    // Clean leading/trailing newlines from content
    const content = answer.slice(start, end).replace(/^\n+/, '').replace(/\n+$/, '').trim()

    sections.push({ number: num, label, content })
  }

  // Fallback: no markers found — show raw answer as one block
  if (sections.length === 0 && answer.trim()) {
    sections.push({ number: 1, label: 'Response', content: answer.trim() })
  }

  return sections
}

function formatIntent(label: string) {
  return label.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function formatConfidence(n: number) {
  return `${Math.round(n * 100)}%`
}

// Memoised so it won't re-render when parent scrolls
export const AIResponse = memo(function AIResponse({ response }: AIResponseProps) {
  const sections = parseAnswer(response.answer)

  return (
    <div className="flex flex-col gap-3">
      {/* Intent badge */}
      <div className="flex items-center gap-2 flex-wrap">
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-xs font-medium"
          style={{
            background: 'rgba(201,168,76,0.1)',
            border: '1px solid rgba(201,168,76,0.28)',
            color: '#7A4E00',
          }}
        >
          <span style={{ color: 'var(--color-text-muted)', fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Intent:</span>
          {formatIntent(response.intent.label)}
          <span style={{ color: 'var(--color-text-muted)' }}>({formatConfidence(response.intent.confidence)})</span>
        </span>
      </div>

      {/* Parsed sections */}
      <div className="flex flex-col gap-2">
        {sections.map((section) => {
          const meta = SECTION_META.find(m => m.number === section.number)
          return (
            <ResponseSection
              key={section.number}
              number={section.number}
              label={meta?.label ?? section.label}
              content={section.content}
              defaultOpen={section.number <= 2}
            />
          )
        })}
      </div>

      {/* Source chips */}
      {response.sources.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p
            className="font-mono uppercase tracking-widest"
            style={{ color: 'var(--color-text-muted)', fontSize: '0.58rem' }}
          >
            Retrieved Sources ({response.sources.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {response.sources.map((src) => (
              <span
                key={src.id}
                className={`
                  inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                  font-mono text-xs cursor-default
                  ${src.type === 'law'       ? 'type-law'       : ''}
                  ${src.type === 'real_case' ? 'type-real_case' : ''}
                  ${src.type === 'scenario'  ? 'type-scenario'  : ''}
                `}
                title={`Rank ${src.rank} · Score: ${src.rerank_score.toFixed(3)} · Severity: ${src.severity}`}
                aria-label={`Source: Section ${src.section}, type ${src.type}, severity ${src.severity}`}
              >
                Sec {src.section}
                {src.is_real_case && (
                  <span style={{ color: '#2E7D52', fontSize: '0.58rem' }}>✓</span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Meta footer */}
      <div
        className="flex items-center gap-4 pt-2 border-t"
        style={{ borderColor: 'rgba(201,168,76,0.13)' }}
      >
        <span
          className="flex items-center gap-1 font-mono"
          style={{ color: 'var(--color-text-muted)', fontSize: '0.62rem' }}
          aria-label={`Response time: ${response.meta.duration_ms} milliseconds`}
        >
          <Clock className="w-3 h-3" aria-hidden="true" />
          {response.meta.duration_ms}ms
        </span>
        <span
          className="flex items-center gap-1 font-mono"
          style={{ color: 'var(--color-text-muted)', fontSize: '0.62rem' }}
          aria-label={`Model: ${response.meta.model}`}
        >
          <Cpu className="w-3 h-3" aria-hidden="true" />
          {response.meta.model}
        </span>
        <span
          className="font-mono ml-auto"
          style={{ color: 'var(--color-text-muted)', fontSize: '0.58rem', fontStyle: 'italic' }}
        >
          Educational guidance only — not legal advice
        </span>
      </div>
    </div>
  )
})
