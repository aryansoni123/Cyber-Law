import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, CornerDownLeft } from 'lucide-react';
import MessageBubble from './MessageBubble';
import { useChatStore } from '../store/useChatStore';

export default function ChatInterface({ onQuerySubmit }) {
  const { messages, isStreaming, isLoading } = useChatStore();
  const [input, setInput] = useState('');
  const endOfMessagesRef = useRef(null);

  const scrollToBottom = () => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isStreaming || isLoading) return;
    onQuerySubmit(input.trim());
    setInput('');
  };

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto px-4 lg:px-8">
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto py-8 pr-4 space-y-8" data-lenis-prevent>
        <AnimatePresence>
          {messages.map((msg, idx) => (
            <MessageBubble 
              key={idx} 
              message={msg} 
              isStreaming={isStreaming && idx === messages.length - 1 && msg.role === 'ai'} 
            />
          ))}
        </AnimatePresence>
        <div ref={endOfMessagesRef} className="h-4" />
      </div>

      {/* Input Area */}
      <div className="pb-8 pt-4 bg-gradient-to-t from-background via-background to-transparent">
        <form 
          onSubmit={handleSubmit}
          className="relative glass-panel p-2 flex items-end shadow-[0_-10px_40px_rgba(0,0,0,0.5)]"
        >
          <textarea 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Follow up or ask a new cyber law query..." 
            className="w-full bg-transparent border-none text-text-main text-base px-4 py-3 placeholder-black/30 focus:outline-none focus:ring-0 resize-none max-h-32 min-h-[50px] overflow-y-auto"
            rows="1"
          />
          <div className="shrink-0 mb-1 mr-1 flex items-center gap-2">
             <span className="text-xs font-mono text-black/20 hidden md:inline-flex items-center gap-1">
               <CornerDownLeft size={10} /> Enter
             </span>
             <button 
              type="submit"
              disabled={!input.trim() || isStreaming || isLoading}
              className={`p-3 rounded-xl transition-all duration-300 shadow-glow ${
                input.trim() && !isStreaming && !isLoading
                  ? 'bg-accent text-white hover:bg-accent-hover' 
                  : 'bg-black/5 text-black/30 cursor-not-allowed shadow-none'
              }`}
            >
              <Send size={18} fill={input.trim() ? "currentColor" : "none"} />
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}
