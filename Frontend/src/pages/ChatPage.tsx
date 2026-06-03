import { useState, useCallback, useRef } from 'react'
import { WelcomePage }  from './WelcomePage'
import { ChatView }     from '@/components/chat/ChatView'
import { useChatStore } from '@/store/chatStore'
import { useAuthStore } from '@/store/authStore'
import { useUIStore }   from '@/store/uiStore'
import type { QueryResponse } from '@/api/types'
import { API_BASE_URL } from '@/config/api'

export function ChatPage() {
  const { messages, addUserMessage, addAIPlaceholder, updateAIStream, finaliseAIStream } = useChatStore()
  const { sessionId } = useAuthStore()
  const { showToast } = useUIStore()
  const abortRef = useRef<AbortController | null>(null)

  // Show welcome screen if no messages yet
  const [hasSent, setHasSent] = useState(messages.length > 0)

  const handleFirstSend = useCallback(async (query: string) => {
    setHasSent(true)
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

    // Try streaming
    let streamedText = ''
    let streamOk = false

    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/query/stream`, {
        method: 'POST', headers, body, signal,
      })

      if (res.ok && res.body) {
        streamOk = true
        const reader  = res.body.getReader()
        const decoder = new TextDecoder()
        let buf = ''

        outer: while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buf += decoder.decode(value, { stream: true })
          const lines = buf.split('\n')
          buf = lines.pop() ?? ''
          for (const line of lines) {
            if (!line.startsWith('data:')) continue
            const payload = line.slice(5).trim()
            if (payload === '[DONE]') break outer
            if (payload.startsWith('[ERROR]')) throw new Error(payload.slice(7).trim())
            streamedText += payload
            updateAIStream(placeholderId, payload)
          }
        }
      }
    } catch (err: unknown) {
      if ((err as Error)?.name === 'AbortError') return
      streamOk = false
    }

    // Fetch structured response
    try {
      const qRes = await fetch(`${API_BASE_URL}/api/v1/query`, {
        method: 'POST', headers, body, signal,
      })
      if (!qRes.ok) throw new Error(`HTTP ${qRes.status}`)
      const data: QueryResponse = await qRes.json()
      finaliseAIStream(placeholderId, data)
    } catch (err: unknown) {
      if ((err as Error)?.name === 'AbortError') return
      if (streamedText) {
        // Degrade gracefully: use streamed text without metadata
        finaliseAIStream(placeholderId, {
          success: true,
          answer: streamedText,
          intent: { label: 'general', confidence: 0.8 },
          sources: [],
          meta: { query_log_id: placeholderId, duration_ms: 0, model: 'gemini' },
        })
      } else {
        showToast('Backend offline — starting server at port 8000')
        finaliseAIStream(placeholderId, offlineResponse())
      }
    }
  }, [sessionId, addUserMessage, addAIPlaceholder, updateAIStream, finaliseAIStream, showToast])

  if (!hasSent) {
    return (
      <div
        className="h-full overflow-y-auto"
        style={{ animation: 'fadeIn 0.25s ease-out' }}
      >
        <style>{`@keyframes fadeIn { from { opacity:0; } to { opacity:1; } }`}</style>
        <WelcomePage onFirstSend={handleFirstSend} />
      </div>
    )
  }

  return (
    <div
      className="h-full"
      style={{ animation: 'fadeIn 0.2s ease-out' }}
    >
      <style>{`@keyframes fadeIn { from { opacity:0; } to { opacity:1; } }`}</style>
      <ChatView />
    </div>
  )
}

function offlineResponse(): QueryResponse {
  return {
    success: false,
    answer:
      `**1. Identified Issue**\nUnable to connect to CyberLex backend at ${API_BASE_URL}.\n\n` +
      '**2. Applicable Laws**\nN/A — backend offline.\n\n' +
      '**3. Explanation**\nPlease ensure the FastAPI server is running with:\n`uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload`\n\n' +
      '**4. Punishment**\nN/A\n\n' +
      '**5. What You Should Do Next**\nStart the backend server and try again.',
    intent: { label: 'error', confidence: 0 },
    sources: [],
    meta: { query_log_id: '', duration_ms: 0, model: 'offline' },
  }
}
