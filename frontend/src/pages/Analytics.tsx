import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  TrendingUp, 
  Loader2, 
  Building2, 
  DollarSign, 
  Wallet, 
  Activity, 
  Download 
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const FinancialAnalytics: React.FC = () => {
  const { documents, apiBaseUrl } = useApp();
  const [selectedCompany, setSelectedCompany] = useState('');
  const [metrics, setMetrics] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Extract unique companies list
  const companies = Array.from(new Set(documents.filter(d => d.status === 'completed').map(d => d.company_name)));

  // Initialize selected company
  useEffect(() => {
    if (companies.length > 0 && !selectedCompany) {
      setSelectedCompany(companies[0]);
    }
  }, [companies]);

  // Fetch metrics on company change
  const fetchMetrics = async () => {
    if (!selectedCompany) return;
    setLoading(true);
    try {
      const response = await fetch(`${apiBaseUrl}/metrics?company_name=${encodeURIComponent(selectedCompany)}`);
      if (response.ok) {
        const data = await response.json();
        setMetrics(data);
      }
    } catch (error) {
      console.error('Error fetching analytics metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, [selectedCompany, documents]);

  // Sort metrics chronologically for charts (Year/Quarter ascending)
  const chartData = [...metrics]
    .sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      const qA = a.quarter || '';
      const qB = b.quarter || '';
      return qA.localeCompare(qB);
    })
    .map(item => ({
      ...item,
      period: item.quarter ? `${item.year} ${item.quarter}` : `${item.year} (FY)`,
      revenue: item.revenue || 0,
      netIncome: item.net_income || 0,
      cashFlow: item.operating_cash_flow || 0,
      eps: item.eps || 0
    }));

  const latestMetrics = metrics[0] || null;

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-8 animate-fade-in p-2 print:p-0">
      {/* Title */}
      <div className="flex items-center justify-between border-b border-dark-border pb-4 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Financial Analytics</h2>
          <p className="text-dark-muted text-sm mt-1">
            Visual metrics breakdown, growth charts, and trend line mapping.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportPDF}
            disabled={metrics.length === 0}
            className="bg-dark-card border border-dark-border hover:border-brand-primary/40 text-dark-text hover:text-brand-primary text-xs font-semibold px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            Print Report
          </button>
          
          <div className="flex items-center gap-2 bg-dark-card border border-dark-border rounded-xl px-3.5 py-1.5">
            <Building2 className="w-4 h-4 text-brand-primary" />
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className="bg-transparent text-sm font-semibold text-white focus:outline-none cursor-pointer"
            >
              {companies.map(c => <option key={c} value={c} className="bg-dark-card text-white">{c}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Print only Header */}
      <div className="hidden print:block mb-8">
        <h1 className="text-3xl font-extrabold text-black uppercase tracking-wider">FiscalReport Financial Analysis</h1>
        <h2 className="text-xl font-bold text-gray-700 mt-2">Company: {selectedCompany}</h2>
        <p className="text-sm text-gray-500 mt-1">Generated dynamically via AI Ingestion pipeline.</p>
      </div>

      {loading ? (
        <div className="h-96 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-brand-primary" />
          <span className="text-sm text-dark-muted font-semibold uppercase tracking-wider">Loading company financial charts...</span>
        </div>
      ) : metrics.length === 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-2xl p-12 text-center text-dark-muted space-y-4 max-w-md mx-auto">
          <Building2 className="w-16 h-16 mx-auto text-dark-border animate-pulse" />
          <div>
            <h4 className="text-white font-bold text-base">No Data Points Ingested</h4>
            <p className="text-sm mt-1">Please process a financial document for <strong className="text-white">"{selectedCompany}"</strong> with correct metadata in the Upload Center first.</p>
          </div>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl flex items-center gap-5">
              <div className="w-12 h-12 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Revenue (Latest)</p>
                <h4 className="text-2xl font-bold text-white mt-1">
                  {latestMetrics?.revenue ? `$${latestMetrics.revenue.toLocaleString()}M` : 'N/A'}
                </h4>
                <span className="text-[10px] text-dark-muted mt-0.5 block">Fiscal Year {latestMetrics?.year}</span>
              </div>
            </div>

            <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl flex items-center gap-5">
              <div className="w-12 h-12 rounded-xl bg-brand-secondary/10 text-brand-secondary flex items-center justify-center shrink-0">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Net Income (Latest)</p>
                <h4 className="text-2xl font-bold text-white mt-1">
                  {latestMetrics?.net_income ? `$${latestMetrics.net_income.toLocaleString()}M` : 'N/A'}
                </h4>
                <span className="text-[10px] text-dark-muted mt-0.5 block">Fiscal Year {latestMetrics?.year}</span>
              </div>
            </div>

            <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl flex items-center gap-5">
              <div className="w-12 h-12 rounded-xl bg-brand-accent/10 text-brand-accent flex items-center justify-center shrink-0">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-dark-muted uppercase tracking-wider">Operating Cash Flow</p>
                <h4 className="text-2xl font-bold text-white mt-1">
                  {latestMetrics?.operating_cash_flow ? `$${latestMetrics.operating_cash_flow.toLocaleString()}M` : 'N/A'}
                </h4>
                <span className="text-[10px] text-dark-muted mt-0.5 block">Fiscal Year {latestMetrics?.year}</span>
              </div>
            </div>

            <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl flex items-center gap-5">
              <div className="w-12 h-12 rounded-xl bg-brand-warning/10 text-brand-warning flex items-center justify-center shrink-0">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-dark-muted uppercase tracking-wider">EPS (Latest)</p>
                <h4 className="text-2xl font-bold text-white mt-1">
                  {latestMetrics?.eps ? `$${latestMetrics.eps}` : 'N/A'}
                </h4>
                <span className="text-[10px] text-dark-muted mt-0.5 block">Fiscal Year {latestMetrics?.year}</span>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Chart 1: Revenue & Net Income Trend */}
            <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl space-y-4 print:border-gray-300">
              <h3 className="font-semibold text-base text-white border-b border-dark-border pb-3 flex items-center gap-2 print:text-black print:border-gray-200">
                <TrendingUp className="w-4 h-4 text-brand-primary" />
                Revenue & Net Income Growth Trend
              </h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222C3E" className="print:stroke-gray-200" />
                    <XAxis dataKey="period" stroke="#9CA3AF" tickLine={false} className="text-xs print:stroke-gray-700" />
                    <YAxis stroke="#9CA3AF" tickLine={false} className="text-xs print:stroke-gray-700" unit="M" />
                    <Tooltip contentStyle={{ backgroundColor: '#151B26', border: '1px solid #222C3E', borderRadius: '8px' }} />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Line name="Revenue ($M)" type="monotone" dataKey="revenue" stroke="#3B82F6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    <Line name="Net Income ($M)" type="monotone" dataKey="netIncome" stroke="#10B981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Cash Flow vs Net Income */}
            <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl space-y-4 print:border-gray-300">
              <h3 className="font-semibold text-base text-white border-b border-dark-border pb-3 flex items-center gap-2 print:text-black print:border-gray-200">
                <Wallet className="w-4 h-4 text-brand-accent" />
                Operating Cash Flow Conversion Rates
              </h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222C3E" className="print:stroke-gray-200" />
                    <XAxis dataKey="period" stroke="#9CA3AF" tickLine={false} className="text-xs print:stroke-gray-700" />
                    <YAxis stroke="#9CA3AF" tickLine={false} className="text-xs print:stroke-gray-700" unit="M" />
                    <Tooltip contentStyle={{ backgroundColor: '#151B26', border: '1px solid #222C3E', borderRadius: '8px' }} />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Bar name="Operating Cash Flow ($M)" dataKey="cashFlow" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                    <Bar name="Net Income ($M)" dataKey="netIncome" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Metrics Data Table */}
          <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl print:border-gray-300">
            <h3 className="font-semibold text-base text-white border-b border-dark-border pb-3 mb-4 print:text-black print:border-gray-200">
              Historical Fin Metrics Repository
            </h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-dark-muted">
                <thead>
                  <tr className="border-b border-dark-border text-xs text-dark-muted uppercase font-semibold print:border-gray-300 print:text-black">
                    <th className="py-3 px-4">Fiscal Period</th>
                    <th className="py-3 px-4 text-right">Revenue</th>
                    <th className="py-3 px-4 text-right">Net Income</th>
                    <th className="py-3 px-4 text-right">Operating Income</th>
                    <th className="py-3 px-4 text-right">Cash Flow</th>
                    <th className="py-3 px-4 text-right">EPS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-border/40 print:divide-gray-200">
                  {metrics.map((item, idx) => (
                    <tr key={idx} className="hover:bg-dark-hover/10 transition-colors print:text-black print:hover:bg-transparent">
                      <td className="py-3.5 px-4 font-semibold text-white print:text-black">
                        {item.year} {item.quarter ? `• ${item.quarter}` : ' (Full Year)'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-mono">
                        {item.revenue ? `$${item.revenue.toLocaleString()}M` : 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-mono">
                        {item.net_income ? `$${item.net_income.toLocaleString()}M` : 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-mono">
                        {item.operating_income ? `$${item.operating_income.toLocaleString()}M` : 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-mono">
                        {item.operating_cash_flow ? `$${item.operating_cash_flow.toLocaleString()}M` : 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-mono">
                        {item.eps !== null ? `$${item.eps}` : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
