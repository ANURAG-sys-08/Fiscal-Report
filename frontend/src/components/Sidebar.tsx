import React from 'react';
import { 
  LayoutDashboard, 
  UploadCloud, 
  MessageSquare, 
  GitCompare, 
  BarChart3, 
  Cpu, 
  TrendingUp 
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { modelOverride, setModelOverride } = useApp();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'upload', label: 'Upload Portal', icon: UploadCloud },
    { id: 'chat', label: 'Research Chat', icon: MessageSquare },
    { id: 'comparison', label: 'Company Comparison', icon: GitCompare },
    { id: 'analytics', label: 'Financial Analytics', icon: BarChart3 },
  ];

  return (
    <div className="w-64 bg-dark-card border-r border-dark-border flex flex-col h-screen select-none">
      {/* Brand Header */}
      <div className="h-16 border-b border-dark-border flex items-center px-6 gap-3">
        <TrendingUp className="w-7 h-7 text-brand-primary animate-pulse" />
        <div>
          <h1 className="font-bold text-lg text-white tracking-wide">FiscalReport</h1>
          <p className="text-[10px] text-brand-secondary font-mono tracking-wider -mt-1 font-semibold uppercase">AI Copilot</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1.5">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                isActive 
                  ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' 
                  : 'text-dark-muted hover:text-white hover:bg-dark-hover'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-dark-muted group-hover:text-white'}`} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Settings / Model Configuration Panel */}
      <div className="p-4 border-t border-dark-border bg-dark-bg/40">
        <div className="flex items-center gap-2 mb-2">
          <Cpu className="w-4 h-4 text-brand-accent" />
          <span className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Model Settings</span>
        </div>
        <select
          value={modelOverride}
          onChange={(e) => setModelOverride(e.target.value)}
          className="w-full bg-dark-bg border border-dark-border rounded-lg text-xs py-2 px-3 text-dark-text focus:outline-none focus:border-brand-primary cursor-pointer transition-colors"
        >
          <option value="gpt-4o">GPT-4o (Default)</option>
          <option value="gpt-4-turbo">GPT-4 Turbo</option>
          <option value="gpt-4">GPT-4 (Standard)</option>
          <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
        </select>
        <p className="text-[10px] text-dark-muted mt-2 text-center">
          OpenAI API configuration
        </p>
      </div>
    </div>
  );
};
