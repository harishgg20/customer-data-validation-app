import React from 'react';
import { X, Shield, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Badge from './Badge';
import { formatCurrency } from '../lib/utils';

const RecordDetailsModal = ({ isOpen, onClose, record, currency = "USD" }) => {
  if (!isOpen || !record) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        />
        
        {/* Modal Content */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-2xl bg-white dark:bg-slate-800 rounded-card shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="p-6 border-b-0.5 border-borderBeige dark:border-slate-700 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
            <div>
              <h2 className="text-xl font-medium text-slate-900 dark:text-white">{record.name || 'Customer Details'}</h2>
              <p className="text-sm text-slate-400 mt-0.5 font-mono uppercase">{record.id || 'No ID'}</p>
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-8">
            {/* Risk Summary */}
            <section className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-component border-0.5 border-borderBeige dark:border-slate-700">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Risk Score</span>
                <div className="flex items-end gap-2 mt-1">
                  <span className={`text-3xl font-bold ${
                    record.risk_score > 60 ? 'text-highRisk' : 
                    record.risk_score > 30 ? 'text-mediumRisk' : 
                    'text-success'
                  }`}>
                    {Math.round(record.risk_score || 0)}
                  </span>
                  <span className="text-sm text-slate-500 pb-1">/ 100</span>
                </div>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-component border-0.5 border-borderBeige dark:border-slate-700">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Status</span>
                <div className="mt-1">
                  <Badge variant={record.risk_label?.toLowerCase()} className="text-sm py-1 px-3">
                    {record.risk_label || 'Unknown'} Risk
                  </Badge>
                </div>
              </div>
            </section>

            {/* Compliance Flags */}
            <section className="space-y-3">
              <h3 className="text-sm font-medium text-slate-900 dark:text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" /> Compliance Checks
              </h3>
              <div className="space-y-2">
                {/* FATF */}
                <div className="flex items-center justify-between p-3 rounded-component border-0.5 border-borderBeige dark:border-slate-700">
                  <div className="flex items-center gap-3">
                    <div className={`p-1.5 rounded-full ${record.fatf_flag ? 'bg-amber-100 text-amber-600' : 'bg-green-100 text-green-600'}`}>
                      {record.fatf_flag ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">FATF Watchlist</p>
                      <p className="text-xs text-slate-400">{record.country || 'No country data'}</p>
                    </div>
                  </div>
                  {record.fatf_flag ? (
                    <Badge variant={record.fatf_level === 'black' ? 'high' : 'medium'}>
                      {record.fatf_level} List
                    </Badge>
                  ) : <span className="text-xs font-medium text-success">Pass</span>}
                </div>

                {/* OFAC Name */}
                <div className="flex items-center justify-between p-3 rounded-component border-0.5 border-borderBeige dark:border-slate-700">
                  <div className="flex items-center gap-3">
                    <div className={`p-1.5 rounded-full ${record.ofac_name_flag ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                      {record.ofac_name_flag ? <Shield className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Sanctions Screening</p>
                      {record.ofac_name_matched && (
                        <p className="text-xs text-slate-400">Matched: {record.ofac_name_matched} ({Math.round(record.ofac_confidence)}%)</p>
                      )}
                    </div>
                  </div>
                  {record.ofac_name_flag ? (
                    <Badge variant="high">Match Identified</Badge>
                  ) : <span className="text-xs font-medium text-success">No Match</span>}
                </div>
              </div>
            </section>

            {/* Rule Triggers */}
            <section className="space-y-3">
              <h3 className="text-sm font-medium text-slate-900 dark:text-white flex items-center gap-2">
                <Info className="w-4 h-4 text-primary" /> Risk Analysis Insights
              </h3>
              {record.risk_rules_triggered?.length > 0 ? (
                <ul className="space-y-2">
                  {record.risk_rules_triggered.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-3 p-3 bg-red-50/50 dark:bg-red-900/10 border-0.5 border-red-100 dark:border-red-900/30 rounded-component">
                      <AlertTriangle className="w-4 h-4 text-highRisk mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-slate-700 dark:text-slate-300">{rule}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-4 text-center border-0.5 border-dashed border-borderBeige dark:border-slate-700 rounded-component">
                  <p className="text-sm text-slate-400">No specific risk rules triggered.</p>
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-medium text-slate-900 dark:text-white">Additional Information</h3>
              <div className="grid grid-cols-2 gap-y-4 text-sm">
                <div>
                  <p className="text-slate-400 text-xs text-uppercase tracking-tight">Financial Profile</p>
                  <p className="font-medium text-slate-700 dark:text-slate-200">{formatCurrency(record.txn_amount || record.amount || record.Amount || 0, currency)}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs text-uppercase tracking-tight">Email Address</p>
                  <p className="font-medium text-slate-700 dark:text-slate-200 truncate pr-2" title={record.email || record.Email}>{record.email || record.Email || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs text-uppercase tracking-tight">Contact Number</p>
                  <p className="font-medium text-slate-700 dark:text-slate-200">{record.phone || record.Phone || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs text-uppercase tracking-tight">Location</p>
                  <p className="font-medium text-slate-700 dark:text-slate-200">{record.country || record.Country || 'Global'}</p>
                </div>
              </div>
            </section>
          </div>

          <div className="p-6 bg-slate-50 dark:bg-slate-900/50 border-t-0.5 border-borderBeige dark:border-slate-700">
            <button 
              onClick={onClose}
              className="w-full py-2.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium rounded-component hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
            >
              Close Details
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default RecordDetailsModal;
