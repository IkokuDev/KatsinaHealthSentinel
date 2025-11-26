import React from 'react';
import { 
  LayoutDashboard, 
  Map as MapIcon, 
  Database, 
  BrainCircuit, 
  FileText,
  Activity,
  BarChart2
} from 'lucide-react';

interface SidebarProps {
  currentView: string;
  setView: (view: string) => void;
}

// Fixed: Added <SidebarProps> to React.FC to explicitly type the props
export const Sidebar: React.FC<SidebarProps> = ({ currentView, setView }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'surveillance', label: 'Surveillance Data', icon: Database },
    { id: 'geo', label: 'Geospatial Analysis', icon: MapIcon },
    { id: 'models', label: 'Predictive Models', icon: BrainCircuit },
    { id: 'results', label: 'Model Performance', icon: BarChart2 }, // New Item
    { id: 'report', label: 'Reports & Insights', icon: FileText },
  ];

  return (
    <div className="w-64 bg-slate-900 text-white flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
             <Activity size={20} className="text-white" />
          </div>
          <div>
             <h1 className="font-bold text-lg tracking-tight">Katsina<span className="text-blue-400">Health</span></h1>
             <p className="text-xs text-slate-400">Outbreak Surveillance</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 py-6 px-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors text-sm font-medium ${
                isActive 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon size={18} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="text-center">
            <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Project Author</p>
            <p className="text-sm font-semibold text-slate-300">Ahmad Salisu Majigiri</p>
            <p className="text-[10px] text-slate-500 mt-1">MSc Information Technology</p>
            <p className="text-[10px] text-slate-600">Nile University of Nigeria</p>
        </div>
      </div>
    </div>
  );
};