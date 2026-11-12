import React from 'react';

export default function LoadingState({
  rows = 3,
  variant = 'card',       // 'card' | 'row' | 'text'
  label = 'Đang tải...',
  className = '',
}) {
  return (
    <div className={`animate-pulse ${className}`} role="status" aria-label={label}>
      {Array.from({ length: rows }).map((_, i) => {
        if (variant === 'row') {
          return (
            <div key={i} className="flex items-center gap-3 py-3 border-b border-slate-100 last:border-0">
              <div className="h-10 w-10 shrink-0 rounded-lg bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-2/3 rounded bg-slate-200" />
                <div className="h-2 w-1/3 rounded bg-slate-100" />
              </div>
            </div>
          );
        }
        if (variant === 'text') {
          return (
            <div key={i} className={`h-3 rounded bg-slate-200 ${i % 2 === 0 ? 'w-full' : 'w-3/4'}`} />
          );
        }
        // 'card'
        return (
          <div key={i} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-4 w-1/2 rounded bg-slate-200" />
              <div className="h-8 w-12 rounded-lg bg-slate-100" />
            </div>
            <div className="h-3 w-2/3 rounded bg-slate-100" />
            <div className="h-3 w-1/3 rounded bg-slate-100" />
          </div>
        );
      })}
      <span className="sr-only">{label}</span>
    </div>
  );
}