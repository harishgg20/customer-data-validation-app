import React from 'react';
import { Shield, AlertTriangle, CheckCircle2 } from 'lucide-react';
import Badge from './Badge';

const ComplianceCard = ({ title, icon: Icon, items, footer }) => {
  return (
    <div className="bg-white dark:bg-slate-800 border-0.5 border-borderBeige dark:border-slate-700 rounded-card p-5 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-5 h-5 text-primary" />
        <h3 className="font-medium text-slate-800 dark:text-slate-100">{title}</h3>
      </div>
      
      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between">
            <span className="text-sm text-slate-600 dark:text-slate-400">{item.label}</span>
            <Badge variant={item.variant}>{item.count}</Badge>
          </div>
        ))}
      </div>

      <div className="pt-4 border-t-0.5 border-borderBeige dark:border-slate-700 text-[10px] text-slate-400 uppercase tracking-widest font-medium">
        {footer}
      </div>
    </div>
  );
};

export default ComplianceCard;
