import React from 'react';

export const Skeleton = ({ className = '' }: { className?: string }) => {
  return (
    <div className={`animate-pulse bg-slate-200 rounded-md ${className}`}></div>
  );
};

export const TableSkeleton = ({ rows = 5 }) => (
  <div className="w-full space-y-3 p-4">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex gap-4">
        <Skeleton className="h-10 w-1/4" />
        <Skeleton className="h-10 w-2/4" />
        <Skeleton className="h-10 w-1/4" />
      </div>
    ))}
  </div>
);