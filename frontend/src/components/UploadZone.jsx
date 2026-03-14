import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, X, ChevronRight } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const REQUIRED_COLUMNS = [
  'customer_id', 'full_name', 'pan_number', 'email', 'phone', 'country', 'transaction_amount', 'transaction_date'
];

const UploadZone = ({ onUploadSuccess }) => {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const [missingColumns, setMissingColumns] = useState([]);
  const inputRef = useRef(null);
  const { addToast } = useToast();

  const validateFile = (file) => {
    const isCSV = file.type === 'text/csv' || file.name.endsWith('.csv');
    const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || file.name.endsWith('.xlsx');
    
    if (!isCSV && !isExcel) {
      setError("Invalid file type. Please upload a CSV or XLSX file.");
      return false;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File exceeds 10MB limit. Please reduce file size and try again.");
      return false;
    }

    return true;
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  const processFile = (selectedFile) => {
    setError(null);
    setMissingColumns([]);
    
    if (validateFile(selectedFile)) {
      setFile(selectedFile);
      // Simulate reading headers for CSV
      if (selectedFile.name.endsWith('.csv')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const text = e.target.result;
          const headers = text.split('\n')[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
          const missing = REQUIRED_COLUMNS.filter(col => !headers.includes(col));
          if (missing.length > 0) {
            setMissingColumns(missing);
            setError("Some required columns are missing.");
          }
        };
        reader.readAsText(selectedFile);
      }
    }
  };

  const clearFile = (e) => {
    e.stopPropagation();
    setFile(null);
    setError(null);
    setMissingColumns([]);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-4">
      <motion.div
        onDragEnter={() => setDragActive(true)}
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.[0]) processFile(e.dataTransfer.files[0]);
        }}
        animate={{ scale: dragActive ? 1.02 : 1 }}
        onClick={() => inputRef.current?.click()}
        className={`relative min-h-[220px] rounded-card border-2 border-dashed transition-all flex flex-col items-center justify-center p-8 cursor-pointer ${
          dragActive ? 'border-primary bg-primary/5' : 
          error ? 'border-highRisk bg-highRisk/5' : 'border-borderBeige dark:border-slate-700 bg-white dark:bg-slate-800'
        }`}
      >
        <input ref={inputRef} type="file" className="hidden" onChange={handleFileChange} accept=".csv,.xlsx" />
        
        {!file ? (
          <>
            <div className="bg-primary/10 dark:bg-primary/20 p-4 rounded-full mb-4">
              <UploadCloud className="w-10 h-10 text-primary" />
            </div>
            <h3 className="text-lg font-medium text-slate-800 dark:text-slate-100">Drag and drop your file here</h3>
            <p className="text-sm text-slate-500 mt-1">CSV or XLSX — max 10MB</p>
            <button className="mt-6 px-6 py-2 border-primary border-0.5 text-primary rounded-component font-medium hover:bg-primary/5">
              Browse files
            </button>
          </>
        ) : (
          <div className="w-full max-w-sm space-y-4">
            <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-component border-0.5 border-borderBeige dark:border-slate-600">
              <div className="p-2 bg-white dark:bg-slate-800 rounded-lg shadow-sm">
                <FileText className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{file.name}</p>
                <p className="text-xs text-slate-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
              </div>
              {error ? (
                <AlertCircle className="w-5 h-5 text-highRisk shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-lowRisk shrink-0" />
              )}
              <button onClick={clearFile} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full transition-colors">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            
            {!error && (
              <button
                onClick={(e) => { e.stopPropagation(); onUploadSuccess(file); }}
                className="w-full py-3 bg-primary text-white font-medium rounded-component flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 transition-all"
              >
                Analyse now <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-highRisk/5 border-highRisk/20 border-0.5 p-4 rounded-card space-y-2">
              <div className="flex items-center gap-2 text-highRisk">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="text-sm font-medium">{error}</span>
              </div>
              {missingColumns.length > 0 && (
                <div className="pl-6 space-y-1">
                  <p className="text-xs text-highRisk opacity-80 uppercase tracking-wider font-semibold">Missing Columns:</p>
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
                    {missingColumns.map(col => (
                      <li key={col} className="text-sm text-highRisk/80 flex items-center gap-1.5">
                        <div className="w-1 h-1 rounded-full bg-highRisk/40" /> {col}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UploadZone;
