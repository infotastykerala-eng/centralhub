'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { TransactionClassificationService } from '@/lib/services/banking/transactionClassificationService';
import { designTokens } from '@/lib/design-system';
import { formatCurrency } from '@/lib/utils/currency';

interface IntelligentTransactionTableProps {
  storeId: string;
  bankAccountId?: string;
}

type FilterType = 'all' | 'valid' | 'transfers' | 'uncategorized' | 'invalid';

export default function IntelligentTransactionTable({ storeId, bankAccountId }: IntelligentTransactionTableProps) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    if (storeId) {
      loadTransactions();
      loadStats();
    }
  }, [storeId, bankAccountId]);

  useEffect(() => {
    applyFilter();
  }, [transactions, filter]);

  const loadTransactions = async () => {
    setIsLoading(true);
    let query = supabase
      .from('bank_transactions')
      .select('*')
      .order('transaction_date', { ascending: false })
      .limit(100);

    if (bankAccountId) {
      query = query.eq('bank_account_id', bankAccountId);
    } else {
      query = query.eq('store_id', storeId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error loading transactions:', error);
      setIsLoading(false);
      return;
    }

    setTransactions(data || []);
    setIsLoading(false);
  };

  const loadStats = async () => {
    const statsData = await TransactionClassificationService.getTransactionStats(storeId);
    setStats(statsData);
  };

  const applyFilter = () => {
    if (filter === 'all') {
      setFilteredTransactions(transactions);
    } else if (filter === 'valid') {
      setFilteredTransactions(transactions.filter(t => t.is_valid && !t.is_transfer));
    } else if (filter === 'transfers') {
      setFilteredTransactions(transactions.filter(t => t.is_transfer));
    } else if (filter === 'uncategorized') {
      setFilteredTransactions(transactions.filter(t => t.category_normalized === 'uncategorized'));
    } else if (filter === 'invalid') {
      setFilteredTransactions(transactions.filter(t => !t.is_valid));
    }
  };

  const getStatusBadge = (tx: any) => {
    if (!tx.is_valid) {
      return <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded-lg text-xs font-medium">⚠️ Invalid</span>;
    }
    if (tx.is_transfer) {
      return <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-xs font-medium">🔁 Transfer</span>;
    }
    return <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded-lg text-xs font-medium">✅ Valid</span>;
  };

  const getConfidenceBadge = (confidence: string) => {
    const colors = {
      high: 'bg-emerald-500/20 text-emerald-400',
      medium: 'bg-yellow-500/20 text-yellow-400',
      low: 'bg-red-500/20 text-red-400',
    };
    return (
      <span className={`px-2 py-1 rounded-lg text-xs font-medium ${colors[confidence as keyof typeof colors] || colors.low}`}>
        {confidence}
      </span>
    );
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (isLoading) {
    return (
      <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-slate-700 rounded w-1/2"></div>
          <div className="h-8 bg-slate-700 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-slate-900/50 to-slate-800/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className={designTokens.typography.cardTitle}>Transaction Intelligence</h3>
          {stats && (
            <p className={designTokens.typography.body}>
              {stats.valid} valid • {stats.transfers} transfers • {stats.by_category.uncategorized || 0} uncategorized
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              filter === 'all'
                ? 'bg-blue-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            All ({transactions.length})
          </button>
          <button
            onClick={() => setFilter('valid')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              filter === 'valid'
                ? 'bg-emerald-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Valid ({stats?.affecting_balance || 0})
          </button>
          <button
            onClick={() => setFilter('transfers')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              filter === 'transfers'
                ? 'bg-blue-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Transfers ({stats?.transfers || 0})
          </button>
          <button
            onClick={() => setFilter('uncategorized')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              filter === 'uncategorized'
                ? 'bg-yellow-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Uncategorized ({stats?.by_category.uncategorized || 0})
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800">
              <th className="text-left py-3 px-4 text-slate-400 font-medium text-sm">Date</th>
              <th className="text-left py-3 px-4 text-slate-400 font-medium text-sm">Description</th>
              <th className="text-left py-3 px-4 text-slate-400 font-medium text-sm">Category</th>
              <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Amount</th>
              <th className="text-center py-3 px-4 text-slate-400 font-medium text-sm">Status</th>
              <th className="text-center py-3 px-4 text-slate-400 font-medium text-sm">Confidence</th>
              <th className="text-center py-3 px-4 text-slate-400 font-medium text-sm">Flags</th>
            </tr>
          </thead>
          <tbody>
            {filteredTransactions.map((tx) => (
              <tr key={tx.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-all">
                <td className="py-3 px-4 text-slate-300 text-sm">
                  {formatDate(tx.transaction_date)}
                </td>
                <td className="py-3 px-4 text-slate-200">
                  <div className="font-medium">{tx.description}</div>
                  {tx.reference && (
                    <div className="text-xs text-slate-500 mt-1">Ref: {tx.reference}</div>
                  )}
                </td>
                <td className="py-3 px-4">
                  <span className="px-2 py-1 bg-slate-700/50 text-slate-300 rounded text-xs capitalize">
                    {tx.category_normalized?.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  <span className={`font-semibold ${
                    (tx.normalized_amount || 0) > 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}>
                    {(tx.normalized_amount || 0) > 0 ? '+' : ''}
                    {formatCurrency(tx.normalized_amount || 0, tx.currency)}
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  {getStatusBadge(tx)}
                </td>
                <td className="py-3 px-4 text-center">
                  {tx.classification_confidence && getConfidenceBadge(tx.classification_confidence)}
                </td>
                <td className="py-3 px-4 text-center">
                  <div className="flex gap-1 justify-center">
                    {tx.affects_balance && (
                      <span title="Affects Balance" className="text-xs">💰</span>
                    )}
                    {tx.affects_profit && (
                      <span title="Affects Profit" className="text-xs">📊</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredTransactions.length === 0 && (
          <div className="text-center py-8 text-slate-400">
            No transactions match the selected filter
          </div>
        )}
      </div>
    </div>
  );
}
