export function TypingIndicator() {
  return (
    <div
      className="flex items-center gap-1.5 px-4 py-3 skeuo-surface rounded-skeuo rounded-tl-sm"
      style={{ maxWidth: '80px' }}
      role="status"
      aria-label="AI is typing"
    >
      <span className="typing-dot" aria-hidden="true" />
      <span className="typing-dot" aria-hidden="true" />
      <span className="typing-dot" aria-hidden="true" />
    </div>
  )
}
