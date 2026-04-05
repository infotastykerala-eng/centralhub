'use client';

import { useState, useEffect } from 'react';
import { BankSyncService } from '@/lib/services/banking/bankSyncService';
import { CashflowService } from '@/lib/services/banking/cashflowService';
import { designTokens } from '@/lib/design-system';
import { formatCurrency } from '@/lib/utils/currency';

interface BankBalanceCardProps {
  storeId: string;
  showDetails?: boolean;
}

export default function BankBalanceCard({ storeId, showDetails = true }: BankBalanceCardProps) {
  const [summary, setSummary] = useState<any[]>([]);
  const [cashflow, setCashflow] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (storeId) {
      loadData();
    }
  }, [storeId]);

  const loadData = async () => {
    setIsLoading(true);
    const [summaryData, cashflowData] = await Promise.all([
      BankSyncService.getBankBalanceSummary(storeId),
      CashflowService.getCashflowAnalysis(storeId, 30)
    ]);
    setSummary(summaryData);
    setCashflow(cashflowData);
    setIsLoading(false);
  };

  const handleSync = async (accountId: string) => {
    setIsSyncing(true);
    await BankSyncService.triggerManualSync(accountId);
    await loadData();
    setIsSyncing(false);
  };

  const formatLastSynced = (timestamp: string | null) => {
    if (!timestamp) return 'Never';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return `${Math.floor(diffMins / 1440)}d ago`;
  };

  const getTrendIndicator = () => {
    if (!cashflow) return { icon: '➖', color: 'text-slate-400', label: 'Stable' };

    const netFlow = cashflow.avg_daily_credits - cashflow.avg_daily_debits;

    if (netFlow > 100) {
      return { icon: '📈', color: 'text-emerald-400', label: 'Growing' };
    } else if (netFlow < -100) {
      return { icon: '📉', color: 'text-red-400', label: 'Declining' };
    }
    return { icon: '➖', color: 'text-slate-400', label: 'Stable' };
  };

  const totalBalance = summary.reduce((sum, acc) => sum + (acc.current_balance || 0), 0);
  const trend = getTrendIndicator();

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

  return (
    <div className="bg-gradient-to-br from-slate-900/50 to-slate-800/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 overflow-hidden">
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🏦</span>
              <h3 className={designTokens.typography.cardTitle}>Bank Balance</h3>
            </div>
            <p className={designTokens.typography.body}>
              {summary.length} account{summary.length !== 1 ? 's' : ''} tracked
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-2xl ${trend.color}`} title={trend.label}>
              {trend.icon}
            </span>
          </div>
        </div>

        <div className="mb-6">
          <div className="text-4xl font-bold text-slate-100 mb-1">
            {formatCurrency(totalBalance, 'GBP')}
          </div>
          {cashflow && (
            <div className={`${designTokens.typography.body} space-y-1`}>
              <div>Available for purchase: {formatCurrency(cashflow.available_for_purchase, 'GBP')}</div>
              <div>7-day projection: {formatCurrency(cashflow.projected_7day_balance, 'GBP')}</div>
            </div>
          )}
        </div>

        {showDetails && summary.length > 0 && (
          <div className="space-y-3 border-t border-slate-800 pt-4">
            {summary.map((account) => (
              <div
                key={account.account_id}
                className="flex items-center justify-between p-3 bg-slate-800/30 rounded-xl hover:bg-slate-800/50 transition-all"
              >
                <div className="flex-1">
                  <div className="font-medium text-slate-100 mb-1">
                    {account.bank_name}
                  </div>
                  <div className={designTokens.typography.body}>
                    {account.account_name}
                  </div>
                  <div className={`${designTokens.typography.body} mt-1`}>
                    Last synced: {formatLastSynced(account.last_synced_at)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold text-slate-100 mb-1">
                    {formatCurrency(account.current_balance || 0, 'GBP')}
                  </div>
                  <div className={`${designTokens.typography.body} mb-2`}>
                    {account.transaction_count} txns
                  </div>
                  <button
                    onClick={() => handleSync(account.account_id)}
                    disabled={isSyncing}
                    className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-all text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSyncing ? '⏳ Syncing...' : '🔄 Sync'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {summary.length === 0 && (
          <div className="text-center py-8 border-t border-slate-800">
            <p className={designTokens.typography.body}>
              No bank accounts configured
            </p>
            <button
              className="mt-4 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-sm font-medium transition-all"
            >
              Add Bank Account
            </button>
          </div>
        )}
      </div>

      {cashflow && (
        <div className="bg-slate-900/50 px-6 py-4 border-t border-slate-800">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-emerald-400 text-sm font-medium mb-1">30d Credits</div>
              <div className="text-slate-100 font-semibold">
                {formatCurrency(cashflow.total_credits, 'GBP')}
              </div>
            </div>
            <div>
              <div className="text-red-400 text-sm font-medium mb-1">30d Debits</div>
              <div className="text-slate-100 font-semibold">
                {formatCurrency(cashflow.total_debits, 'GBP')}
              </div>
            </div>
            <div>
              <div className="text-blue-400 text-sm font-medium mb-1">Net Flow</div>
              <div className="text-slate-100 font-semibold">
                {formatCurrency(cashflow.total_credits - cashflow.total_debits, 'GBP')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
