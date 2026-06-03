import React, { useState } from 'react';
import { 
  GitCompare, 
  Loader2, 
  AlertCircle, 
  ArrowUpRight, 
  DollarSign, 
  ShieldAlert, 
  Lightbulb 
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const CompanyComparison: React.FC = () => {
  const { documents, apiBaseUrl } = useApp();

  const [companyA, setCompanyA] = useState('');
  const [companyB, setCompanyB] = useState('');
  const [selectedYear, setSelectedYear] = useState('All');
  const [compType, setCompType] = useState('general'); // 'general', 'metrics', 'risks', 'ai'

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Results
  const [comparisonText, setComparisonText] = useState<string | null>(null);
  const [metricsA, setMetricsA] = useState<any>(null);
  const [metricsB, setMetricsB] = useState<any>(null);

  // Derived unique lists
  const companies = Array.from(new Set(documents.filter(d => d.status === 'completed').map(d => d.company_name)));
  const years = Array.from(new Set(documents.filter(d => d.status === 'completed').map(d => d.year.toString()))).sort((a, b) => b.localeCompare(a));

  // Initialize companies if list is loaded
  React.useEffect(() => {
    if (companies.length > 0) {
      if (!companyA) setCompanyA(companies[0]);
      if (companies.length > 1 && !companyB) {
        setCompanyB(companies[1]);
      } else if (!companyB) {
        setCompanyB(companies[0]);
      }
    }
  }, [companies]);

  const handleCompareSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyA || !companyB) {
      setError('Please select both Company A and Company B.');
      return;
    }
    if (companyA === companyB) {
      setError('Please select two different companies to compare.');
      return;
    }

    setLoading(true);
    setError(null);
    setComparisonText(null);
    setMetricsA(null);
    setMetricsB(null);

    const payload: any = {
      company_a: companyA,
      company_b: companyB,
      comparison_type: compType
    };
    if (selectedYear !== 'All') {
      payload.year = Number(selectedYear);
    }

    try {
      const response = await fetch(`${apiBaseUrl}/compare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const data = await response.json();
        setComparisonText(data.comparison_text);
        setMetricsA(data.company_a_metrics);
        setMetricsB(data.company_b_metrics);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Comparison extraction failed.');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred during comparison.');
    } finally {
      setLoading(false);
    }
  };

  const renderComparisonText = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let content = line;
      const isListItem = line.trim().startsWith('- ') || line.trim().startsWith('* ');
      if (isListItem) {
        content = line.trim().substring(2);
      }
      const isHeader = line.startsWith('### ');
      const isHeader2 = line.startsWith('## ');
      if (isHeader) {
        content = line.substring(4);
      } else if (isHeader2) {
        content = line.substring(3);
      }

      // Safe simple double asterisks parser
      const parts = (content as string).split('**');
      const formattedParts = parts.map((part, pIdx) => {
        if (pIdx % 2 !== 0) {
          return <strong key={pIdx} className="text-white font-semibold">{part}</strong>;
        }
        return part;
      });

      if (isHeader2) {
        return <h3 key={idx} className="text-lg font-bold text-brand-primary mt-6 mb-3 border-b border-dark-border pb-1.5">{formattedParts}</h3>;
      }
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

  // Helper to draw comparative metric boxes
  const renderMetricComparisonRow = (label: string, valA: number | null, valB: number | null, suffix: string = 'M') => {
    if (valA === null && valB === null) return null;
    
    const formattedA = valA !== null ? `$${valA.toLocaleString()}${suffix}` : 'N/A';
    const formattedB = valB !== null ? `$${valB.toLocaleString()}${suffix}` : 'N/A';
    
    let variance = null;
    let arrow = null;
    let higherA = true;

    if (valA !== null && valB !== null && valA > 0 && valB > 0) {
      higherA = valA > valB;
      const pct = ((Math.abs(valA - valB) / Math.min(valA, valB)) * 100).toFixed(1);
      variance = `${pct}%`;
      arrow = higherA ? (
        <span className="flex items-center text-xs font-semibold text-brand-secondary">
          <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
          {companyA} is {variance} higher
        </span>
      ) : (
        <span className="flex items-center text-xs font-semibold text-brand-secondary">
          <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
          {companyB} is {variance} higher
        </span>
      );
    }

    return (
      <div className="bg-dark-bg/40 border border-dark-border/60 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-dark-muted uppercase tracking-wider">{label}</span>
          <div className="flex items-center gap-6 mt-1.5">
            <div>
              <span className="text-[10px] text-dark-muted block uppercase font-semibold">{companyA}</span>
              <span className="text-base font-bold text-white">{formattedA}</span>
            </div>
            <div className="h-8 w-px bg-dark-border" />
            <div>
              <span className="text-[10px] text-dark-muted block uppercase font-semibold">{companyB}</span>
              <span className="text-base font-bold text-white">{formattedB}</span>
            </div>
          </div>
        </div>
        <div className="md:text-right flex items-center justify-start md:justify-end">
          {arrow ? arrow : <span className="text-xs text-dark-muted font-mono">No direct variance</span>}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-fade-in p-2">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Company Comparison</h2>
        <p className="text-dark-muted text-sm mt-1">
          Perform relative analysis on key risks, financial metrics, and AI investments.
        </p>
      </div>

      {/* Selectors Panel */}
      <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl">
        <form onSubmit={handleCompareSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-dark-muted uppercase tracking-wider mb-2">Company A</label>
              <select
                value={companyA}
                onChange={(e) => setCompanyA(e.target.value)}
                className="w-full bg-dark-bg border border-dark-border rounded-xl px-4 py-3 text-sm text-dark-text focus:outline-none focus:border-brand-primary"
              >
                <option value="">Select Company A</option>
                {companies.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-dark-muted uppercase tracking-wider mb-2">Company B</label>
              <select
                value={companyB}
                onChange={(e) => setCompanyB(e.target.value)}
                className="w-full bg-dark-bg border border-dark-border rounded-xl px-4 py-3 text-sm text-dark-text focus:outline-none focus:border-brand-primary"
              >
                <option value="">Select Company B</option>
                {companies.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-dark-muted uppercase tracking-wider mb-2">Comparison Year</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full bg-dark-bg border border-dark-border rounded-xl px-4 py-3 text-sm text-dark-text focus:outline-none focus:border-brand-primary"
              >
                <option value="All">Latest Available</option>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-dark-muted uppercase tracking-wider mb-2">Comparison Dimension</label>
              <select
                value={compType}
                onChange={(e) => setCompType(e.target.value)}
                className="w-full bg-dark-bg border border-dark-border rounded-xl px-4 py-3 text-sm text-dark-text focus:outline-none focus:border-brand-primary"
              >
                <option value="general">Strategy & Operations</option>
                <option value="metrics">Financial Metrics (Revenue, EPS)</option>
                <option value="risks">Business & Market Risks</option>
                <option value="ai">AI & Tech Innovations</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="bg-brand-danger/10 border border-brand-danger/20 rounded-xl p-4 text-brand-danger text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !companyA || !companyB || companyA === companyB}
            className="w-full bg-brand-primary hover:bg-brand-primary/95 text-white py-3.5 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Aggregating extracts and generating comparative report...
              </>
            ) : (
              <>
                <GitCompare className="w-5 h-5" />
                Generate Cross-Company Comparison
              </>
            )}
          </button>
        </form>
      </div>

      {/* Comparison Output */}
      {comparisonText && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Structured Text Analysis */}
          <div className="lg:col-span-2 bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="font-semibold text-lg text-white border-b border-dark-border pb-3 flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-brand-accent animate-pulse" />
              AI Executive Analysis
            </h3>
            
            <div className="space-y-2 select-text">{renderComparisonText(comparisonText)}</div>
          </div>

          {/* Financial Metrics Cards (if metrics are available) */}
          <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl space-y-4 h-fit">
            <h3 className="font-semibold text-lg text-white border-b border-dark-border pb-3 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-brand-secondary" />
              Comparative Performance Metrics
            </h3>

            {(metricsA || metricsB) ? (
              <div className="space-y-4">
                {renderMetricComparisonRow('Revenue', metricsA?.revenue, metricsB?.revenue)}
                {renderMetricComparisonRow('Net Income', metricsA?.net_income, metricsB?.net_income)}
                {renderMetricComparisonRow('Operating Cash Flow', metricsA?.operating_cash_flow, metricsB?.operating_cash_flow)}
                {renderMetricComparisonRow('EPS', metricsA?.eps, metricsB?.eps, '')}
              </div>
            ) : (
              <div className="text-center py-12 text-dark-muted space-y-2">
                <ShieldAlert className="w-10 h-10 text-dark-border mx-auto" />
                <p className="text-xs">No cached financial metrics found for this comparison.</p>
                <p className="text-[10px] leading-relaxed">Ensure 10-K or 10-Q reports with full financial tables have been successfully processed for both companies.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
