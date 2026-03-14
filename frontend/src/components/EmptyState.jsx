import React from 'react';
import { Search } from 'lucide-react';

const EmptyState = ({ message, subtext, actionLabel, onAction, icon: Icon = Search }) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center space-y-4">
      <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-full">
        <Icon className="w-12 h-12 text-slate-400" />
      </div>
      <div className="space-y-1">
        <h3 className="text-lg font-medium text-slate-800 dark:text-slate-100">{message}</h3>
        <p className="text-sm text-slate-500 max-w-xs mx-auto">{subtext}</p>
      </div>
      {actionLabel && (
        <button
          onClick={onAction}
          className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-component hover:opacity-90 transition-opacity"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
