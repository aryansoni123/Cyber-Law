import { memo } from 'react'
import { Scale, Shield, BookOpen, FileText, Zap } from 'lucide-react'
import { InputArea }   from '@/components/chat/InputArea'
import { useAuthStore }from '@/store/authStore'

interface WelcomePageProps {
  onFirstSend: (query: string) => void
}

const FEATURES = [
  { icon: Scale,    title: 'Cyber Law Q&A',      desc: 'Instant answers on IT Act, IPC cyber provisions, and case law'                      },
  { icon: Shield,   title: 'Risk Assessment',     desc: 'Understand legal exposure and severity of cyber incidents'                          },
  { icon: BookOpen, title: 'Knowledge Base',      desc: '10,000+ curated laws, IPC sections, and real case precedents'                      },
  { icon: FileText, title: 'Structured Analysis', desc: 'Every response: Issue → Laws → Explanation → Punishment → Next Steps'              },
]

export const WelcomePage = memo(function WelcomePage({ onFirstSend }: WelcomePageProps) {
  const { user } = useAuthStore()

  return (
    <div
      className="flex flex-col items-center justify-center min-h-full px-6 py-10"
      style={{ animation: 'welcomeIn 0.3s ease-out both' }}
    >
      <style>{`
        @keyframes welcomeIn {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes cardIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div className="w-full max-w-2xl flex flex-col items-center gap-8">
        {/* Orb */}
        <div className="orb-outer" style={{ animationDelay: '0.05s' }}>
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center"
            style={{
              background: 'linear-gradient(145deg, #F5DFA0, #C9A84C)',
              boxShadow: '6px 6px 20px rgba(154,120,48,0.45), -4px -4px 14px rgba(255,255,255,0.75), inset 0 2px 0 rgba(255,255,255,0.5)',
            }}
            aria-hidden="true"
          >
            <Scale className="w-10 h-10" style={{ color: '#3A2E18' }} aria-hidden="true" />
          </div>
        </div>

        {/* Greeting */}
        <div className="text-center" style={{ animation: 'welcomeIn 0.35s 0.08s ease-out both' }}>
          <h1
            className="font-display font-bold text-3xl mb-2"
            style={{ color: 'var(--color-text-primary)', letterSpacing: '-0.025em' }}
          >
            Welcome back, {user.name}
          </h1>
          <p className="font-body text-base" style={{ color: 'var(--color-text-secondary)' }}>
            Your enterprise cyber law intelligence assistant — ask anything about
            Indian cyber law, IT Act provisions, or case precedents.
          </p>
        </div>

        {/* Feature cards */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full"
          role="list"
          aria-label="Platform features"
        >
          {FEATURES.map(({ icon: Icon, title, desc }, i) => (
            <div
              key={title}
              role="listitem"
              className="skeuo-surface rounded-skeuo p-4 flex gap-3 cursor-default"
              style={{
                animation: `cardIn 0.3s ${0.12 + i * 0.06}s ease-out both`,
                transition: 'box-shadow 0.18s ease, transform 0.18s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.boxShadow = '6px 6px 18px rgba(180,155,80,0.38), -3px -3px 10px rgba(255,255,255,0.85)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = ''
                e.currentTarget.style.boxShadow = ''
              }}
            >
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.22)' }}
                aria-hidden="true"
              >
                <Icon className="w-4 h-4" style={{ color: 'var(--color-gold)' }} aria-hidden="true" />
              </div>
              <div>
                <p className="font-display font-semibold text-sm mb-0.5" style={{ color: 'var(--color-text-primary)' }}>{title}</p>
                <p className="font-body text-xs leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div className="w-full" style={{ animation: 'welcomeIn 0.35s 0.3s ease-out both' }}>
          <InputArea onSubmit={onFirstSend} isLoading={false} showSuggestions />
        </div>

        {/* Disclaimer */}
        <p
          className="text-center font-mono"
          style={{ color: 'var(--color-text-muted)', fontSize: '0.58rem', maxWidth: '480px' }}
        >
          <Zap className="w-2.5 h-2.5 inline mr-1" style={{ color: 'var(--color-gold-dark)' }} aria-hidden="true" />
          CyberLex provides AI-generated guidance for informational purposes only. Not a substitute for qualified legal advice.
          All monetary figures in Indian Rupees (Rs.).
        </p>
      </div>
    </div>
  )
})
