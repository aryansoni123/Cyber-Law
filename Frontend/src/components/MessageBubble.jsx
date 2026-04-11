import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Bot, User, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

export default function MessageBubble({ message, isStreaming }) {
  const [copied, setCopied] = useState(false);
  const isAi = message.role === 'ai';

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-4 w-full ${isAi ? '' : 'flex-row-reverse'}`}
    >
      {/* Avatar */}
      <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center border shadow-lg ${
        isAi 
          ? 'bg-panel border-accent/20 shadow-sm' 
          : 'bg-accent border-accent text-white shadow-md'
      }`}>
        {isAi ? <Bot size={20} className="text-accent" /> : <User size={20} />}
      </div>

      <div className={`relative w-fit max-w-[85%] group ${
        isAi 
          ? 'glass-panel p-6 border-white/40 shadow-sm' 
          : 'glass p-4 rounded-2xl rounded-tr-sm bg-accent/5 border-accent/10 shadow-sm'
      }`}>
        
        {/* Copy Button (AI only) */}
        {isAi && !isStreaming && (
          <button 
            onClick={handleCopy}
            className="absolute top-4 right-4 p-2 bg-black/5 hover:bg-black/10 rounded-lg text-text-muted hover:text-black transition-opacity opacity-0 group-hover:opacity-100 backdrop-blur-md border border-black/5"
            title="Copy response"
          >
            {copied ? <CheckCircle2 size={16} className="text-green-400" /> : <Copy size={16} />}
          </button>
        )}

        {/* Markdown Content */}
        <div className={`prose max-w-none ${isStreaming ? 'animate-pulse' : ''}`}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {message.content}
          </ReactMarkdown>
        </div>
        
        {/* Streaming Indicator */}
        {isAi && isStreaming && (
          <div className="flex gap-1 items-center mt-3 h-4">
            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.4 }} className="w-1.5 h-1.5 bg-accent rounded-full" />
            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.4, delay: 0.2 }} className="w-1.5 h-1.5 bg-accent rounded-full" />
            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.4, delay: 0.4 }} className="w-1.5 h-1.5 bg-accent rounded-full" />
          </div>
        )}
      </div>
    </motion.div>
  );
}
