'use client';

import { useState, useEffect } from 'react';
import { ReconciliationEngine } from '@/lib/services/banking/reconciliationEngine';
import { designTokens } from '@/lib/design-system';
import { formatCurrency } from '@/lib/utils/currency';

interface ReconciliationPanelProps {
  storeId: string;
}

type FilterType = 'all' | 'matched' | 'mismatch' | 'missing';

export default function ReconciliationPanel({ storeId }: ReconciliationPanelProps) {
  const [records, setRecords] = useState<any[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [alerts, setAlerts] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (storeId) {
      loadData();
    }
  }, [storeId]);

  useEffect(() => {
    applyFilter();
  }, [records, filter]);

  const loadData = async () => {
    setIsLoading(true);

    const [recordsData, summaryData, alertsData] = await Promise.all([
      ReconciliationEngine.getReconciliationRecords(storeId),
      ReconciliationEngine.getReconciliationSummary(storeId, 30),
      ReconciliationEngine.getAlerts(storeId),
    ]);

    setRecords(recordsData);
    setSummary(summaryData);
    setAlerts(alertsData);
    setIsLoading(false);
  };

  const applyFilter = () => {
    if (filter === 'all') {
      setFilteredRecords(records);
    } else {
      setFilteredRecords(records.filter(r => r.status === filter));
    }
  };

  const handleRunReconciliation = async () => {
    setIsRunning(true);
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    await ReconciliationEngine.reconcileAllGateways(
      storeId,
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );

    await loadData();
    setIsRunning(false);
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      matched: 'bg-emerald-500/20 text-emerald-400',
      mismatch: 'bg-yellow-500/20 text-yellow-400',
      missing: 'bg-red-500/20 text-red-400',
      pending: 'bg-blue-500/20 text-blue-400',
    };
    const icons = {
      matched: '✅',
      mismatch: '⚠️',
      missing: '❌',
      pending: '⏳',
    };
    return (
      <span className={`px-3 py-1 rounded-lg text-sm font-medium ${badges[status as keyof typeof badges] || badges.pending}`}>
        {icons[status as keyof typeof icons]} {status.charAt(0).toUpperCase() + status.slice(1)}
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
    <div className="space-y-6">
      {alerts.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🚨</span>
            <div className="flex-1">
              <h4 className="font-semibold text-red-400 mb-2">Reconciliation Alerts</h4>
              <div className="space-y-1">
                {alerts.map((alert, idx) => (
                  <p key={idx} className="text-red-300 text-sm">• {alert}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-gradient-to-br from-slate-900/50 to-slate-800/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h3 className={designTokens.typography.cardTitle}>Payout Reconciliation</h3>
            <p className={designTokens.typography.body}>
              Match expected payouts with actual bank deposits
            </p>
          </div>
          <button
            onClick={handleRunReconciliation}
            disabled={isRunning}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isRunning ? '⏳ Running...' : '⚡ Run Reconciliation'}
          </button>
        </div>

        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
            <div className="bg-slate-800/30 rounded-xl p-4">
              <div className="text-slate-400 text-sm mb-1">Expected</div>
              <div className="text-xl font-bold text-slate-100">
                {formatCurrency(summary.total_expected, 'GBP')}
              </div>
            </div>
            <div className="bg-slate-800/30 rounded-xl p-4">
              <div className="text-slate-400 text-sm mb-1">Actual</div>
              <div className="text-xl font-bold text-slate-100">
                {formatCurrency(summary.total_actual, 'GBP')}
              </div>
            </div>
            <div className={`rounded-xl p-4 ${
              summary.total_difference >= 0 ? 'bg-emerald-500/10' : 'bg-red-500/10'
            }`}>
              <div className={`text-sm mb-1 ${
                summary.total_difference >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}>Difference</div>
              <div className={`text-xl font-bold ${
                summary.total_difference >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}>
                {formatCurrency(summary.total_difference, 'GBP')}
              </div>
            </div>
            <div className="bg-emerald-500/10 rounded-xl p-4">
              <div className="text-emerald-400 text-sm mb-1">Matched</div>
              <div className="text-xl font-bold text-emerald-400">{summary.matched_count}</div>
            </div>
            <div className="bg-yellow-500/10 rounded-xl p-4">
              <div className="text-yellow-400 text-sm mb-1">Mismatch</div>
              <div className="text-xl font-bold text-yellow-400">{summary.mismatch_count}</div>
            </div>
            <div className="bg-blue-500/10 rounded-xl p-4">
              <div className="text-blue-400 text-sm mb-1">Accuracy</div>
              <div className="text-xl font-bold text-blue-400">
                {summary.accuracy_rate.toFixed(0)}%
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 mb-4">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              filter === 'all'
                ? 'bg-blue-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            All ({records.length})
          </button>
          <button
            onClick={() => setFilter('matched')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              filter === 'matched'
                ? 'bg-emerald-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Matched ({summary?.matched_count || 0})
          </button>
          <button
            onClick={() => setFilter('mismatch')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              filter === 'mismatch'
                ? 'bg-yellow-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Mismatch ({summary?.mismatch_count || 0})
          </button>
          <button
            onClick={() => setFilter('missing')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              filter === 'missing'
                ? 'bg-red-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Missing ({summary?.missing_count || 0})
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left py-3 px-4 text-slate-400 font-medium text-sm">Date</th>
                <th className="text-left py-3 px-4 text-slate-400 font-medium text-sm">Gateway</th>
                <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Expected</th>
                <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Actual</th>
                <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Difference</th>
                <th className="text-center py-3 px-4 text-slate-400 font-medium text-sm">Status</th>
                <th className="text-left py-3 px-4 text-slate-400 font-medium text-sm">Notes</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-all">
                  <td className="py-3 px-4 text-slate-300 text-sm">
                    {formatDate(record.reconciliation_date)}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 bg-slate-700/50 text-slate-300 rounded text-xs uppercase font-medium">
                      {record.gateway}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-200">
                    {formatCurrency(record.expected_amount, record.currency)}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-200">
                    {formatCurrency(record.actual_amount, record.currency)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className={`font-semibold ${
                      record.difference > 0 ? 'text-emerald-400' :
                      record.difference < 0 ? 'text-red-400' : 'text-slate-400'
                    }`}>
                      {record.difference > 0 ? '+' : ''}
                      {formatCurrency(record.difference, record.currency)}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {getStatusBadge(record.status)}
                  </td>
                  <td className="py-3 px-4 text-slate-400 text-sm">
                    {record.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredRecords.length === 0 && (
            <div className="text-center py-8 text-slate-400">
              No records match the selected filter
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
