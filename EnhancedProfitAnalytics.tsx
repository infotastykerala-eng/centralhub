'use client';

import { useState, useEffect } from 'react';
import { EnhancedProfitEngine } from '@/lib/services/profit/enhancedProfitEngine';
import { designTokens } from '@/lib/design-system';
import { formatCurrency } from '@/lib/utils/currency';

interface EnhancedProfitAnalyticsProps {
  storeId: string;
  days?: number;
}

export default function EnhancedProfitAnalytics({ storeId, days = 30 }: EnhancedProfitAnalyticsProps) {
  const [summary, setSummary] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'top' | 'loss' | 'low-margin'>('overview');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (storeId) {
      loadData();
    }
  }, [storeId, days]);

  const loadData = async () => {
    setIsLoading(true);
    const summaryData = await EnhancedProfitEngine.getProfitSummary(storeId, days);
    setSummary(summaryData);
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-slate-700 rounded w-1/2"></div>
          <div className="h-32 bg-slate-700 rounded"></div>
        </div>
      </div>
    );
  }

  if (!summary) return null;

  const profitMarginColor = summary.profit_margin > 30
    ? 'text-emerald-400'
    : summary.profit_margin > 15
    ? 'text-yellow-400'
    : 'text-red-400';

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-emerald-900/30 to-emerald-800/20 backdrop-blur-xl rounded-2xl border border-emerald-800/50 p-6">
        <div className="flex items-center gap-2 mb-6">
          <span className="text-2xl">💰</span>
          <h3 className={designTokens.typography.cardTitle}>Real Profit Analysis</h3>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <div className="bg-slate-900/40 rounded-xl p-4">
            <div className="text-slate-400 text-sm mb-1">Total Revenue</div>
            <div className="text-xl font-bold text-slate-100">
              {formatCurrency(summary.total_revenue, 'GBP')}
            </div>
          </div>
          <div className="bg-slate-900/40 rounded-xl p-4">
            <div className="text-red-400 text-sm mb-1">COGS</div>
            <div className="text-xl font-bold text-red-400">
              {formatCurrency(summary.total_cost, 'GBP')}
            </div>
          </div>
          <div className="bg-slate-900/40 rounded-xl p-4">
            <div className="text-red-400 text-sm mb-1">Gateway Fees</div>
            <div className="text-xl font-bold text-red-400">
              {formatCurrency(summary.total_fees, 'GBP')}
            </div>
          </div>
          <div className="bg-slate-900/40 rounded-xl p-4">
            <div className="text-emerald-400 text-sm mb-1">Net Profit</div>
            <div className="text-xl font-bold text-emerald-400">
              {formatCurrency(summary.net_profit, 'GBP')}
            </div>
          </div>
          <div className="bg-slate-900/40 rounded-xl p-4">
            <div className="text-slate-400 text-sm mb-1">Profit Margin</div>
            <div className={`text-xl font-bold ${profitMarginColor}`}>
              {summary.profit_margin.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-slate-900/50 to-slate-800/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
        <div className="flex items-center gap-2 mb-4">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'overview'
                ? 'bg-blue-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('top')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'top'
                ? 'bg-emerald-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Top Products ({summary.top_products.length})
          </button>
          <button
            onClick={() => setActiveTab('loss')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'loss'
                ? 'bg-red-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Loss-Making ({summary.loss_making_products.length})
          </button>
          <button
            onClick={() => setActiveTab('low-margin')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'low-margin'
                ? 'bg-yellow-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Low Margin ({summary.low_margin_products.length})
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-emerald-500/10 rounded-xl p-4 text-center">
                <div className="text-emerald-400 text-sm mb-1">Profitable Products</div>
                <div className="text-2xl font-bold text-emerald-400">
                  {summary.top_products.length}
                </div>
              </div>
              <div className="bg-red-500/10 rounded-xl p-4 text-center">
                <div className="text-red-400 text-sm mb-1">Loss-Making Products</div>
                <div className="text-2xl font-bold text-red-400">
                  {summary.loss_making_products.length}
                </div>
              </div>
              <div className="bg-yellow-500/10 rounded-xl p-4 text-center">
                <div className="text-yellow-400 text-sm mb-1">Low Margin Products</div>
                <div className="text-2xl font-bold text-yellow-400">
                  {summary.low_margin_products.length}
                </div>
              </div>
            </div>

            {summary.loss_making_products.length > 0 && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <span className="text-xl">⚠️</span>
                  <div>
                    <div className="font-semibold text-red-400 mb-1">Action Required</div>
                    <p className="text-red-300 text-sm">
                      {summary.loss_making_products.length} products are losing money. Review pricing and costs immediately.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'top' && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left py-3 px-4 text-slate-400 font-medium text-sm">Product</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Units</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Revenue</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Cost</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Fees</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Profit</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Margin</th>
                </tr>
              </thead>
              <tbody>
                {summary.top_products.map((product: any) => (
                  <tr key={product.product_id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-all">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-200">{product.product_name}</div>
                      <div className="text-xs text-slate-500">{product.sku}</div>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">{product.units_sold}</td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-200">
                      {formatCurrency(product.total_revenue, 'GBP')}
                    </td>
                    <td className="py-3 px-4 text-right text-red-400">
                      {formatCurrency(product.total_cost, 'GBP')}
                    </td>
                    <td className="py-3 px-4 text-right text-red-400">
                      {formatCurrency(product.total_fees, 'GBP')}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-emerald-400">
                      {formatCurrency(product.net_profit, 'GBP')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className={`font-semibold ${
                        product.profit_margin > 30 ? 'text-emerald-400' :
                        product.profit_margin > 15 ? 'text-yellow-400' : 'text-red-400'
                      }`}>
                        {product.profit_margin.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'loss' && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left py-3 px-4 text-slate-400 font-medium text-sm">Product</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Units</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Revenue</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Total Cost</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Loss</th>
                  <th className="text-center py-3 px-4 text-slate-400 font-medium text-sm">Action</th>
                </tr>
              </thead>
              <tbody>
                {summary.loss_making_products.map((product: any) => (
                  <tr key={product.product_id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-all">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-200">{product.product_name}</div>
                      <div className="text-xs text-slate-500">{product.sku}</div>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">{product.units_sold}</td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-200">
                      {formatCurrency(product.total_revenue, 'GBP')}
                    </td>
                    <td className="py-3 px-4 text-right text-red-400">
                      {formatCurrency(product.total_cost + product.total_fees, 'GBP')}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-red-400">
                      {formatCurrency(product.net_profit, 'GBP')}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-xs font-medium">
                        Review Pricing
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {summary.loss_making_products.length === 0 && (
              <div className="text-center py-8 text-slate-400">
                No loss-making products found
              </div>
            )}
          </div>
        )}

        {activeTab === 'low-margin' && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left py-3 px-4 text-slate-400 font-medium text-sm">Product</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Margin</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Profit/Unit</th>
                  <th className="text-right py-3 px-4 text-slate-400 font-medium text-sm">Units Sold</th>
                  <th className="text-center py-3 px-4 text-slate-400 font-medium text-sm">Flag</th>
                </tr>
              </thead>
              <tbody>
                {summary.low_margin_products.map((product: any) => (
                  <tr key={product.product_id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-all">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-200">{product.product_name}</div>
                      <div className="text-xs text-slate-500">{product.sku}</div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="font-semibold text-yellow-400">
                        {product.profit_margin.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">
                      {formatCurrency(product.avg_profit_per_unit, 'GBP')}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">{product.units_sold}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-lg text-xs font-medium">
                        Low Margin
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {summary.low_margin_products.length === 0 && (
              <div className="text-center py-8 text-slate-400">
                All products have healthy margins
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
