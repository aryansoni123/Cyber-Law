import { motion, AnimatePresence } from 'framer-motion';
import { X, Database, FileText, Upload, Trash2, Search, Filter } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useState } from 'react';

export default function KnowledgeBaseModal({ isOpen, onClose }) {
  const { role } = useAuthStore();
  const isAdmin = role === 'ADMIN';
  const [activeTab, setActiveTab] = useState('laws'); // laws, ipc, cases, scenarios

  if (!isOpen) return null;

  // Mock data for the demonstration
  const mockData = {
    laws: [
      { id: '1', title: 'Information Technology Act, 2000', sections: 94, size: '2.4 MB' },
      { id: '2', title: 'Digital Personal Data Protection Act, 2023', sections: 44, size: '1.1 MB' }
    ],
    ipc: [
      { id: '3', title: 'IPC Sedition & Cyber Terrorism (Sec 124A, etc)', sections: 12, size: '340 KB' },
    ],
    cases: [
      { id: '4', title: 'Shreya Singhal v. Union of India', year: '2015', type: 'Real Case' },
      { id: '5', title: 'Syed Asifuddin v. State of AP', year: '2005', type: 'Real Case' }
    ]
  };

  const currentData = mockData[activeTab] || [];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/20 backdrop-blur-md"
        />

        {/* Modal Container */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-5xl h-[85vh] glass-panel flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-5 border-b border-border flex items-center justify-between bg-surface/50">
            <div className="flex items-center gap-4">
              <div className="bg-accent text-white p-2.5 rounded-xl shadow-glow">
                <Database size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold border-none text-text-main leading-tight">Knowledge Base</h2>
                <p className="text-sm text-accent tracking-wide">Active Intelligence Inventory</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {isAdmin && (
                <button className="flex items-center gap-2 bg-[#EAB308]/20 hover:bg-[#EAB308]/30 border border-[#EAB308]/40 text-[#EAB308] px-4 py-2 rounded-xl transition-colors text-sm font-semibold">
                  <Upload size={16} /> Bulk Upload
                </button>
              )}
              <button 
                onClick={onClose}
                className="p-2 text-text-muted hover:text-black hover:bg-black/5 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 divide-x divide-border border-b border-border bg-surface/30">
            <div className="px-6 py-4">
              <p className="text-[10px] sm:text-xs font-bold text-accent uppercase tracking-wider mb-1">Knowledge Size</p>
              <p className="text-xl font-semibold text-text-main">10,362 Vectors</p>
            </div>
            <div className="px-6 py-4">
              <p className="text-[10px] sm:text-xs font-bold text-accent uppercase tracking-wider mb-1">Loaded Files</p>
              <p className="text-xl font-semibold text-text-main">7 Documents</p>
            </div>
            <div className="px-6 py-4">
              <p className="text-[10px] sm:text-xs font-bold text-accent uppercase tracking-wider mb-1">Compute Unit</p>
              <p className="text-xl font-semibold text-text-main">cpu</p>
            </div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar nav inside modal */}
            <div className="w-48 sm:w-64 border-r border-border p-4 flex flex-col gap-2">
              <div className="relative mb-4">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input 
                  type="text" 
                  placeholder="Search files..." 
                  className="w-full bg-black/5 border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-text-main placeholder-text-muted focus:outline-none focus:border-accent/50"
                />
              </div>

              {[
                { id: 'laws', label: 'IT & Data Laws', icon: <FileText size={16} /> },
                { id: 'ipc', label: 'IPC / BNS', icon: <FileText size={16} /> },
                { id: 'cases', label: 'Real Cases', icon: <FileText size={16} /> },
                { id: 'scenarios', label: 'Mock Scenarios', icon: <FileText size={16} /> },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm transition-colors ${
                    activeTab === tab.id 
                      ? 'bg-accent/10 border border-accent/20 text-accent font-medium' 
                      : 'text-text-muted hover:text-black hover:bg-black/5 border border-transparent'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-6" data-lenis-prevent>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-text-main capitalize">{activeTab.replace('_', ' ')}</h3>
                <button className="flex items-center gap-2 text-sm text-text-muted hover:text-black transition-colors">
                  <Filter size={16} /> Filter
                </button>
              </div>

              <div className="space-y-3">
                {currentData.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-surface/50 border border-border rounded-xl p-4 hover:bg-black/5 transition-colors group">
                    <div className="flex items-start gap-4">
                      <div className="bg-red-500/10 text-red-500 p-2 rounded-lg mt-0.5">
                        <FileText size={18} />
                      </div>
                      <div>
                        <h4 className="text-text-main font-medium mb-1">{item.title}</h4>
                        <div className="flex items-center gap-3 text-xs text-text-muted">
                          {item.sections && <span>{item.sections} sections</span>}
                          {item.year && <span>{item.year}</span>}
                          {item.size && <span>{item.size}</span>}
                          {item.type && <span className="text-green-600">{item.type}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                       <span className="text-xs font-bold text-green-400 bg-green-400/10 px-2 py-1 rounded">INDEXED</span>
                       
                       {isAdmin && (
                         <button className="text-text-muted hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
                           <Trash2 size={18} />
                         </button>
                       )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
