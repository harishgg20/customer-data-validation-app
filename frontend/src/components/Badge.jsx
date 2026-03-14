import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const riskStyles = {
  low: 'bg-lowRisk-bg text-lowRisk-text border-0.5 border-lowRisk/20',
  medium: 'bg-mediumRisk-bg text-mediumRisk-text border-0.5 border-mediumRisk/20',
  high: 'bg-highRisk-bg text-highRisk-text border-0.5 border-highRisk/20',
};

const Badge = ({ variant = 'low', children, className }) => {
  return (
    <span className={twMerge(
      "px-2 py-0.5 rounded-full text-xs font-medium border-0.5",
      riskStyles[variant] || riskStyles.low,
      className
    )}>
      {children}
    </span>
  );
};

export default Badge;
