import React from 'react';
import { AlertCircle, AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ErrorLogSection = ({ errors = [], totalErrors = 0 }) => {
  const [isExpanded, setIsExpanded] = React.useState(false);

  if (totalErrors === 0) return null;

  return (
    <div className="bg-white dark:bg-slate-800 border-0.5 border-borderBeige dark:border-slate-700 rounded-card overflow-hidden">
      <button 
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-medium text-slate-900 dark:text-white">Validation Errors Identified</h3>
            <p className="text-xs text-slate-500">{totalErrors} data quality issues found in the uploaded file.</p>
          </div>
        </div>
        {isExpanded ? <ChevronDown className="w-5 h-5 text-slate-400" /> : <ChevronRight className="w-5 h-5 text-slate-400" />}
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden border-t-0.5 border-borderBeige dark:border-slate-700"
          >
            <div className="max-h-64 overflow-y-auto p-2 space-y-1">
              {errors.length > 0 ? (
                errors.map((error, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors">
                    {error.severity === 'error' ? (
                      <AlertCircle className="w-4 h-4 text-highRisk flex-shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-mediumRisk flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500 uppercase">Row {error.row_number} • {error.field_name}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                          error.severity === 'error' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-amber-50 text-amber-600 border-amber-100'
                        } border-0.5`}>
                          {error.error_type}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 truncate">
                        {error.error_type === 'missing' ? 'REQUIRED FIELD IS EMPTY' : `INVALID FORMAT: "${error.original_value}"`}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-sm text-slate-500 italic">
                  Fetching error details...
                </div>
              )}
              {totalErrors > errors.length && (
                <div className="p-3 text-center text-xs text-slate-400 font-medium">
                  + {totalErrors - errors.length} more errors found
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ErrorLogSection;
