'use client';

import { useState, useEffect } from 'react';
import { AIPriceOptimizationService, PriceOptimizationSuggestion } from '@/lib/services/ai/aiPriceOptimizationService';

interface PriceOptimizationPanelProps {
  storeId?: string;
  onClose?: () => void;
}

export default function PriceOptimizationPanel({ storeId, onClose }: PriceOptimizationPanelProps) {
  const [suggestions, setSuggestions] = useState<PriceOptimizationSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [summary, setSummary] = useState({
    total_products: 0,
    high_demand: 0,
    low_demand: 0,
    near_expiry: 0,
    optimization_opportunities: 0,
  });

  useEffect(() => {
    loadSuggestions();
    loadSummary();
  }, [storeId]);

  const loadSuggestions = async () => {
    setLoading(true);
    const result = await AIPriceOptimizationService.getOptimizationSuggestions(storeId);
    setLoading(false);

    if (result.success && result.suggestions) {
      setSuggestions(result.suggestions);
    }
  };

  const loadSummary = async () => {
    const data = await AIPriceOptimizationService.getMetricsSummary(storeId);
    setSummary(data);
  };

  const handleApplySuggestion = async (suggestion: PriceOptimizationSuggestion) => {
    const confirm = window.confirm(
      `Apply price optimization for this product?\n\nCurrent: £${suggestion.current_price}\nSuggested: £${suggestion.suggested_price}\nReason: ${suggestion.reason}`
    );

    if (!confirm) return;

    const success = await AIPriceOptimizationService.applyOptimization(
      suggestion.product_id,
      suggestion.suggested_price,
      suggestion.reason
    );

    if (success) {
      alert('Price updated successfully!');
      loadSuggestions();
    } else {
      alert('Failed to update price');
    }
  };

  const handleApplyAll = async () => {
    const confirm = window.confirm(
      `Apply all ${suggestions.length} price optimization suggestions?\n\nThis will update prices for all products based on AI recommendations.`
    );

    if (!confirm) return;

    setApplying(true);
    const { applied, failed } = await AIPriceOptimizationService.bulkApplyOptimizations(
      suggestions,
      (current, total) => {
        console.log(`Progress: ${current}/${total}`);
      }
    );
    setApplying(false);

    alert(`Applied ${applied} optimizations. ${failed} failed.`);
    loadSuggestions();
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'critical':
        return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'high':
        return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
      case 'medium':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'low':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      default:
        return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
    }
  };

  const getUrgencyIcon = (urgency: string) => {
    switch (urgency) {
      case 'critical':
        return '🔴';
      case 'high':
        return '🟠';
      case 'medium':
        return '🟡';
      case 'low':
        return '🔵';
      default:
        return '⚪';
    }
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 overflow-hidden">
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">AI Price Optimization</h2>
            <p className="text-sm text-slate-400 mt-1">
              Intelligent pricing suggestions based on demand and stock levels
            </p>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white text-2xl"
            >
              ✕
            </button>
          )}
        </div>

        <div className="grid grid-cols-5 gap-4 mt-6">
          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
            <div className="text-xs text-slate-400 mb-1">Total Products</div>
            <div className="text-2xl font-bold text-white">{summary.total_products}</div>
          </div>
          <div className="bg-green-500/10 rounded-lg p-4 border border-green-500/30">
            <div className="text-xs text-green-300 mb-1">High Demand</div>
            <div className="text-2xl font-bold text-green-400">{summary.high_demand}</div>
          </div>
          <div className="bg-orange-500/10 rounded-lg p-4 border border-orange-500/30">
            <div className="text-xs text-orange-300 mb-1">Low Demand</div>
            <div className="text-2xl font-bold text-orange-400">{summary.low_demand}</div>
          </div>
          <div className="bg-red-500/10 rounded-lg p-4 border border-red-500/30">
            <div className="text-xs text-red-300 mb-1">Near Expiry</div>
            <div className="text-2xl font-bold text-red-400">{summary.near_expiry}</div>
          </div>
          <div className="bg-purple-500/10 rounded-lg p-4 border border-purple-500/30">
            <div className="text-xs text-purple-300 mb-1">Opportunities</div>
            <div className="text-2xl font-bold text-purple-400">
              {summary.optimization_opportunities}
            </div>
          </div>
        </div>
      </div>

      <div className="p-6">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
            <div className="text-slate-400 mt-4">Loading suggestions...</div>
          </div>
        ) : suggestions.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">✨</div>
            <div className="text-slate-300 text-lg font-medium">All prices are optimized!</div>
            <div className="text-slate-400 text-sm mt-2">No optimization opportunities found</div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <div className="text-lg font-semibold text-white">
                {suggestions.length} Optimization Suggestions
              </div>
              <button
                onClick={handleApplyAll}
                disabled={applying}
                className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg font-medium hover:from-blue-600 hover:to-purple-600 disabled:opacity-50"
              >
                {applying ? 'Applying...' : 'Apply All'}
              </button>
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {suggestions.map((suggestion, index) => (
                <div
                  key={suggestion.product_id}
                  className={`p-4 rounded-lg border ${getUrgencyColor(suggestion.urgency)}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-lg">{getUrgencyIcon(suggestion.urgency)}</span>
                        <span className="text-xs uppercase font-bold tracking-wide">
                          {suggestion.urgency} Priority
                        </span>
                      </div>

                      <div className="mb-3">
                        <div className="text-sm text-slate-300">{suggestion.reason}</div>
                      </div>

                      <div className="grid grid-cols-4 gap-4 text-xs">
                        <div>
                          <div className="text-slate-500 mb-1">Current Price</div>
                          <div className="font-mono font-bold text-white">
                            £{suggestion.current_price.toFixed(2)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500 mb-1">Suggested Price</div>
                          <div className="font-mono font-bold text-green-400">
                            £{suggestion.suggested_price.toFixed(2)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500 mb-1">Change</div>
                          <div
                            className={`font-mono font-bold ${
                              suggestion.price_change_percent > 0
                                ? 'text-orange-400'
                                : 'text-green-400'
                            }`}
                          >
                            {suggestion.price_change_percent > 0 ? '+' : ''}
                            {suggestion.price_change_percent.toFixed(1)}%
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500 mb-1">Demand Score</div>
                          <div className="font-mono font-bold text-blue-400">
                            {suggestion.demand_score.toFixed(2)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
                        <span>Sales (7d): {suggestion.sales_7_days}</span>
                        <span>Stock: {suggestion.stock_level}</span>
                        {suggestion.days_to_expiry && (
                          <span className="text-red-400">
                            Expires in {suggestion.days_to_expiry} days
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleApplySuggestion(suggestion)}
                      className="ml-4 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-all"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
