'use client';

import { useState, useEffect } from 'react';
import { cashFlowService } from '@/lib/services/suppliers/cashFlowService';

interface CashControlPanelProps {
  estimatedSpend: number;
  onOptimize?: () => void;
}

export default function CashControlPanel({ estimatedSpend, onOptimize }: CashControlPanelProps) {
  const [cashStatus, setCashStatus] = useState({
    status: 'safe' as 'safe' | 'tight' | 'risk',
    availableCash: 0,
    reservedCash: 0,
    pendingPayments: 0,
    utilization: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCashStatus();
  }, []);

  const loadCashStatus = async () => {
    const status = await cashFlowService.getCashStatus();
    setCashStatus(status);
    setLoading(false);
  };

  const getStatusColor = () => {
    switch (cashStatus.status) {
      case 'safe': return 'from-green-500/10 to-emerald-500/10 border-green-500/30';
      case 'tight': return 'from-yellow-500/10 to-orange-500/10 border-yellow-500/30';
      case 'risk': return 'from-red-500/10 to-pink-500/10 border-red-500/30';
    }
  };

  const getStatusTextColor = () => {
    switch (cashStatus.status) {
      case 'safe': return 'text-green-400';
      case 'tight': return 'text-yellow-400';
      case 'risk': return 'text-red-400';
    }
  };

  const getStatusIcon = () => {
    switch (cashStatus.status) {
      case 'safe': return '✅';
      case 'tight': return '⚠️';
      case 'risk': return '🚨';
    }
  };

  const remainingAfterPurchase = cashStatus.availableCash - estimatedSpend;
  const canAfford = remainingAfterPurchase >= 0;

  return (
    <div className={`bg-gradient-to-br ${getStatusColor()} rounded-lg border p-6`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{getStatusIcon()}</span>
          <div>
            <h3 className="text-lg font-semibold text-white">Cash Flow Status</h3>
            <p className={`text-sm ${getStatusTextColor()} font-medium capitalize`}>
              {cashStatus.status}
            </p>
          </div>
        </div>
        <button
          onClick={loadCashStatus}
          className="text-xs text-cyan-400 hover:text-cyan-300"
        >
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-slate-900/50 rounded-lg p-3">
          <p className="text-xs text-slate-400 mb-1">Available Cash</p>
          <p className="text-xl font-bold text-white">
            ${cashStatus.availableCash.toLocaleString()}
          </p>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-3">
          <p className="text-xs text-slate-400 mb-1">Reserved</p>
          <p className="text-xl font-bold text-slate-400">
            ${cashStatus.reservedCash.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Estimated Spend:</span>
          <span className="text-white font-medium">${estimatedSpend.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Remaining:</span>
          <span className={`font-medium ${canAfford ? 'text-green-400' : 'text-red-400'}`}>
            ${remainingAfterPurchase.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Pending Payments:</span>
          <span className="text-orange-400 font-medium">
            ${cashStatus.pendingPayments.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-700">
        <div className="flex justify-between items-center text-xs mb-2">
          <span className="text-slate-400">Utilization</span>
          <span className={getStatusTextColor()}>{Math.round(cashStatus.utilization)}%</span>
        </div>
        <div className="w-full bg-slate-700 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${
              cashStatus.status === 'safe'
                ? 'bg-green-500'
                : cashStatus.status === 'tight'
                ? 'bg-yellow-500'
                : 'bg-red-500'
            }`}
            style={{ width: `${Math.min(cashStatus.utilization, 100)}%` }}
          />
        </div>
      </div>

      {!canAfford && onOptimize && (
        <button
          onClick={onOptimize}
          className="w-full mt-4 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors text-sm font-medium"
        >
          Auto-Adjust to Budget
        </button>
      )}

      {canAfford && cashStatus.status === 'safe' && (
        <div className="mt-4 p-2 bg-green-500/10 rounded-lg text-xs text-green-400 text-center">
          ✓ Sufficient funds available
        </div>
      )}
    </div>
  );
}
