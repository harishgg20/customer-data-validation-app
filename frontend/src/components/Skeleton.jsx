import React from 'react';

export const Skeleton = ({ className }) => (
  <div className={`bg-slate-200 dark:bg-slate-700 animate-pulse rounded-md ${className}`} />
);

export const KPISkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
    {[1, 2, 3, 4].map((i) => (
      <Skeleton key={i} className="h-24" />
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 5 }) => (
  <div className="space-y-2">
    {Array.from({ length: rows }).map((_, i) => (
      <Skeleton key={i} className="h-10 w-full" />
    ))}
  </div>
);
