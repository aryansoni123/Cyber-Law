import { memo } from 'react'
import { Scale } from 'lucide-react'
import { AIResponse }      from './AIResponse'
import { TypingIndicator } from './TypingIndicator'
import type { Message }    from '@/api/types'

interface MessageBubbleProps {
  message: Message
}

// Memoised — only re-renders when message content changes
export const MessageBubble = memo(function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  return (
    <div
      className={`flex gap-3 mb-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
      style={{
        animation: 'msgEnter 0.2s ease-out both',
      }}
      role="article"
      aria-label={isUser ? 'Your message' : 'CyberLex response'}
    >
      <style>{`
        @keyframes msgEnter {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Avatar */}
      {isUser ? (
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-1 font-display font-bold text-xs"
          style={{
            background: 'linear-gradient(145deg, #E8C96A, #C9A84C)',
            boxShadow: '2px 2px 5px #9A7830, -1px -1px 3px #F0D880',
            color: '#3A2E18',
          }}
          aria-hidden="true"
        >
          AS
        </div>
      ) : (
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-1"
          style={{
            background: 'linear-gradient(145deg, #FAF7EC, #F5EFD8)',
            boxShadow: '2px 2px 5px rgba(180,155,80,0.28), -1px -1px 3px rgba(255,255,255,0.85)',
            border: '1px solid rgba(201,168,76,0.18)',
          }}
          aria-hidden="true"
        >
          <Scale className="w-4 h-4" style={{ color: 'var(--color-gold)' }} aria-hidden="true" />
        </div>
      )}

      {/* Bubble */}
      <div
        className={`flex-1 rounded-skeuo p-4 ${isUser ? 'rounded-tr-sm' : 'rounded-tl-sm'}`}
        style={{
          maxWidth: '88%',
          ...(isUser ? {
            background: 'linear-gradient(145deg, #E8C96A, #C9A84C)',
            boxShadow: '3px 3px 9px rgba(154,120,48,0.35), -2px -2px 5px rgba(240,216,128,0.5)',
            color: '#3A2E18',
          } : {
            background: 'var(--color-cream)',
            boxShadow: 'var(--shadow-raised)',
            border: '1px solid rgba(201,168,76,0.16)',
            color: 'var(--color-text-primary)',
          }),
        }}
      >
        {/* User message */}
        {isUser && (
          <p className="text-sm leading-relaxed font-body" style={{ color: '#3A2E18' }}>
            {message.content}
          </p>
        )}

        {/* Streaming: show raw text + cursor */}
        {!isUser && message.streamContent !== undefined && !message.response && (
          <div>
            {message.streamContent ? (
              <p
                className="text-sm leading-relaxed font-body whitespace-pre-wrap"
                style={{ color: 'var(--color-text-primary)' }}
              >
                {message.streamContent}
                <span className="stream-cursor" aria-hidden="true" />
              </p>
            ) : (
              <TypingIndicator />
            )}
          </div>
        )}

        {/* Full AI response with sections */}
        {!isUser && message.response && (
          <AIResponse response={message.response} />
        )}
      </div>
    </div>
  )
})
