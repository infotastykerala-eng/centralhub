'use client';

import { useState, useEffect } from 'react';
import { CashflowService } from '@/lib/services/banking/cashflowService';
import { designTokens } from '@/lib/design-system';
import { formatCurrency } from '@/lib/utils/currency';

interface PurchaseAffordabilityCheckProps {
  storeId: string;
  purchaseAmount: number;
  onAffordabilityChange?: (affordable: boolean, riskLevel: string) => void;
}

export default function PurchaseAffordabilityCheck({
  storeId,
  purchaseAmount,
  onAffordabilityChange
}: PurchaseAffordabilityCheckProps) {
  const [result, setResult] = useState<any>(null);
  const [capacity, setCapacity] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (storeId && purchaseAmount > 0) {
      checkAffordability();
    }
  }, [storeId, purchaseAmount]);

  const checkAffordability = async () => {
    setIsLoading(true);
    const [affordability, paymentCapacity] = await Promise.all([
      CashflowService.checkPurchaseAffordability(storeId, purchaseAmount),
      CashflowService.getPaymentCapacity(storeId)
    ]);
    setResult(affordability);
    setCapacity(paymentCapacity);
    setIsLoading(false);

    if (onAffordabilityChange) {
      onAffordabilityChange(affordability.affordable, affordability.risk_level);
    }
  };

  if (isLoading || !result || !capacity) {
    return (
      <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/50">
        <div className="animate-pulse space-y-2">
          <div className="h-4 bg-slate-700 rounded w-3/4"></div>
          <div className="h-3 bg-slate-700 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  const getRiskColor = () => {
    switch (result.risk_level) {
      case 'low':
        return 'emerald';
      case 'medium':
        return 'yellow';
      case 'high':
        return 'red';
      default:
        return 'slate';
    }
  };

  const getRiskIcon = () => {
    switch (result.risk_level) {
      case 'low':
        return '✅';
      case 'medium':
        return '⚠️';
      case 'high':
        return '🚨';
      default:
        return '❓';
    }
  };

  const color = getRiskColor();

  return (
    <div className={`bg-${color}-500/10 rounded-xl p-4 border border-${color}-500/30`}>
      <div className="flex items-start gap-3 mb-3">
        <span className="text-2xl">{getRiskIcon()}</span>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h4 className={`font-semibold text-${color}-400`}>
              Payment Affordability Check
            </h4>
            <span className={`px-2 py-1 bg-${color}-500/20 text-${color}-400 rounded-lg text-xs font-medium`}>
              {result.risk_level.toUpperCase()} RISK
            </span>
          </div>
          <p className={`${designTokens.typography.body} text-${color}-300 mb-3`}>
            {result.message}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="bg-slate-800/30 rounded-lg p-3">
          <div className={`${designTokens.typography.body} mb-1`}>
            Purchase Amount
          </div>
          <div className="text-lg font-semibold text-slate-100">
            {formatCurrency(purchaseAmount, 'GBP')}
          </div>
        </div>
        <div className="bg-slate-800/30 rounded-lg p-3">
          <div className={`${designTokens.typography.body} mb-1`}>
            Available Cash
          </div>
          <div className="text-lg font-semibold text-slate-100">
            {formatCurrency(capacity.available_cash, 'GBP')}
          </div>
        </div>
        <div className="bg-slate-800/30 rounded-lg p-3">
          <div className={`${designTokens.typography.body} mb-1`}>
            Remaining After Purchase
          </div>
          <div className={`text-lg font-semibold ${
            result.remaining_balance >= 0 ? 'text-emerald-400' : 'text-red-400'
          }`}>
            {formatCurrency(result.remaining_balance, 'GBP')}
          </div>
        </div>
        <div className="bg-slate-800/30 rounded-lg p-3">
          <div className={`${designTokens.typography.body} mb-1`}>
            Safe Purchase Limit
          </div>
          <div className="text-lg font-semibold text-slate-100">
            {formatCurrency(capacity.safe_purchase_amount, 'GBP')}
          </div>
        </div>
      </div>

      {result.risk_level === 'high' && !result.affordable && (
        <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <span className="text-xl">⛔</span>
            <div>
              <div className="font-medium text-red-400 mb-1">
                Insufficient Funds
              </div>
              <p className={`${designTokens.typography.body} text-red-300`}>
                This purchase cannot be completed with current cash balance.
                Consider reducing the order size or waiting for additional funds.
              </p>
            </div>
          </div>
        </div>
      )}

      {result.risk_level === 'medium' && (
        <div className="bg-yellow-500/20 border border-yellow-500/30 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <span className="text-xl">⚠️</span>
            <div>
              <div className="font-medium text-yellow-400 mb-1">
                Caution Advised
              </div>
              <p className={`${designTokens.typography.body} text-yellow-300`}>
                This purchase will reduce your cash buffer significantly.
                Ensure you have enough for operational expenses.
              </p>
            </div>
          </div>
        </div>
      )}

      {result.risk_level === 'low' && (
        <div className="bg-emerald-500/20 border border-emerald-500/30 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <span className="text-xl">✅</span>
            <div>
              <div className="font-medium text-emerald-400 mb-1">
                Safe to Proceed
              </div>
              <p className={`${designTokens.typography.body} text-emerald-300`}>
                This purchase is well within your financial capacity.
                You&apos;ll maintain a healthy cash reserve.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-slate-700">
        <div className={designTokens.typography.body}>
          💡 Bank balance updates automatically from Google Sheets sync
        </div>
      </div>
    </div>
  );
}
