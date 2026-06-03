import { useEffect, useRef, useCallback } from 'react'
import { MessageBubble }  from './MessageBubble'
import { InputArea }      from './InputArea'
import { useChatStore }   from '@/store/chatStore'
import { useAuthStore }   from '@/store/authStore'
import { useUIStore }     from '@/store/uiStore'
import type { QueryResponse } from '@/api/types'
import { API_BASE_URL } from '@/config/api'

export function ChatView() {
  const {
    messages, isStreaming,
    addUserMessage, addAIPlaceholder,
    updateAIStream, finaliseAIStream,
  } = useChatStore()
  const { sessionId } = useAuthStore()
  const { showToast } = useUIStore()

  const bottomRef     = useRef<HTMLDivElement>(null)
  const abortRef      = useRef<AbortController | null>(null)
  const containerRef  = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom on new messages/stream updates
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  const handleQuery = useCallback(async (query: string) => {
    addUserMessage(query)
    const placeholderId = addAIPlaceholder()

    abortRef.current?.abort()
    abortRef.current = new AbortController()
    const signal = abortRef.current.signal

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Session-Id': sessionId,
    }
    const body = JSON.stringify({ query, session_id: sessionId, top_k: 5 })

    // ── Try streaming first ─────────────────────────────────────────────
    let streamedOk = false
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/query/stream`, {
        method: 'POST', headers, body, signal,
      })

      if (res.ok && res.body) {
        streamedOk = true
        const reader  = res.body.getReader()
        const decoder = new TextDecoder()
        let buf      = ''
        let full     = ''

        outer: while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buf += decoder.decode(value, { stream: true })
          const lines = buf.split('\n')
          buf = lines.pop() ?? ''

          for (const line of lines) {
            if (!line.startsWith('data:')) continue
            const payload = line.slice(5).trim()

            if (payload === '[DONE]') {
              // Stream finished — now fetch the full structured response
              // so we get sources, intent, meta
              break outer
            }
            if (payload.startsWith('[ERROR]')) {
              throw new Error(payload.slice(7).trim())
            }
            full += payload
            updateAIStream(placeholderId, payload)
          }
        }

        // After stream ends, hit /query for the structured response
        // (backend still processes and logs it)
        const structured = await fetchFull(query, sessionId, signal, headers)
        if (structured) {
          finaliseAIStream(placeholderId, structured)
          return
        }

        // If /query fails, construct best-effort from streamed text
        finaliseAIStream(placeholderId, {
          success: true,
          answer: full,
          intent: { label: 'general', confidence: 0.9 },
          sources: [],
          meta: { query_log_id: placeholderId, duration_ms: 0, model: 'gemini-stream' },
        })
        return
      }
    } catch (streamErr: unknown) {
      if ((streamErr as Error)?.name === 'AbortError') return
      // Stream failed — fall through to /query
      streamedOk = false
    }

    // ── Fallback: direct /query ──────────────────────────────────────────
    if (!streamedOk) {
      const structured = await fetchFull(query, sessionId, signal, headers)
      if (structured) {
        finaliseAIStream(placeholderId, structured)
      } else {
        showToast(`Backend connection failed. Is the server running at ${API_BASE_URL}?`)
        finaliseAIStream(placeholderId, offlineResponse())
      }
    }
  }, [sessionId, addUserMessage, addAIPlaceholder, updateAIStream, finaliseAIStream, showToast])

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4 min-h-0"
        aria-label="Chat messages"
        aria-live="polite"
      >
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div
        className="flex-shrink-0 p-4 border-t"
        style={{
          borderColor: 'rgba(201,168,76,0.13)',
          background: 'rgba(250,247,236,0.85)',
        }}
      >
        <InputArea
          onSubmit={handleQuery}
          isLoading={isStreaming}
          showSuggestions={false}
        />
      </div>
    </div>
  )
}

// ── Helpers ──────────────────────────────────────────────────────────────────

async function fetchFull(
  query: string,
  sessionId: string,
  signal: AbortSignal,
  headers: Record<string, string>,
): Promise<QueryResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/query`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, session_id: sessionId, top_k: 5 }),
      signal,
    })
    if (!res.ok) return null
    const data: QueryResponse = await res.json()
    return data
  } catch {
    return null
  }
}

function offlineResponse(): QueryResponse {
  return {
    success: false,
    answer:
      `**1. Identified Issue**\nUnable to connect to CyberLex backend at ${API_BASE_URL}.\n\n` +
      '**2. Applicable Laws**\nN/A — backend offline.\n\n' +
      '**3. Explanation**\nPlease ensure the FastAPI server is running.\n\n' +
      '**4. Punishment**\nN/A\n\n' +
      '**5. What You Should Do Next**\nRun: `uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload` in the cyberlaw_rag directory.',
    intent: { label: 'error', confidence: 0 },
    sources: [],
    meta: { query_log_id: '', duration_ms: 0, model: 'offline' },
  }
}
