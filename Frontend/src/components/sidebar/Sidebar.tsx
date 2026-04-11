import { BookOpen, PlusCircle } from 'lucide-react'
import { ChatHistory } from './ChatHistory'
import { UserPanel }   from './UserPanel'
import { Button }      from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import { useUIStore }   from '@/store/uiStore'
import { useChatStore } from '@/store/chatStore'
import { useHistory }   from '@/api/queries'

export function Sidebar() {
  const { sessionId, newSession } = useAuthStore()
  const { openKB }   = useUIStore()
  const { clear }    = useChatStore()
  const { data, isLoading } = useHistory(sessionId)

  const history = data?.history ?? []

  const handleNewConversation = () => {
    newSession()
    clear()
  }

  return (
    <nav
      className="flex flex-col h-full"
      style={{
        width: 'var(--sidebar-width)',
        background: 'linear-gradient(180deg, #FAF7EC 0%, #F5EFD8 100%)',
        borderRight: '1px solid rgba(201,168,76,0.2)',
        boxShadow: '4px 0 16px rgba(180,155,80,0.1)',
      }}
      aria-label="Sidebar navigation"
    >
      {/* New conversation  */}
      <div className="p-3 border-b flex-shrink-0" style={{ borderColor: 'rgba(201,168,76,0.15)' }}>
        <Button
          variant="primary"
          size="sm"
          icon={<PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />}
          onClick={handleNewConversation}
          className="w-full"
          aria-label="Start a new conversation"
        >
          New Conversation
        </Button>
      </div>

      {/* History */}
      <div className="flex-1 overflow-y-auto p-2 min-h-0">
        <p
          className="font-mono text-xs uppercase tracking-widest px-2 pt-2 pb-1"
          style={{ color: 'var(--color-text-muted)', fontSize: '0.6rem' }}
        >
          This Session
        </p>
        <ChatHistory history={history} isLoading={isLoading} />
      </div>

      {/* Knowledge Base nav item */}
      <div className="p-3 border-t flex-shrink-0" style={{ borderColor: 'rgba(201,168,76,0.15)' }}>
        <button
          onClick={openKB}
          aria-label="Open Knowledge Base overlay"
          className="
            w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg
            text-sm font-body font-medium transition-all duration-150
          "
          style={{
            background: 'rgba(201,168,76,0.08)',
            border: '1px solid rgba(201,168,76,0.2)',
            color: 'var(--color-text-secondary)',
          }}
        >
          <BookOpen className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--color-gold)' }} aria-hidden="true" />
          Knowledge Base
        </button>
      </div>

      {/* User Panel */}
      <div className="p-3 border-t flex-shrink-0" style={{ borderColor: 'rgba(201,168,76,0.2)' }}>
        <UserPanel />
      </div>
    </nav>
  )
}
