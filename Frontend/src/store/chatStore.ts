import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import type { Message, QueryResponse } from '@/api/types'

interface ChatStore {
  messages: Message[]
  isStreaming: boolean
  streamBuffer: string
  addUserMessage: (content: string) => string
  addAIResponse:  (response: QueryResponse) => void
  addAIPlaceholder: () => string
  updateAIStream:  (id: string, chunk: string) => void
  finaliseAIStream: (id: string, response: QueryResponse) => void
  setStreaming:    (v: boolean) => void
  clear:           () => void
}

export const useChatStore = create<ChatStore>()((set) => ({
  messages:     [],
  isStreaming:  false,
  streamBuffer: '',

  addUserMessage: (content) => {
    const id = uuidv4()
    set((s) => ({
      messages: [...s.messages, {
        id,
        role:      'user',
        content,
        timestamp: Date.now(),
      }],
    }))
    return id
  },

  addAIPlaceholder: () => {
    const id = uuidv4()
    set((s) => ({
      messages: [...s.messages, {
        id,
        role:         'ai',
        streamContent: '',
        timestamp:    Date.now(),
      }],
      isStreaming: true,
    }))
    return id
  },

  updateAIStream: (id, chunk) => {
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === id
          ? { ...m, streamContent: (m.streamContent ?? '') + chunk }
          : m
      ),
    }))
  },

  finaliseAIStream: (id, response) => {
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === id
          ? { ...m, response, streamContent: undefined, role: 'ai' }
          : m
      ),
      isStreaming: false,
    }))
  },

  addAIResponse: (response) => {
    set((s) => ({
      messages: [...s.messages, {
        id:        uuidv4(),
        role:      'ai',
        response,
        timestamp: Date.now(),
      }],
      isStreaming: false,
    }))
  },

  setStreaming: (v) => set({ isStreaming: v }),

  clear: () => set({ messages: [], isStreaming: false, streamBuffer: '' }),
}))
