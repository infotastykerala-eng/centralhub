'use client';

import { memo } from 'react';

interface BulkAction {
  id: string;
  label: string;
  icon: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger';
  disabled?: boolean;
}

interface BulkActionBarProps {
  selectedCount: number;
  totalCount: number;
  actions: BulkAction[];
  onDeselectAll: () => void;
  onSelectAll?: () => void;
}

const BulkActionBar = memo(({
  selectedCount,
  totalCount,
  actions,
  onDeselectAll,
  onSelectAll,
}: BulkActionBarProps) => {
  if (selectedCount === 0) return null;

  const getVariantClasses = (variant: string = 'secondary') => {
    switch (variant) {
      case 'primary':
        return 'bg-blue-600 hover:bg-blue-500 text-white border-blue-500/50 shadow-lg shadow-blue-500/30';
      case 'success':
        return 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500/50 shadow-lg shadow-emerald-500/30';
      case 'warning':
        return 'bg-orange-600 hover:bg-orange-500 text-white border-orange-500/50 shadow-lg shadow-orange-500/30';
      case 'danger':
        return 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500/50 shadow-lg shadow-rose-500/30';
      default:
        return 'bg-slate-700 hover:bg-slate-600 text-slate-100 border-slate-600/50 hover:shadow-lg';
    }
  };

  return (
    <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50 animate-slide-up">
      <div className="bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-slate-700/50 shadow-2xl px-6 py-4">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30">
              <span className="text-lg text-blue-400">✓</span>
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-100">
                {selectedCount} {selectedCount === 1 ? 'item' : 'items'} selected
              </div>
              <div className="text-xs text-slate-400">
                {selectedCount === totalCount ? 'All' : `${totalCount} total`}
              </div>
            </div>
          </div>

          <div className="h-10 w-px bg-slate-700/50"></div>

          <div className="flex items-center gap-2">
            {actions.map((action) => (
              <button
                key={action.id}
                onClick={action.onClick}
                disabled={action.disabled}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 ${getVariantClasses(action.variant)}`}
              >
                <span>{action.icon}</span>
                <span>{action.label}</span>
              </button>
            ))}
          </div>

          <div className="h-10 w-px bg-slate-700/50"></div>

          <div className="flex items-center gap-2">
            {onSelectAll && selectedCount < totalCount && (
              <button
                onClick={onSelectAll}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/50 transition-all"
              >
                Select All
              </button>
            )}
            <button
              onClick={onDeselectAll}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/50 transition-all"
            >
              Clear
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

BulkActionBar.displayName = 'BulkActionBar';

export default BulkActionBar;
