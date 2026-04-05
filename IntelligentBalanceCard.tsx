'use client';

import { useState, useEffect } from 'react';
import { IntelligentBalanceService } from '@/lib/services/banking/intelligentBalanceService';
import { designTokens } from '@/lib/design-system';
import { formatCurrency } from '@/lib/utils/currency';

interface IntelligentBalanceCardProps {
  storeId: string;
  bankAccountId?: string;
}

export default function IntelligentBalanceCard({ storeId, bankAccountId }: IntelligentBalanceCardProps) {
  const [balance, setBalance] = useState<any>(null);
  const [breakdown, setBreakdown] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (storeId) {
      loadData();
    }
  }, [storeId, bankAccountId]);

  const loadData = async () => {
    setIsLoading(true);
    const [balanceData, breakdownData] = await Promise.all([
      IntelligentBalanceService.getActualBalance(storeId, bankAccountId),
      IntelligentBalanceService.getBalanceBreakdown(storeId, bankAccountId),
    ]);
    setBalance(balanceData);
    setBreakdown(breakdownData);
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="bg-gradient-to-br from-slate-900/50 to-slate-800/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-slate-700 rounded w-1/2"></div>
          <div className="h-8 bg-slate-700 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  if (!balance) return null;

  const getHealthColor = () => {
    if (balance.net_cash_flow > 0) return 'text-emerald-400';
    if (balance.net_cash_flow < 0) return 'text-red-400';
    return 'text-slate-400';
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-emerald-900/30 to-emerald-800/20 backdrop-blur-xl rounded-2xl border border-emerald-800/50 p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">💰</span>
              <h3 className={designTokens.typography.cardTitle}>Actual Balance (Cleaned)</h3>
            </div>
            <p className={designTokens.typography.body}>
              {balance.valid_transaction_count} valid transactions
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            {balance.transfers_excluded > 0 && (
              <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-xs font-medium">
                🔁 {balance.transfers_excluded} transfers excluded
              </span>
            )}
            {balance.invalid_transactions_excluded > 0 && (
              <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded-lg text-xs font-medium">
                ⚠️ {balance.invalid_transactions_excluded} invalid excluded
              </span>
            )}
          </div>
        </div>

        <div className="text-4xl font-bold text-emerald-100 mb-6">
          {formatCurrency(balance.actual_balance, balance.currency)}
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="bg-slate-900/40 rounded-xl p-4">
            <div className="text-emerald-400 text-sm font-medium mb-1">Total Income</div>
            <div className="text-xl font-bold text-slate-100">
              {formatCurrency(balance.total_income, balance.currency)}
            </div>
          </div>
          <div className="bg-slate-900/40 rounded-xl p-4">
            <div className="text-red-400 text-sm font-medium mb-1">Total Expenses</div>
            <div className="text-xl font-bold text-slate-100">
              {formatCurrency(balance.total_expenses, balance.currency)}
            </div>
          </div>
          <div className="bg-slate-900/40 rounded-xl p-4">
            <div className={`text-sm font-medium mb-1 ${getHealthColor()}`}>Net Cash Flow</div>
            <div className={`text-xl font-bold ${getHealthColor()}`}>
              {formatCurrency(balance.net_cash_flow, balance.currency)}
            </div>
          </div>
        </div>
      </div>

      {breakdown && (
        <div className="bg-gradient-to-br from-slate-900/50 to-slate-800/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
          <h4 className={`${designTokens.typography.cardTitle} mb-4`}>
            Category Breakdown
          </h4>
          <div className="space-y-3">
            {Object.entries(breakdown)
              .filter(([_, amount]) => Math.abs(amount as number) > 0)
              .sort((a, b) => Math.abs(b[1] as number) - Math.abs(a[1] as number))
              .map(([category, amount]) => {
                const amountNum = amount as number;
                const isPositive = amountNum > 0;
                return (
                  <div key={category} className="flex items-center justify-between p-3 bg-slate-800/30 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className={`text-lg ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isPositive ? '📈' : '📉'}
                      </span>
                      <span className="text-slate-200 font-medium capitalize">
                        {category.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <span className={`font-semibold ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                      {isPositive ? '+' : ''}{formatCurrency(amountNum, balance.currency)}
                    </span>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
