import { Search, PenLine, ChevronRight, User, Settings, ShieldCheck, Scale } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';

export default function Sidebar() {
  const { user, role, setRole } = useAuthStore();
  const { sessions, clearChat } = useChatStore();

  const toggleRole = () => setRole(role === 'USER' ? 'ADMIN' : 'USER');

  return (
    <aside className="w-80 h-full flex flex-col p-4 z-10 hidden md:flex">
      <div className="glass-panel flex flex-col h-full overflow-hidden p-4">
        
        {/* Header */}
        <div className="flex items-center gap-3 mb-8 px-2">
          <div className="bg-accent text-background p-2 rounded-xl">
            <Scale size={24} className="stroke-[2.5px]" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight text-text-main">CyberLaw</h1>
            <p className="text-xs text-text-muted">Enterprise Assistant</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mb-6">
          <button 
            onClick={clearChat}
            className="flex-1 glass-input flex items-center justify-between px-3 py-2.5 text-sm hover:border-accent/30 hover:bg-black/5"
          >
            <span className="text-text-muted">New Case...</span>
            <PenLine size={16} className="text-accent" />
          </button>
        </div>

        <div className="relative mb-6">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input 
            type="text" 
            placeholder="Search history" 
            className="w-full glass-input pl-9 pr-3 py-2 text-sm text-text-main placeholder-text-muted"
          />
        </div>

        {/* History List */}
        <div className="flex-1 overflow-y-auto space-y-6 pr-2" data-lenis-prevent>
          {['Today', 'Yesterday', 'Previous'].map(group => {
            const groupSessions = sessions.filter(s => s.group === group);
            if (!groupSessions.length) return null;
            
            return (
              <div key={group}>
                <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2 px-2">{group}</h3>
                <div className="space-y-1">
                  {groupSessions.map(session => (
                    <button 
                      key={session.id}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-text-main hover:bg-black/5 hover:text-black transition-colors truncate flex items-center justify-between group"
                    >
                      <span className="truncate pr-2">{session.title}</span>
                      <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 text-accent transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* User Card */}
        <div className="mt-4 pt-4 border-t border-border">
          <div className="glass flex flex-col p-3 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center relative overflow-hidden">
                <User size={20} className="text-text-muted" />
                <div className="absolute inset-0 bg-gradient-to-tr from-accent/10 to-transparent"></div>
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="font-semibold text-sm text-text-main truncate">{user.name}</p>
                <p className="text-xs text-text-muted truncate">Internal Employee</p>
              </div>
              <button className="p-2 hover:bg-black/5 rounded-lg text-text-muted hover:text-black transition-colors">
                <Settings size={18} />
              </button>
            </div>
            
            {/* Role Toggle for demo purposes */}
            <div className="mt-3 flex items-center justify-between px-2 py-1.5 bg-black/5 rounded-lg border border-border">
              <span className="text-xs font-medium text-text-muted flex items-center gap-1.5">
                <ShieldCheck size={14} className={role === 'ADMIN' ? 'text-accent' : ''} />
                {role}
              </span>
              <button 
                onClick={toggleRole}
                className="text-[10px] uppercase font-bold tracking-wider px-2 py-1 bg-black/10 hover:bg-black/20 rounded text-text-main transition-colors"
              >
                Switch
              </button>
            </div>
          </div>
        </div>

      </div>
    </aside>
  );
}
