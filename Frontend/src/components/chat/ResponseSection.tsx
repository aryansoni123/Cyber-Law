import { useState, useRef, useEffect } from 'react'
import { ChevronDown } from 'lucide-react'

interface ResponseSectionProps {
  number:      number
  label:       string
  content:     string
  defaultOpen?: boolean
}

export function ResponseSection({ number, label, content, defaultOpen = true }: ResponseSectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  const contentRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<string>(defaultOpen ? 'auto' : '0px')

  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    if (open) {
      setHeight(el.scrollHeight + 'px')
      const timer = setTimeout(() => setHeight('auto'), 230)
      return () => clearTimeout(timer)
    } else {
      setHeight(el.scrollHeight + 'px')
      // Force reflow then collapse
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setHeight('0px'))
      })
    }
  }, [open])

  return (
    <div className={`response-section section-color-${number}`}>
      {/* Header */}
      <button
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        aria-controls={`section-${number}-content`}
        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left"
        style={{ background: 'transparent', cursor: 'pointer' }}
      >
        <span className="section-badge" aria-hidden="true">{number}</span>
        <span
          className="flex-1 font-display font-semibold text-sm"
          style={{ color: 'var(--s-text)' }}
        >
          {label}
        </span>
        <svg
          className="w-4 h-4 flex-shrink-0 transition-transform duration-200"
          style={{
            color: 'var(--s-color)',
            transform: open ? 'rotate(0deg)' : 'rotate(-90deg)',
          }}
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Collapsible body — CSS height transition, no Framer Motion */}
      <div
        ref={contentRef}
        id={`section-${number}-content`}
        style={{
          height,
          overflow: 'hidden',
          transition: 'height 0.22s cubic-bezier(0.4,0,0.2,1)',
          opacity: open ? 1 : 0,
          transition2: 'opacity 0.18s ease',
        } as React.CSSProperties}
      >
        <div
          className="md-content px-4 pb-4"
          style={{ paddingLeft: '3.25rem' }}
          dangerouslySetInnerHTML={{ __html: renderMarkdownLight(content) }}
        />
      </div>
    </div>
  )
}

/**
 * Lightweight markdown renderer — handles the subset the LLM produces:
 * bold, lists (- and *), line breaks, inline code.
 * No dependency, no re-render overhead.
 */
function renderMarkdownLight(text: string): string {
  let html = text
    // Escape HTML first
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // Bold **text**
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    // Italic *text*
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>')
    // Inline code `code`
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Unordered list items: lines starting with - or •
    .replace(/^[-•]\s+(.+)$/gm, '<li>$1</li>')
    // Numbered list: 1. 2. etc
    .replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>')
    // Wrap consecutive <li> in <ul>
    .replace(/(<li>.*?<\/li>(\n|$))+/gs, (match) => `<ul>${match}</ul>`)
    // Paragraphs: double newline → paragraph break
    .replace(/\n{2,}/g, '</p><p>')
    // Single newlines → <br> (within paragraphs)
    .replace(/\n/g, '<br>')
    // Wrap in paragraph if not already
  
  // Clean up: remove ul > p artifacts
  html = `<p>${html}</p>`
    .replace(/<p>\s*<\/p>/g, '')
    .replace(/<p>(<ul>)/g, '$1')
    .replace(/(<\/ul>)<\/p>/g, '$1')

  return html
}
