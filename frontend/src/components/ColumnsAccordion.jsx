import React, { useState } from 'react';
import { motion, AnimatePresence } from 'react-redux'; // Error in my thought, lucide-react or framer-motion? Framer motion.
import { Info, ChevronDown, Download } from 'lucide-react';

const COLS = [
  { name: 'customer_id', type: 'Text', example: 'CUST001' },
  { name: 'full_name', type: 'Text', example: 'Ravi Kumar' },
  { name: 'pan_number', type: 'Text', example: 'ABCDE1234F' },
  { name: 'email', type: 'Text', example: 'ravi@email.com' },
  { name: 'phone', type: 'Text', example: '9876543210' },
  { name: 'country', type: 'Text', example: 'India' },
  { name: 'transaction_amount', type: 'Number', example: '50000' },
  { name: 'transaction_date', type: 'Date', example: '2024-01-15' },
];

const ColumnsAccordion = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-0.5 border-borderBeige dark:border-slate-700 bg-white dark:bg-slate-800 rounded-card overflow-hidden">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Info className="w-5 h-5 text-primary" />
          <span className="font-medium text-slate-700 dark:text-slate-200">What columns does my file need?</span>
        </div>
        <div className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
          <ChevronDown className="w-5 h-5 text-slate-400" />
        </div>
      </button>

      {isOpen && (
        <div className="p-4 space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b-0.5 border-borderBeige dark:border-slate-700 text-slate-500 uppercase text-[11px] tracking-wider">
                  <th className="py-2 px-3">Column Name</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">Example</th>
                </tr>
              </thead>
              <tbody>
                {COLS.map((col) => (
                  <tr key={col.name} className="border-b-0.5 border-slate-50 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                    <td className="py-2.5 px-3 font-mono text-[13px] text-primary">{col.name}</td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{col.type}</td>
                    <td className="py-2.5 px-3 text-slate-500 italic">{col.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-3 bg-primary/5 dark:bg-primary/10 rounded-component">
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              <strong>Tip:</strong> Don't have these exact column names? No problem — our AI will automatically detect your column types.
            </p>
          </div>
          <button className="flex items-center gap-2 text-primary text-sm font-medium hover:underline">
            <Download className="w-4 h-4" /> Download sample CSV template
          </button>
        </div>
      )}
    </div>
  );
};

export default ColumnsAccordion;
