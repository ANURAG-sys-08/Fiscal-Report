import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  Trash2, 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle 
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Document } from '../context/AppContext';

export const UploadPortal: React.FC = () => {
  const { documents, refreshDocuments, apiBaseUrl } = useApp();
  
  // Form states
  const [companyName, setCompanyName] = useState('');
  const [docType, setDocType] = useState('10-K');
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [quarter, setQuarter] = useState('');
  const [file, setFile] = useState<File | null>(null);
  
  // Interaction states
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Determine if quarter is relevant
  const isQuarterRequired = docType === '10-Q' || docType === 'Transcript';

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => {
    setDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === 'application/pdf' || droppedFile.name.endsWith('.pdf')) {
        setFile(droppedFile);
        setUploadError(null);
      } else {
        setUploadError('Only PDF files are supported.');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'application/pdf' || selectedFile.name.endsWith('.pdf')) {
        setFile(selectedFile);
        setUploadError(null);
      } else {
        setUploadError('Only PDF files are supported.');
      }
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setUploadError('Please select or drop a PDF file.');
      return;
    }
    if (!companyName.trim()) {
      setUploadError('Please specify the company name.');
      return;
    }
    if (!year.trim() || isNaN(Number(year))) {
      setUploadError('Please enter a valid numeric year.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('company_name', companyName.trim());
    formData.append('document_type', docType);
    formData.append('year', year);
    if (isQuarterRequired && quarter) {
      formData.append('quarter', quarter);
    }

    try {
      // 1. Upload file and save metadata
      const uploadRes = await fetch(`${apiBaseUrl}/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!uploadRes.ok) {
        const errorData = await uploadRes.json();
        throw new Error(errorData.detail || 'Upload failed');
      }

      const docData: Document = await uploadRes.json();

      // 2. Trigger background ingestion
      const ingestRes = await fetch(`${apiBaseUrl}/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_id: docData.id }),
      });

      if (!ingestRes.ok) {
        throw new Error('Upload succeeded, but failed to start ingestion pipeline.');
      }

      setUploadSuccess(`Successfully uploaded and queued "${file.name}" for analysis.`);
      setFile(null);
      setCompanyName('');
      setQuarter('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      
      // Refresh global state
      await refreshDocuments();
    } catch (err: any) {
      setUploadError(err.message || 'An unexpected error occurred during upload.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId: number) => {
    if (!window.confirm('Are you sure you want to delete this document and all its embedded chunks?')) {
      return;
    }
    try {
      const response = await fetch(`${apiBaseUrl}/documents/${docId}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        refreshDocuments();
      } else {
        alert('Failed to delete document.');
      }
    } catch (error) {
      console.error('Delete document error:', error);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in p-2">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Upload Center</h2>
        <p className="text-dark-muted text-sm mt-1">
          Add new financial files (10-K, 10-Q, transcript reports) to feed the AI Copilot.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form and Dropzone */}
        <div className="lg:col-span-2 bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl space-y-6">
          <h3 className="font-semibold text-lg text-white border-b border-dark-border pb-3 flex items-center gap-2">
            <Upload className="w-5 h-5 text-brand-primary" />
            File Ingestion Portal
          </h3>

          <form onSubmit={handleFormSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-dark-muted uppercase tracking-wider mb-2">
                  Company Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Microsoft, Apple"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl px-4 py-3 text-sm text-dark-text placeholder-dark-muted/50 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-dark-muted uppercase tracking-wider mb-2">
                  Document Type
                </label>
                <select
                  value={docType}
                  onChange={(e) => {
                    setDocType(e.target.value);
                    if (e.target.value === '10-K' || e.target.value === 'Presentation') {
                      setQuarter('');
                    }
                  }}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl px-4 py-3 text-sm text-dark-text focus:outline-none focus:border-brand-primary"
                >
                  <option value="10-K">Annual Report (10-K)</option>
                  <option value="10-Q">Quarterly Report (10-Q)</option>
                  <option value="Transcript">Earnings Call Transcript</option>
                  <option value="Presentation">Investor Presentation</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-dark-muted uppercase tracking-wider mb-2">
                  Fiscal Year
                </label>
                <input
                  type="number"
                  placeholder="e.g. 2024"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl px-4 py-3 text-sm text-dark-text focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-dark-muted uppercase tracking-wider mb-2">
                  Fiscal Quarter
                </label>
                <select
                  value={quarter}
                  onChange={(e) => setQuarter(e.target.value)}
                  disabled={!isQuarterRequired}
                  className={`w-full bg-dark-bg border border-dark-border rounded-xl px-4 py-3 text-sm text-dark-text focus:outline-none focus:border-brand-primary ${
                    !isQuarterRequired ? 'opacity-40 cursor-not-allowed' : ''
                  }`}
                  required={isQuarterRequired}
                >
                  <option value="">Select Quarter</option>
                  <option value="Q1">Q1</option>
                  <option value="Q2">Q2</option>
                  <option value="Q3">Q3</option>
                  <option value="Q4">Q4</option>
                </select>
              </div>
            </div>

            {/* Dropzone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
                dragging 
                  ? 'border-brand-primary bg-brand-primary/5 scale-[0.99]' 
                  : file 
                    ? 'border-brand-secondary bg-brand-secondary/5' 
                    : 'border-dark-border hover:border-brand-primary hover:bg-dark-hover/35'
              }`}
            >
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                ref={fileInputRef}
                className="hidden"
              />
              
              {file ? (
                <div className="text-center space-y-2">
                  <FileText className="w-12 h-12 text-brand-secondary mx-auto" />
                  <p className="text-sm font-semibold text-white">{file.name}</p>
                  <p className="text-xs text-dark-muted">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB • PDF file selected
                  </p>
                </div>
              ) : (
                <div className="text-center space-y-2">
                  <Upload className="w-12 h-12 text-dark-muted mx-auto" />
                  <p className="text-sm font-medium text-white">Drag & drop your PDF file here</p>
                  <p className="text-xs text-dark-muted">or click to browse local files (PDF only)</p>
                </div>
              )}
            </div>

            {/* Messages */}
            {uploadError && (
              <div className="bg-brand-danger/10 border border-brand-danger/20 rounded-xl p-4 text-brand-danger text-sm flex items-start gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            {uploadSuccess && (
              <div className="bg-brand-secondary/10 border border-brand-secondary/20 rounded-xl p-4 text-brand-secondary text-sm flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{uploadSuccess}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={uploading}
              className="w-full bg-brand-primary hover:bg-brand-primary/95 text-white py-3.5 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing PDF and Extracting Embeddings...
                </>
              ) : (
                'Upload and Ingest Document'
              )}
            </button>
          </form>
        </div>

        {/* Info panel */}
        <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl space-y-5">
          <h3 className="font-semibold text-lg text-white border-b border-dark-border pb-3">
            Supported formats
          </h3>
          <ul className="space-y-4 text-sm text-dark-muted">
            <li className="flex items-start gap-3">
              <div className="w-6 h-6 rounded bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0 font-mono text-xs font-bold">10K</div>
              <div>
                <strong className="text-white">Annual Reports (10-K)</strong>
                <p className="text-xs text-dark-muted mt-0.5">Comprehensive report filed annually by public companies. Used for metrics extraction & long term risks.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="w-6 h-6 rounded bg-brand-secondary/10 text-brand-secondary flex items-center justify-center shrink-0 font-mono text-xs font-bold">10Q</div>
              <div>
                <strong className="text-white">Quarterly Reports (10-Q)</strong>
                <p className="text-xs text-dark-muted mt-0.5">Quarterly financial updates. Crucial for tracing short-term financial changes.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="w-6 h-6 rounded bg-brand-accent/10 text-brand-accent flex items-center justify-center shrink-0 font-mono text-xs font-bold">ETC</div>
              <div>
                <strong className="text-white">Earnings Call Transcripts</strong>
                <p className="text-xs text-dark-muted mt-0.5">Q&A sessions with management. Ideal for extracting executive expectations and non-quantitative summaries.</p>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* Uploaded Documents List */}
      <div className="bg-dark-card border border-dark-border rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4 border-b border-dark-border pb-3">
          <h3 className="font-semibold text-lg text-white">Document Repository</h3>
          <span className="text-xs bg-dark-bg border border-dark-border px-2.5 py-1 rounded-full text-dark-muted font-mono">
            {documents.length} File{documents.length !== 1 ? 's' : ''}
          </span>
        </div>

        {documents.length === 0 ? (
          <div className="text-center py-12 text-dark-muted space-y-2">
            <FileText className="w-12 h-12 mx-auto text-dark-border" />
            <p>No documents found in the database.</p>
            <p className="text-xs">Upload your first PDF document above to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-dark-muted">
              <thead>
                <tr className="border-b border-dark-border text-xs text-dark-muted uppercase font-semibold">
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4">File Name</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/40">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-dark-hover/10 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-white">{doc.company_name}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold font-mono bg-dark-bg border border-dark-border text-dark-text">
                        {doc.document_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {doc.year} {doc.quarter ? `• ${doc.quarter}` : ''}
                    </td>
                    <td className="py-3.5 px-4 truncate max-w-xs text-xs font-mono text-dark-muted">{doc.file_name}</td>
                    <td className="py-3.5 px-4">
                      {doc.status === 'completed' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-secondary/15 text-brand-secondary">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Ready
                        </span>
                      )}
                      {doc.status === 'processing' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-primary/15 text-brand-primary">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Ingesting
                        </span>
                      )}
                      {doc.status === 'pending' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-warning/15 text-brand-warning">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Pending
                        </span>
                      )}
                      {doc.status === 'failed' && (
                        <span 
                          title={doc.error_message || 'Unknown ingestion error'} 
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-danger/15 text-brand-danger cursor-help"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Failed
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="text-dark-muted hover:text-brand-danger p-1 rounded-lg hover:bg-brand-danger/10 transition-colors"
                        title="Delete Document"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
