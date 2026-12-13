import React from 'react';

const SIZES = {
  sm: { padding: 'py-8', iconSize: 28, title: 'text-xs', desc: 'text-xs' },
  md: { padding: 'py-10', iconSize: 32, title: 'text-sm', desc: 'text-xs' },
  lg: { padding: 'py-16', iconSize: 48, title: 'text-base', desc: 'text-sm' },
};

export default function EmptyState({
  icon: Icon,
  title = 'Trống',
  description,
  action,
  size = 'md',
  className = '',
}) {
  const cfg = SIZES[size] || SIZES.md;

  return (
    <div className={`flex flex-col items-center justify-center text-center text-slate-400 ${cfg.padding} ${className}`}>
      {Icon && <Icon size={cfg.iconSize} className="mb-3 opacity-20" />}
      <p className={`font-medium ${cfg.title}`}>{title}</p>
      {description && (
        <p className={`mt-1 max-w-xs text-slate-400 ${cfg.desc}`}>{description}</p>
      )}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="max-md:min-h-11 mt-4 rounded-lg bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}