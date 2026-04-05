'use client';

import { useEffect, useState } from 'react';
import { ProfitBreakdown, CostEfficiencyAlert } from '@/lib/types';
import { ProfitCalculationService } from '@/lib/services/profitCalculationService';

interface ProfitBreakdownCardProps {
  orderId: string;
}

export default function ProfitBreakdownCard({ orderId }: ProfitBreakdownCardProps) {
  const [breakdown, setBreakdown] = useState<ProfitBreakdown | null>(null);
  const [alerts, setAlerts] = useState<CostEfficiencyAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadBreakdown();
  }, [orderId]);

  const loadBreakdown = async () => {
    setIsLoading(true);
    try {
      const [breakdownData, alertsData] = await Promise.all([
        ProfitCalculationService.calculateProfitBreakdown(orderId),
        ProfitCalculationService.generateCostEfficiencyAlerts(orderId),
      ]);
      setBreakdown(breakdownData);
      setAlerts(alertsData);
    } catch (error) {
      console.error('Error loading profit breakdown:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="h-8 bg-gray-200 rounded"></div>
          <div className="h-8 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!breakdown) {
    return null;
  }

  const isProfit = breakdown.gross_profit >= 0;
  const profitColor = isProfit ? 'text-green-600' : 'text-red-600';
  const profitBg = isProfit ? 'bg-green-50' : 'bg-red-50';
  const profitBorder = isProfit ? 'border-green-200' : 'border-red-200';

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
          <h3 className="text-lg font-bold text-white">Profit Breakdown</h3>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600 mb-1">Revenue</p>
              <p className="text-2xl font-bold text-gray-900">
                £{breakdown.revenue.toFixed(2)}
              </p>
            </div>
            <div className={`${profitBg} rounded-lg p-4 border ${profitBorder}`}>
              <p className="text-sm text-gray-700 mb-1">Net Profit</p>
              <p className={`text-2xl font-bold ${profitColor}`}>
                £{breakdown.gross_profit.toFixed(2)}
              </p>
              <p className={`text-sm font-medium ${profitColor} mt-1`}>
                {breakdown.profit_margin.toFixed(1)}% margin
              </p>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-sm text-gray-700">Product Cost</span>
              </div>
              <span className="text-sm font-medium text-gray-900">
                £{breakdown.product_cost.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                <span className="text-sm text-gray-700">Packing Cost</span>
              </div>
              <span className="text-sm font-medium text-gray-900">
                £{breakdown.packing_cost.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                <span className="text-sm text-gray-700">Shipping Cost</span>
              </div>
              <span className="text-sm font-medium text-gray-900">
                £{breakdown.shipping_cost.toFixed(2)}
              </span>
            </div>

            {breakdown.platform_fee > 0 && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
                  <span className="text-sm text-gray-700">Platform Fee</span>
                </div>
                <span className="text-sm font-medium text-gray-900">
                  £{breakdown.platform_fee.toFixed(2)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-gray-200">
              <span className="text-sm font-semibold text-gray-900">Total Costs</span>
              <span className="text-sm font-bold text-gray-900">
                £{breakdown.total_costs.toFixed(2)}
              </span>
            </div>
          </div>

          {breakdown.cost_per_kg && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Cost per KG</span>
                <span className="text-lg font-bold text-gray-900">
                  £{breakdown.cost_per_kg.toFixed(2)}/kg
                </span>
              </div>
            </div>
          )}

          <div className="relative pt-4">
            <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-500 to-green-600 transition-all"
                style={{ width: `${Math.max(0, Math.min(100, breakdown.profit_margin))}%` }}
              />
            </div>
            <p className="text-xs text-gray-600 mt-2 text-center">
              Profit Margin: {breakdown.profit_margin.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">⚠️</span>
            <div className="flex-1">
              <h4 className="font-semibold text-yellow-900 mb-2">Cost Efficiency Alerts</h4>
              <div className="space-y-2">
                {alerts.map((alert, index) => (
                  <div
                    key={index}
                    className="bg-white rounded-lg p-3 border border-yellow-200"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">{alert.message}</p>
                        <p className="text-xs text-gray-600 mt-1">{alert.suggestion}</p>
                      </div>
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded ${
                          alert.severity === 'high'
                            ? 'bg-red-100 text-red-700'
                            : alert.severity === 'medium'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {alert.severity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
