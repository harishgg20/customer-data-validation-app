import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, ExternalLink, Calendar, FileText, Database, ArrowRight } from 'lucide-react';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import { formatDate } from '../lib/utils';
import { useToast } from '../context/ToastContext';

const History = () => {
  const [history, setHistory] = useState([]);
  const navigate = useNavigate();
  const { addToast } = useToast();

  useEffect(() => {
    const saved = localStorage.getItem('kyc_history');
    if (saved) {
      setHistory(JSON.parse(saved).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
    }
  }, []);

  const clearHistory = () => {
    localStorage.removeItem('kyc_history');
    setHistory([]);
    addToast('History cleared', 'success');
  };

  if (history.length === 0) {
    return (
      <div className="py-12">
        <EmptyState 
          title="No history found" 
          description="Your recent analyses will appear here once you upload some data."
          actionText="Go to upload"
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-medium text-slate-900 dark:text-white">Analysis History</h1>
          <p className="text-sm text-slate-500">History is stored locally in your browser.</p>
        </div>
        <button 
          onClick={clearHistory}
          className="flex items-center gap-2 px-4 py-2 border-0.5 border-red-200 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-component transition-colors text-sm font-medium"
        >
          <Trash2 className="w-4 h-4" /> Clear history
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 border-0.5 border-borderBeige dark:border-slate-700 rounded-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 text-xs uppercase tracking-wider text-slate-500 font-medium">
                <th className="px-6 py-4">File Name</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Records</th>
                <th className="px-6 py-4">Risk Profile</th>
                <th className="px-6 py-4 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y-0.5 divide-borderBeige dark:divide-slate-700">
              {history.map((job) => (
                <tr key={job.job_id} className="hover:bg-slate-50 dark:hover:bg-slate-900/20 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded text-slate-400 group-hover:text-primary transition-colors">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-900 dark:text-white line-clamp-1">{job.fileName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{job.job_id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatDate(job.timestamp)}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                      <Database className="w-3.5 h-3.5 text-slate-400" />
                      {job.recordCount} records
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-1.5">
                      {job.risk.high > 0 && <Badge variant="high">{job.risk.high}</Badge>}
                      {job.risk.medium > 0 && <Badge variant="medium">{job.risk.medium}</Badge>}
                      <Badge variant="low">{job.risk.low}</Badge>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => navigate(`/dashboard?job_id=${job.job_id}`)}
                      className="p-2 text-slate-400 hover:text-primary transition-colors hover:bg-primary/5 rounded"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default History;
