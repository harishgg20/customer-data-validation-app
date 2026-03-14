import React, { useEffect, useState } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

const KPICard = ({ label, value, color = 'slate' }) => {
  const [displayValue, setDisplayValue] = useState(0);
  
  const spring = useSpring(0, { stiffness: 100, damping: 30 });
  const rounded = useTransform(spring, (latest) => Math.round(latest));

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    return rounded.on("change", (latest) => setDisplayValue(latest));
  }, [rounded]);

  const colorClasses = {
    slate: 'bg-slate-50 text-slate-800',
    amber: 'bg-mediumRisk-bg text-mediumRisk',
    red: 'bg-highRisk-bg text-highRisk',
  };

  return (
    <div className={`p-4 rounded-component border-0.5 border-borderBeige space-y-1 ${colorClasses[color]}`}>
      <div className="text-[13px] opacity-70 font-normal">{label}</div>
      <div className="text-[28px] font-medium leading-none">
        {displayValue.toLocaleString()}
      </div>
    </div>
  );
};

export default KPICard;
