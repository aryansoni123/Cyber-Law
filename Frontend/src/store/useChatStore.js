import { create } from 'zustand';

export const useChatStore = create((set, get) => ({
  messages: [],
  isLoading: false,
  isStreaming: false,
  sessions: [
    { id: '1', title: 'Data breach compliance', date: new Date().toISOString(), group: 'Today' },
    { id: '2', title: 'IT Act Section 43 query', date: new Date(Date.now() - 86400000).toISOString(), group: 'Yesterday' },
    { id: '3', title: 'Cyber terrorism penalties', date: new Date(Date.now() - 172800000).toISOString(), group: 'Previous' },
  ],
  activeSessionId: null,

  addMessage: (message) => set((state) => ({ 
    messages: [...state.messages, message] 
  })),

  updateStreamingMessage: (content) => set((state) => {
    const messages = [...state.messages];
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.role === 'ai') {
      lastMsg.content = content;
    }
    return { messages };
  }),

  setLoading: (loading) => set({ isLoading: loading }),
  setStreaming: (streaming) => set({ isStreaming: streaming }),
  
  clearChat: () => set({ messages: [], activeSessionId: null }),
  
  setActiveSession: (id) => set({ activeSessionId: id, messages: [] }) // In real app, load history
}));
