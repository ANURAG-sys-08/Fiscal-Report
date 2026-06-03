import React from 'react';
import { 
  FileText, 
  Building2, 
  CheckCircle2, 
  HelpCircle, 
  MessageSquare, 
  TrendingUp, 
  GitCompare,
  XCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface DashboardProps {
  setActiveTab: (tab: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ setActiveTab }) => {
  const { documents, loadingDocs } = useApp();

  // Compute stats
  const totalDocs = documents.length;
  const uniqueCompanies = Array.from(new Set(documents.map(d => d.company_name))).length;
  const successfulIngests = documents.filter(d => d.status === 'completed').length;
  const failedIngests = documents.filter(d => d.status === 'failed').length;

  const sampleQuestions = [
    "What were the biggest risks mentioned in 2024?",
    "How did revenue change from 2023 to 2024?",
    "What were management's growth expectations?",
    "Summarize the earnings call highlights."
  ];

  return (
    <div className="space-y-8 animate-fade-in p-2">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-brand-primary/10 via-brand-accent/5 to-transparent border border-dark-border rounded-3xl p-8 relative overflow-hidden">
        <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-10 flex items-center justify-center">
          <TrendingUp className="w-64 h-64 text-brand-primary" />
        </div>
        
        <div className="max-w-2xl space-y-3 relative z-10">
          <span className="text-brand-primary text-xs font-bold tracking-widest uppercase bg-brand-primary/10 px-3 py-1 rounded-full">
            Financial Research Copilot
          </span>
          <h2 className="text-3xl font-extrabold text-white tracking-tight leading-tight">
            Analyze SEC Filings & Transcripts in Real-Time
          </h2>
          <p className="text-dark-muted text-sm leading-relaxed">
            Upload company financial files and use advanced Retrieval-Augmented Generation (RAG) to compare performance, extract metrics, and perform instant risk analysis.
          </p>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setActiveTab('upload')}
              className="bg-brand-primary hover:bg-brand-primary/95 text-white text-xs font-semibold px-5 py-3 rounded-xl transition-colors cursor-pointer shadow-lg shadow-brand-primary/20"
            >
              Upload PDF Reports
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className="bg-dark-hover border border-dark-border text-white text-xs font-semibold px-5 py-3 rounded-xl transition-colors hover:text-brand-primary hover:border-brand-primary/40 cursor-pointer"
            >
              Start Researching
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl flex items-center gap-5">
          <div className="w-12 h-12 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Total Documents</p>
            <h4 className="text-2xl font-bold text-white mt-1">
              {loadingDocs ? '...' : totalDocs}
            </h4>
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl flex items-center gap-5">
          <div className="w-12 h-12 rounded-xl bg-brand-secondary/10 text-brand-secondary flex items-center justify-center shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Companies Tracked</p>
            <h4 className="text-2xl font-bold text-white mt-1">
              {loadingDocs ? '...' : uniqueCompanies}
            </h4>
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl flex items-center gap-5">
          <div className="w-12 h-12 rounded-xl bg-brand-accent/10 text-brand-accent flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Indexed Ready</p>
            <h4 className="text-2xl font-bold text-white mt-1">
              {loadingDocs ? '...' : successfulIngests}
            </h4>
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl flex items-center gap-5">
          <div className="w-12 h-12 rounded-xl bg-brand-danger/10 text-brand-danger flex items-center justify-center shrink-0">
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Ingestion Failures</p>
            <h4 className="text-2xl font-bold text-white mt-1">
              {loadingDocs ? '...' : failedIngests}
            </h4>
          </div>
        </div>
      </div>

      {/* Main Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Suggested Prompts Guide */}
        <div className="lg:col-span-2 bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl space-y-5">
          <h3 className="font-semibold text-lg text-white border-b border-dark-border pb-3 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-brand-primary" />
            Quick Start Research Guide
          </h3>
          <p className="text-sm text-dark-muted leading-relaxed">
            Ready to explore? Go to the <span className="text-brand-primary cursor-pointer hover:underline" onClick={() => setActiveTab('chat')}>Research Chat</span> tab and try asking these detailed questions about your uploaded documents:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {sampleQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setActiveTab('chat');
                  // We can add logic to paste this in chat input later
                }}
                className="text-left bg-dark-bg hover:bg-dark-hover/40 border border-dark-border p-4 rounded-xl text-xs text-dark-text font-medium transition-all duration-300 hover:border-brand-primary/30 flex items-start gap-3 cursor-pointer group"
              >
                <MessageSquare className="w-4 h-4 text-brand-accent mt-0.5 shrink-0 transition-transform group-hover:scale-110" />
                <span>"{q}"</span>
              </button>
            ))}
          </div>
        </div>

        {/* Feature Cards Column */}
        <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl space-y-4 flex flex-col justify-between">
          <h3 className="font-semibold text-lg text-white border-b border-dark-border pb-3">
            Core Modules
          </h3>
          <div className="space-y-4 flex-1 mt-4">
            <div 
              onClick={() => setActiveTab('comparison')}
              className="p-4 bg-dark-bg border border-dark-border rounded-xl cursor-pointer hover:border-brand-primary/30 hover:bg-dark-hover/20 transition-all duration-300 flex gap-4 items-center group"
            >
              <GitCompare className="w-8 h-8 text-brand-accent group-hover:rotate-12 transition-transform" />
              <div>
                <h5 className="text-sm font-semibold text-white">Company Comparison</h5>
                <p className="text-xs text-dark-muted mt-0.5">Compare two companies side-by-side on risks or investments.</p>
              </div>
            </div>

            <div 
              onClick={() => setActiveTab('analytics')}
              className="p-4 bg-dark-bg border border-dark-border rounded-xl cursor-pointer hover:border-brand-primary/30 hover:bg-dark-hover/20 transition-all duration-300 flex gap-4 items-center group"
            >
              <TrendingUp className="w-8 h-8 text-brand-secondary group-hover:translate-y-[-2px] transition-transform" />
              <div>
                <h5 className="text-sm font-semibold text-white">Financial Analytics</h5>
                <p className="text-xs text-dark-muted mt-0.5">Generate trend charts and extract core metrics like Revenue or Cash Flow.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
