import { useState } from 'react';
import { Database } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import WelcomeScreen from '../components/WelcomeScreen';
import ChatInterface from '../components/ChatInterface';
import KnowledgeBaseModal from '../components/KnowledgeBaseModal';
import { streamQuery } from '../services/api';
import { useChatStore } from '../store/useChatStore';

export default function MainDashboard() {
  const [isKbOpen, setIsKbOpen] = useState(false);
  const { messages, addMessage, updateStreamingMessage, setLoading, setStreaming } = useChatStore();

  const isChatActive = messages.length > 0;

  const handleQuerySubmit = async (queryText) => {
    // 1. Add User Message
    addMessage({ role: 'user', content: queryText });
    
    // 2. Add empty AI message
    addMessage({ role: 'ai', content: '' });
    
    setLoading(true);
    setStreaming(true);

    // 3. Initiate Stream
    await streamQuery(
      queryText,
      (chunk) => {
        setLoading(false);
        updateStreamingMessage(chunk);
      },
      (finalContent) => {
        setLoading(false);
        setStreaming(false);
        updateStreamingMessage(finalContent);
      },
      (error) => {
        setLoading(false);
        setStreaming(false);
        updateStreamingMessage("An error occurred while connecting to the backend. Please ensure the API is running.");
        console.error(error);
      }
    );
  };

  return (
    <div className="flex h-screen w-full bg-background relative overflow-hidden">
      
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-accent/10 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-accent/5 blur-[100px] rounded-full pointer-events-none"></div>

      {/* Main Layout Grid */}
      <Sidebar />

      {/* Main Content Area */}
      <main className="flex-1 relative h-full flex flex-col z-10">
        
        {/* Top Navbar (Mobile / Floating actions) */}
        <header className="flex justify-end p-4 absolute top-0 right-0 left-0 z-20 pointer-events-none">
          <button 
            onClick={() => setIsKbOpen(true)}
            className="pointer-events-auto glass flex items-center gap-2 px-4 py-2 hover:bg-black/5 transition-colors rounded-xl text-sm font-medium text-text-main"
          >
            <Database size={16} className="text-accent" />
            <span className="hidden sm:inline">Knowledge Base</span>
          </button>
        </header>

        {/* Content Render */}
        <div className="flex-1 h-full w-full pt-16">
          {!isChatActive ? (
            <WelcomeScreen onQuerySubmit={handleQuerySubmit} />
          ) : (
            <ChatInterface onQuerySubmit={handleQuerySubmit} />
          )}
        </div>
        
      </main>

      {/* Overlays */}
      <KnowledgeBaseModal isOpen={isKbOpen} onClose={() => setIsKbOpen(false)} />
      
    </div>
  );
}
