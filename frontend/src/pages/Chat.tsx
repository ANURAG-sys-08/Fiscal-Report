import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Bot, 
  User, 
  SlidersHorizontal, 
  BookOpen,
  X,
  FileText,
  Loader2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Citation } from '../context/AppContext';

export const ResearchChat: React.FC = () => {
  const { 
    documents, 
    chatMessages, 
    addMessage, 
    clearChat, 
    apiBaseUrl, 
    modelOverride 
  } = useApp();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Active chat filters
  const [selectedCompany, setSelectedCompany] = useState('All');
  const [selectedDocType, setSelectedDocType] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedQuarter, setSelectedQuarter] = useState('All');

  // Modal state for viewing citation text
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, loading]);

  // Derived filter options
  const companies = Array.from(new Set(documents.filter(d => d.status === 'completed').map(d => d.company_name)));
  const years = Array.from(new Set(documents.filter(d => d.status === 'completed').map(d => d.year.toString()))).sort((a, b) => b.localeCompare(a));
  const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
  const docTypes = ['10-K', '10-Q', 'Transcript', 'Presentation'];

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input.trim();
    setInput('');
    addMessage('user', userText);
    setLoading(true);

    // Build payload filters
    const filters: any = {};
    if (selectedCompany !== 'All') filters.company_name = selectedCompany;
    if (selectedDocType !== 'All') filters.document_type = selectedDocType;
    if (selectedYear !== 'All') filters.year = Number(selectedYear);
    if (selectedQuarter !== 'All') filters.quarter = selectedQuarter;

    try {
      const response = await fetch(`${apiBaseUrl}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: userText,
          filters: Object.keys(filters).length > 0 ? filters : null,
          model_override: modelOverride
        })
      });

      if (response.ok) {
        const data = await response.json();
        addMessage('bot', data.answer, data.citations);
      } else {
        const errorData = await response.json();
        addMessage('bot', `Error: ${errorData.detail || 'Failed to fetch response from API.'}`);
      }
    } catch (error: any) {
      addMessage('bot', `Connection error: ${error.message || 'Could not connect to FastAPI backend.'}`);
    } finally {
      setLoading(false);
    }
  };

  // Safe simple markdown component parsing bold text, headers, bullet lists and citation links
  const renderFormattedText = (text: string, citations: Citation[] = []) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let content: React.ReactNode = line;
      
      // Parse list items
      const isListItem = line.trim().startsWith('- ') || line.trim().startsWith('* ');
      if (isListItem) {
        content = line.trim().substring(2);
      }

      // Parse headers
      const isHeader = line.startsWith('### ');
      if (isHeader) {
        content = line.substring(4);
      }

      // Parse Bold tags: **text**
      let textContent = content as string;

      // First run bold replacements, then citation replacements
      // For simplicity, we split text by double asterisks and process
      const boldParts = textContent.split('**');
      const formattedParts: React.ReactNode[] = [];

      boldParts.forEach((part, bIdx) => {
        const isBold = bIdx % 2 !== 0;
        
        // Inside this part, parse citation brackets
        const subParts = part.split(/(\[\d+\])/g);
        const subPartsElements = subParts.map((subPart, sIdx) => {
          const isCitation = subPart.match(/^\[\d+\]$/);
          if (isCitation) {
            const num = parseInt(subPart.slice(1, -1));
            const citationObj = citations[num - 1];
            if (citationObj) {
              return (
                <button
                  key={sIdx}
                  onClick={() => setSelectedCitation(citationObj)}
                  className="bg-brand-primary/10 hover:bg-brand-primary/30 border border-brand-primary/30 text-brand-primary px-1.5 py-0.5 rounded text-[11px] font-bold font-mono mx-0.5 transition-colors duration-200 cursor-pointer align-super"
                >
                  {num}
                </button>
              );
            }
          }
          return subPart;
        });

        if (isBold) {
          formattedParts.push(<strong key={bIdx} className="text-white font-semibold">{subPartsElements}</strong>);
        } else {
          formattedParts.push(...subPartsElements);
        }
      });

      if (isHeader) {
        return <h4 key={idx} className="text-base font-bold text-white mt-4 mb-2">{formattedParts}</h4>;
      }
      if (isListItem) {
        return (
          <li key={idx} className="list-disc ml-6 mt-1.5 text-sm text-dark-text leading-relaxed">
            {formattedParts}
          </li>
        );
      }
      return line.trim() === '' ? <div key={idx} className="h-2" /> : <p key={idx} className="text-sm text-dark-text leading-relaxed mt-1.5">{formattedParts}</p>;
    });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] relative animate-fade-in pr-2">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-dark-border pb-4 mb-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Research Terminal</h2>
          <p className="text-dark-muted text-xs mt-0.5">Ask deep questions. Filters restrict search index scope.</p>
        </div>
        
        <div className="flex gap-2">
          {chatMessages.length > 0 && (
            <button
              onClick={clearChat}
              className="text-xs text-dark-muted hover:text-brand-danger bg-dark-bg border border-dark-border px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              Clear Conversation
            </button>
          )}

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl border transition-all duration-300 cursor-pointer ${
              showFilters 
                ? 'bg-brand-primary text-white border-brand-primary' 
                : 'bg-dark-card border-dark-border text-dark-muted hover:text-white hover:border-brand-primary/40'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters {selectedCompany !== 'All' || selectedDocType !== 'All' || selectedYear !== 'All' ? '(Active)' : ''}
          </button>
        </div>
      </div>

      {/* Collapsible Search Metadata Filters Drawer */}
      {showFilters && (
        <div className="bg-dark-card border border-dark-border rounded-2xl p-4 mb-4 grid grid-cols-2 md:grid-cols-4 gap-4 animate-slide-down">
          <div>
            <label className="block text-[10px] font-bold text-dark-muted uppercase tracking-wider mb-2">Company</label>
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className="w-full bg-dark-bg border border-dark-border rounded-lg text-xs py-2 px-2 text-dark-text focus:outline-none focus:border-brand-primary"
            >
              <option value="All">All Companies</option>
              {companies.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-dark-muted uppercase tracking-wider mb-2">Doc Type</label>
            <select
              value={selectedDocType}
              onChange={(e) => setSelectedDocType(e.target.value)}
              className="w-full bg-dark-bg border border-dark-border rounded-lg text-xs py-2 px-2 text-dark-text focus:outline-none focus:border-brand-primary"
            >
              <option value="All">All Formats</option>
              {docTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-dark-muted uppercase tracking-wider mb-2">Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full bg-dark-bg border border-dark-border rounded-lg text-xs py-2 px-2 text-dark-text focus:outline-none focus:border-brand-primary"
            >
              <option value="All">All Years</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-dark-muted uppercase tracking-wider mb-2">Quarter</label>
            <select
              value={selectedQuarter}
              onChange={(e) => setSelectedQuarter(e.target.value)}
              disabled={selectedDocType === '10-K'}
              className="w-full bg-dark-bg border border-dark-border rounded-lg text-xs py-2 px-2 text-dark-text focus:outline-none focus:border-brand-primary disabled:opacity-40"
            >
              <option value="All">All Quarters</option>
              {quarters.map(q => <option key={q} value={q}>{q}</option>)}
            </select>
          </div>
        </div>
      )}

      {/* Messages Thread container */}
      <div className="flex-1 overflow-y-auto bg-dark-card border border-dark-border rounded-2xl p-6 mb-4 space-y-6">
        {chatMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-dark-muted max-w-md mx-auto space-y-4">
            <Bot className="w-14 h-14 text-brand-primary/40 animate-bounce" />
            <div>
              <h4 className="text-white font-bold text-base">Start Financial Research</h4>
              <p className="text-sm mt-1">Ask questions about risks, operational changes, and financial data. The Copilot retrieves relevant extracts to formulate structured answers.</p>
            </div>
            <div className="flex flex-col gap-2 w-full text-xs bg-dark-bg p-4 border border-dark-border rounded-xl">
              <span className="font-semibold text-white text-left uppercase tracking-wider text-[10px] mb-1">Example prompt:</span>
              <button 
                onClick={() => setInput("What were the biggest risks mentioned in 2024?")}
                className="text-left hover:text-white hover:underline truncate py-1 text-dark-muted"
              >
                "What were the biggest risks mentioned in 2024?"
              </button>
              <button 
                onClick={() => setInput("Compare Apple and Microsoft AI investments.")}
                className="text-left hover:text-white hover:underline truncate py-1 text-dark-muted"
              >
                "Compare Apple and Microsoft AI investments."
              </button>
            </div>
          </div>
        ) : (
          chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-4 max-w-3xl ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
            >
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center border ${
                msg.sender === 'user' 
                  ? 'bg-brand-primary border-brand-primary/20 text-white' 
                  : 'bg-dark-bg border-dark-border text-brand-accent'
              }`}>
                {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div className={`space-y-4 rounded-2xl px-5 py-4 ${
                msg.sender === 'user'
                  ? 'bg-brand-primary text-white font-medium shadow-md shadow-brand-primary/10'
                  : 'bg-dark-bg/60 border border-dark-border text-dark-text'
              }`}>
                {msg.sender === 'user' ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                ) : (
                  <div>
                    <div className="space-y-1.5">{renderFormattedText(msg.text, msg.citations)}</div>
                    
                    {/* Citations Footer */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="border-t border-dark-border mt-5 pt-3.5 space-y-2">
                        <span className="text-[10px] font-bold text-dark-muted uppercase tracking-wider block flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-brand-secondary" />
                          Source Citations ({msg.citations.length})
                        </span>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                          {msg.citations.map((cit, cIdx) => (
                            <button
                              key={cIdx}
                              onClick={() => setSelectedCitation(cit)}
                              className="text-left bg-dark-bg border border-dark-border hover:border-brand-primary/40 hover:bg-dark-hover/10 rounded-xl p-2.5 transition-all text-xs font-mono text-white flex items-start gap-2.5 cursor-pointer group"
                            >
                              <span className="bg-brand-primary/10 text-brand-primary px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 mt-0.5 font-mono">
                                {cIdx + 1}
                              </span>
                              <div className="truncate flex-1">
                                <span className="font-semibold text-white block truncate">{cit.company_name} {cit.year} {cit.document_type}</span>
                                <span className="text-dark-muted block text-[10px] mt-0.5">Page {cit.page_number} • Click to read excerpt</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                <span className="text-[9px] text-dark-muted block text-right mt-1 font-mono uppercase tracking-widest">{msg.timestamp}</span>
              </div>
            </div>
          ))
        )}

        {/* Loading Spinner Indicator */}
        {loading && (
          <div className="flex gap-4 max-w-xl">
            <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center border bg-dark-bg border-dark-border text-brand-accent">
              <Bot className="w-4 h-4 animate-bounce" />
            </div>
            <div className="bg-dark-bg/60 border border-dark-border rounded-2xl px-5 py-4 flex items-center gap-3">
              <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
              <span className="text-xs font-semibold text-dark-muted uppercase tracking-wider">AI is processing source files...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input controls form */}
      <form onSubmit={handleSendMessage} className="flex gap-3 items-center">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={loading ? "AI is generating answer..." : "Ask a question about the financial filings..."}
          className="flex-1 bg-dark-card border border-dark-border rounded-xl px-5 py-4 text-sm text-dark-text placeholder-dark-muted/50 focus:outline-none focus:border-brand-primary disabled:opacity-50"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="bg-brand-primary hover:bg-brand-primary/95 disabled:bg-dark-border text-white p-4 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>

      {/* Modal View for Original File Excerpts */}
      {selectedCitation && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-card border border-dark-border w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl animate-scale-up">
            {/* Header */}
            <div className="px-6 py-4 border-b border-dark-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand-primary" />
                <h3 className="font-bold text-white text-base">Source Segment</h3>
              </div>
              <button 
                onClick={() => setSelectedCitation(null)}
                className="text-dark-muted hover:text-white p-1 rounded-lg hover:bg-dark-hover transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {/* Metadata bar */}
            <div className="px-6 py-3 bg-dark-bg/60 border-b border-dark-border flex flex-wrap gap-4 text-xs font-mono text-white">
              <div>
                <span className="text-dark-muted mr-1.5 uppercase font-bold">Company:</span>
                <span className="font-semibold">{selectedCitation.company_name}</span>
              </div>
              <div>
                <span className="text-dark-muted mr-1.5 uppercase font-bold">Doc Type:</span>
                <span className="font-semibold">{selectedCitation.document_type}</span>
              </div>
              <div>
                <span className="text-dark-muted mr-1.5 uppercase font-bold">Period:</span>
                <span className="font-semibold">{selectedCitation.year} {selectedCitation.quarter ? `(${selectedCitation.quarter})` : ''}</span>
              </div>
              <div>
                <span className="text-dark-muted mr-1.5 uppercase font-bold">Page:</span>
                <span className="font-semibold">{selectedCitation.page_number}</span>
              </div>
            </div>
            {/* Content text */}
            <div className="p-6 max-h-[300px] overflow-y-auto">
              <p className="text-dark-text text-sm leading-relaxed font-mono whitespace-pre-wrap select-text">
                "{selectedCitation.text}"
              </p>
            </div>
            {/* Footer */}
            <div className="px-6 py-3 bg-dark-bg/40 border-t border-dark-border flex justify-between items-center text-[10px] text-dark-muted font-mono uppercase">
              <span>File: {selectedCitation.file_name}</span>
              <button
                onClick={() => setSelectedCitation(null)}
                className="bg-brand-primary hover:bg-brand-primary/95 text-white font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
