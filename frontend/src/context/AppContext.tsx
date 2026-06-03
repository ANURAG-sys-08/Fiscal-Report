import React, { createContext, useContext, useState, useEffect } from 'react';

export interface Document {
  id: number;
  company_name: string;
  document_type: string;
  year: number;
  quarter: string | null;
  file_name: string;
  status: string;
  error_message: string | null;
  created_at: string;
}

export interface Citation {
  document_id: number;
  file_name: string;
  company_name: string;
  document_type: string;
  year: number;
  quarter: string | null;
  page_number: number;
  text: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  citations?: Citation[];
  timestamp: string;
}

interface AppContextType {
  documents: Document[];
  loadingDocs: boolean;
  refreshDocuments: () => Promise<void>;
  selectedCompanyA: string;
  setSelectedCompanyA: (c: string) => void;
  selectedCompanyB: string;
  setSelectedCompanyB: (c: string) => void;
  yearFilter: string;
  setYearFilter: (y: string) => void;
  quarterFilter: string;
  setQuarterFilter: (q: string) => void;
  docTypeFilter: string;
  setDocTypeFilter: (t: string) => void;
  modelOverride: string;
  setModelOverride: (m: string) => void;
  chatMessages: ChatMessage[];
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  addMessage: (sender: 'user' | 'bot', text: string, citations?: Citation[]) => void;
  clearChat: () => void;
  apiBaseUrl: string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loadingDocs, setLoadingDocs] = useState<boolean>(false);
  const [selectedCompanyA, setSelectedCompanyA] = useState<string>('');
  const [selectedCompanyB, setSelectedCompanyB] = useState<string>('');
  const [yearFilter, setYearFilter] = useState<string>('All');
  const [quarterFilter, setQuarterFilter] = useState<string>('All');
  const [docTypeFilter, setDocTypeFilter] = useState<string>('All');
  const [modelOverride, setModelOverride] = useState<string>('gpt-4o');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const apiBaseUrl = 'http://localhost:8000';

  const refreshDocuments = async () => {
    setLoadingDocs(true);
    try {
      const response = await fetch(`${apiBaseUrl}/documents`);
      if (response.ok) {
        const data = await response.json();
        setDocuments(data);
        // Set default companies if none selected
        if (data.length > 0) {
          const companies = Array.from(new Set(data.map((d: Document) => d.company_name))) as string[];
          if (companies.length > 0 && !selectedCompanyA) {
            setSelectedCompanyA(companies[0]);
          }
          if (companies.length > 1 && !selectedCompanyB) {
            setSelectedCompanyB(companies[1]);
          } else if (companies.length > 0 && !selectedCompanyB) {
            setSelectedCompanyB(companies[0]);
          }
        }
      }
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    refreshDocuments();
  }, []);

  // Poll for document status if any doc is pending or processing
  useEffect(() => {
    const hasActiveTasks = documents.some(
      (d) => d.status === 'pending' || d.status === 'processing'
    );
    if (hasActiveTasks) {
      const interval = setInterval(() => {
        fetch(`${apiBaseUrl}/documents`)
          .then((res) => {
            if (res.ok) return res.json();
            throw new Error();
          })
          .then((data) => setDocuments(data))
          .catch((err) => console.error('Failed to poll documents:', err));
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [documents, apiBaseUrl]);

  const addMessage = (sender: 'user' | 'bot', text: string, citations?: Citation[]) => {
    const newMessage: ChatMessage = {
      id: Math.random().toString(36).substring(2, 9),
      sender,
      text,
      citations,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setChatMessages((prev) => [...prev, newMessage]);
  };

  const clearChat = () => {
    setChatMessages([]);
  };

  return (
    <AppContext.Provider
      value={{
        documents,
        loadingDocs,
        refreshDocuments,
        selectedCompanyA,
        setSelectedCompanyA,
        selectedCompanyB,
        setSelectedCompanyB,
        yearFilter,
        setYearFilter,
        quarterFilter,
        setQuarterFilter,
        docTypeFilter,
        setDocTypeFilter,
        modelOverride,
        setModelOverride,
        chatMessages,
        setChatMessages,
        addMessage,
        clearChat,
        apiBaseUrl,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
