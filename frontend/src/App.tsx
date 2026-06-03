import React, { useState } from 'react';
import { AppProvider } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { UploadPortal } from './pages/Upload';
import { ResearchChat } from './pages/Chat';
import { CompanyComparison } from './pages/Comparison';
import { FinancialAnalytics } from './pages/Analytics';

import './App.css';

const AppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard setActiveTab={setActiveTab} />;
      case 'upload':
        return <UploadPortal />;
      case 'chat':
        return <ResearchChat />;
      case 'comparison':
        return <CompanyComparison />;
      case 'analytics':
        return <FinancialAnalytics />;
      default:
        return <Dashboard setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="flex h-screen bg-dark-bg text-dark-text overflow-hidden">
      {/* Sidebar Navigation */}
      <div className="print:hidden">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>

      {/* Main Work Area Container */}
      <main className="flex-1 h-full overflow-y-auto px-8 py-8 select-text print:p-0">
        <div className="max-w-7xl mx-auto h-full">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
