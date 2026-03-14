import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

const STEPS = [
  'Uploading', 'Validating', 'Cleaning', 'Scoring', 'Generating Report'
];

const ProgressIndicator = ({ currentStep, progress }) => {
  return (
    <div className="w-full max-w-4xl mx-auto py-10 space-y-8">
      <div className="relative flex justify-between">
        {/* Background Line */}
        <div className="absolute top-5 left-0 w-full h-0.5 bg-slate-200 dark:bg-slate-700 -z-10" />
        
        {/* Progress Line */}
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }}
          className="absolute top-5 left-0 h-0.5 bg-primary -z-10 transition-all duration-500"
        />

        {STEPS.map((step, idx) => {
          const isActive = idx <= currentStep;
          const isCurrent = idx === currentStep;
          
          return (
            <div key={step} className="flex flex-col items-center gap-3">
              <motion.div
                initial={false}
                animate={{
                  backgroundColor: isActive ? '#185FA5' : '#e2e8f0',
                  scale: isCurrent ? 1.2 : 1,
                }}
                className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white dark:border-slate-800 transition-colors ${
                  isActive ? 'text-white' : 'text-slate-400'
                }`}
              >
                {idx < currentStep ? <Check className="w-5 h-5" /> : <span className="text-xs font-bold">{idx + 1}</span>}
              </motion.div>
              <span className={`text-xs font-medium tracking-tight whitespace-nowrap ${
                isActive ? 'text-primary' : 'text-slate-400'
              }`}>
                {step}
              </span>
            </div>
          );
        })}
      </div>

      <div className="space-y-2 text-center">
        <div className="text-sm font-medium text-slate-700 dark:text-slate-200 animate-pulse">
          {STEPS[currentStep]}...
        </div>
        <div className="w-full max-w-md mx-auto h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className="h-full bg-primary"
          />
        </div>
      </div>
    </div>
  );
};

export default ProgressIndicator;
