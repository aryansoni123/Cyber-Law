import { motion } from 'framer-motion';
import { Sparkles, FileText, Scale, ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

export default function WelcomeScreen({ onQuerySubmit }) {
  const { user } = useAuthStore();

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      onQuerySubmit(e.target.value.trim());
      e.target.value = '';
    }
  };

  const suggestions = [
    { icon: <ShieldAlert size={18} className="text-accent" />, text: "Analyze a data breach scenario" },
    { icon: <Scale size={18} className="text-accent" />, text: "What constitutes cyber terrorism?" },
    { icon: <FileText size={18} className="text-accent" />, text: "Draft a response to IT Act sec 43" }
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full w-full max-w-4xl mx-auto px-6">
      
      {/* Glowing Orb */}
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="w-32 h-32 rounded-full mb-12 relative flex items-center justify-center"
      >
        <div className="absolute inset-0 rounded-full bg-accent blur-[60px] opacity-20"></div>
        <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-accent/40 to-transparent blur-xl"></div>
        <Sparkles size={40} className="text-accent relative z-10" />
      </motion.div>

      {/* Greeting */}
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="text-center mb-12"
      >
        <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-br from-text-main to-text-main/60 bg-clip-text text-transparent mb-4">
          Welcome back <span className="text-accent">{user.name.split(' ')[0]}!</span>
        </h1>
        <p className="text-lg text-text-muted">
          What cyber issue would you like to analyze today?
        </p>
      </motion.div>

      {/* Input Area */}
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.6 }}
        className="w-full max-w-2xl relative group"
      >
        <div className="absolute -inset-1 bg-gradient-to-r from-accent/20 via-accent/10 to-accent/20 rounded-[28px] blur-lg group-hover:blur-xl transition-all duration-500 opacity-70"></div>
        <div className="relative glass-panel p-2 flex items-center">
          <input 
            type="text" 
            placeholder="Tell us about your legal query..." 
            className="w-full bg-transparent border-none text-text-main text-lg px-6 py-4 placeholder-black/30 focus:outline-none focus:ring-0"
            onKeyDown={handleKeyDown}
          />
          <button className="bg-accent text-background p-3 rounded-xl hover:bg-accent-hover transition-colors shadow-glow mr-2">
            <Sparkles size={20} fill="currentColor" />
          </button>
        </div>
      </motion.div>

      {/* Suggested Actions */}
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.6 }}
        className="flex flex-wrap items-center justify-center gap-4 mt-12 w-full max-w-3xl"
      >
        {suggestions.map((item, i) => (
          <button 
            key={i}
            onClick={() => onQuerySubmit(item.text)}
            className="glass flex items-center gap-3 px-5 py-3 text-sm text-text-main hover:bg-black/5 hover:-translate-y-1 transition-all duration-300"
          >
            <div className="bg-black/5 p-2 rounded-lg">
              {item.icon}
            </div>
            {item.text}
          </button>
        ))}
      </motion.div>
      
    </div>
  );
}
