import { useRef, useCallback, type KeyboardEvent } from 'react'
import { motion } from 'framer-motion'
import { Send, AlertCircle } from 'lucide-react'

interface InputAreaProps {
  onSubmit:    (query: string) => void
  isLoading:   boolean
  suggestions?: string[]
  showSuggestions?: boolean
}

const DEFAULT_SUGGESTIONS = [
  'What constitutes cyberstalking under Indian law?',
  'Explain penalties under IT Act Section 66C',
  'How to handle data breach under PDPB 2023?',
  'What are the charges for online financial fraud?',
]

export function InputArea({ onSubmit, isLoading, suggestions, showSuggestions = false }: InputAreaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const chips = suggestions ?? DEFAULT_SUGGESTIONS

  const resize = () => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 200) + 'px'
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const submit = useCallback(() => {
    const val = textareaRef.current?.value.trim()
    if (!val || isLoading) return
    onSubmit(val)
    if (textareaRef.current) {
      textareaRef.current.value = ''
      textareaRef.current.style.height = 'auto'
    }
  }, [isLoading, onSubmit])

  const fillSuggestion = (text: string) => {
    if (textareaRef.current) {
      textareaRef.current.value = text
      textareaRef.current.focus()
      resize()
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Suggestion chips (welcome screen only) */}
      {showSuggestions && (
        <div className="flex flex-wrap gap-2 justify-center">
          {chips.map((chip) => (
            <motion.button
              key={chip}
              onClick={() => fillSuggestion(chip)}
              aria-label={`Use suggestion: ${chip}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="px-3 py-1.5 text-xs font-body rounded-full transition-all duration-150"
              style={{
                background: 'rgba(201,168,76,0.08)',
                border: '1px solid rgba(201,168,76,0.25)',
                color: 'var(--color-text-secondary)',
              }}
            >
              {chip}
            </motion.button>
          ))}
        </div>
      )}

      {/* Input row */}
      <div
        className="flex items-end gap-3 p-3 rounded-skeuo-lg"
        style={{
          background: 'var(--color-cream)',
          boxShadow: 'var(--shadow-raised)',
          border: '1px solid rgba(201,168,76,0.2)',
        }}
      >
        <textarea
          ref={textareaRef}
          className="auto-resize flex-1 bg-transparent outline-none text-sm font-body resize-none py-1.5 px-1"
          style={{
            color: 'var(--color-text-primary)',
            caretColor: 'var(--color-gold)',
          }}
          placeholder="Ask about cyber law, cases, penalties, or legal guidance..."
          onInput={resize}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          rows={1}
          aria-label="Type your cyber law question"
          aria-multiline="true"
        />

        <motion.button
          onClick={submit}
          disabled={isLoading}
          aria-label="Send message"
          whileTap={{ scale: 0.93 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150"
          style={{
            background: isLoading
              ? 'rgba(201,168,76,0.3)'
              : 'linear-gradient(145deg, #E8C96A, #C9A84C)',
            boxShadow: isLoading
              ? 'none'
              : '2px 2px 6px #9A7830, -1px -1px 3px #F0D880, inset 0 1px 0 rgba(255,255,255,0.4)',
            cursor: isLoading ? 'not-allowed' : 'pointer',
          }}
        >
          {isLoading ? (
            <AlertCircle
              className="w-4 h-4 animate-pulse"
              style={{ color: '#C9A84C' }}
              aria-hidden="true"
            />
          ) : (
            <Send
              className="w-4 h-4"
              style={{ color: '#3A2E18' }}
              aria-hidden="true"
            />
          )}
        </motion.button>
      </div>

      <p
        className="text-center font-mono"
        style={{ color: 'var(--color-text-muted)', fontSize: '0.6rem' }}
      >
        Enter to send · Shift+Enter for new line · Responses are AI-generated guidance only
      </p>
    </div>
  )
}
