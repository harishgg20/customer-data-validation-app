import React, { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const PrivacyBanner = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const lastDismissed = localStorage.getItem('kyc_privacy_dismissed');
    const now = new Date().getTime();
    
    // Show if never dismissed or dismissed more than 24 hours ago
    if (!lastDismissed || now - parseInt(lastDismissed) > 24 * 60 * 60 * 1000) {
      setIsVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem('kyc_privacy_dismissed', new Date().getTime().toString());
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div 
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="bg-amber-50 dark:bg-amber-900/20 border-b-0.5 border-amber-200 dark:border-amber-800 overflow-hidden"
        >
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-start gap-4">
            <div className="p-1 bg-amber-100 dark:bg-amber-900/50 rounded-full mt-0.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                Data Privacy Warning
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5 leading-relaxed">
                This is an open portfolio project. Do not upload real customer data, PAN numbers, or any personally identifiable information. Use anonymised or synthetic data only.
              </p>
            </div>
            <button 
              onClick={handleDismiss}
              className="p-1 hover:bg-amber-200/50 dark:hover:bg-amber-800/50 rounded-full transition-colors"
            >
              <X className="w-4 h-4 text-amber-500" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PrivacyBanner;
