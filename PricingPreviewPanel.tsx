'use client';

import { useState, useEffect } from 'react';
import { EnhancedPricingEngine, PriceCalculationResult, PricingRuleEnhanced } from '@/lib/services/enhancedPricingEngine';

interface PricingPreviewPanelProps {
  productId: string;
  basePrice: number;
  categoryId?: string | null;
  storeId?: string | null;
  overridePrice?: number | null;
  quantity?: number;
  onClose?: () => void;
}

export default function PricingPreviewPanel({
  productId,
  basePrice,
  categoryId,
  storeId,
  overridePrice,
  quantity = 1,
  onClose,
}: PricingPreviewPanelProps) {
  const [calculation, setCalculation] = useState<PriceCalculationResult | null>(null);
  const [applicableRules, setApplicableRules] = useState<PricingRuleEnhanced[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuantity, setSelectedQuantity] = useState(quantity);

  useEffect(() => {
    loadPricing();
  }, [productId, basePrice, categoryId, storeId, overridePrice, selectedQuantity]);

  const loadPricing = async () => {
    setLoading(true);

    const [calcResult, rules] = await Promise.all([
      EnhancedPricingEngine.calculatePrice(basePrice, productId, {
        categoryId,
        storeId,
        quantity: selectedQuantity,
        overridePrice,
        useCache: false,
      }),
      EnhancedPricingEngine.getApplicableRules(productId, {
        categoryId,
        storeId,
        quantity: selectedQuantity,
      }),
    ]);

    setCalculation(calcResult);
    setApplicableRules(rules);
    setLoading(false);
  };

  const formatPrice = (price: number) => {
    return `£${price.toFixed(2)}`;
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'markup':
        return 'text-orange-600 bg-orange-50';
      case 'discount':
        return 'text-green-600 bg-green-50';
      case 'override':
        return 'text-blue-600 bg-blue-50';
      default:
        return 'text-slate-600 bg-slate-50';
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'markup':
        return '↗️';
      case 'discount':
        return '↘️';
      case 'override':
        return '🔄';
      default:
        return '•';
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-slate-700 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-slate-700 rounded"></div>
            <div className="h-4 bg-slate-700 rounded w-5/6"></div>
            <div className="h-4 bg-slate-700 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!calculation) {
    return (
      <div className="bg-red-900/20 backdrop-blur-xl rounded-2xl border border-red-800/50 p-6">
        <div className="text-red-400">Failed to load pricing information</div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 overflow-hidden">
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-semibold text-slate-100">Dynamic Pricing Breakdown</h3>
            <p className="text-sm text-slate-400 mt-1">Real-time price calculation with all applied rules</p>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-200 transition-colors"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Quantity</label>
            <input
              type="number"
              min="1"
              value={selectedQuantity}
              onChange={(e) => setSelectedQuantity(parseInt(e.target.value) || 1)}
              className="w-24 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
            />
          </div>
          <div className="flex-1 bg-slate-800/50 rounded-lg p-3">
            <div className="text-xs text-slate-400">Final Price</div>
            <div className="text-2xl font-bold text-green-400">{formatPrice(calculation.final_price)}</div>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div>
          <div className="text-sm font-medium text-slate-300 mb-3">Price Calculation Steps</div>

          <div className="space-y-2">
            <div className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-sm">
                  1
                </div>
                <span className="text-slate-300">Base Price (Cost)</span>
              </div>
              <div className="font-mono text-slate-100">{formatPrice(calculation.base_price)}</div>
            </div>

            {overridePrice !== null && overridePrice !== undefined && (
              <div className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400 text-sm">
                    2
                  </div>
                  <span className="text-slate-300">Override Price Applied</span>
                </div>
                <div className="font-mono text-slate-100">{formatPrice(overridePrice)}</div>
              </div>
            )}

            {calculation.applied_rules.length === 0 ? (
              <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <div className="text-sm text-yellow-300">
                  No pricing rules apply to this product
                </div>
              </div>
            ) : (
              calculation.applied_rules.map((rule, index) => (
                <div
                  key={rule.rule_id}
                  className={`p-3 rounded-lg border ${
                    rule.price_change > 0
                      ? 'bg-orange-500/10 border-orange-500/30'
                      : rule.price_change < 0
                      ? 'bg-green-500/10 border-green-500/30'
                      : 'bg-blue-500/10 border-blue-500/30'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-start gap-2 flex-1">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                          rule.price_change > 0
                            ? 'bg-orange-500/20 text-orange-400'
                            : rule.price_change < 0
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-blue-500/20 text-blue-400'
                        }`}
                      >
                        {(overridePrice !== null && overridePrice !== undefined ? 3 : 2) + index}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-slate-200 mb-1">{rule.rule_name}</div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${getActionColor(
                              rule.action
                            )}`}
                          >
                            {getActionIcon(rule.action)}
                            {rule.action}
                          </span>
                          <span className="text-xs text-slate-400">
                            {rule.type === 'percentage' ? `${rule.value}%` : formatPrice(rule.value)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400 mb-1">
                        {formatPrice(rule.price_before)} →
                      </div>
                      <div className="font-mono font-bold text-slate-100">
                        {formatPrice(rule.price_after)}
                      </div>
                      <div
                        className={`text-xs font-medium ${
                          rule.price_change > 0
                            ? 'text-orange-400'
                            : rule.price_change < 0
                            ? 'text-green-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {rule.price_change > 0 ? '+' : ''}
                        {formatPrice(rule.price_change)}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="border-t border-slate-800 pt-4">
          <div className="grid grid-cols-2 gap-4">
            {calculation.total_markup > 0 && (
              <div className="bg-orange-500/10 rounded-lg p-4 border border-orange-500/30">
                <div className="text-xs text-orange-300 mb-1">Total Markup</div>
                <div className="text-lg font-bold text-orange-400">
                  +{formatPrice(calculation.total_markup)}
                </div>
              </div>
            )}

            {calculation.total_discount > 0 && (
              <div className="bg-green-500/10 rounded-lg p-4 border border-green-500/30">
                <div className="text-xs text-green-300 mb-1">Total Discount</div>
                <div className="text-lg font-bold text-green-400">
                  -{formatPrice(calculation.total_discount)}
                </div>
              </div>
            )}

            {calculation.savings && calculation.savings > 0 && (
              <div className="bg-green-500/10 rounded-lg p-4 border border-green-500/30">
                <div className="text-xs text-green-300 mb-1">Customer Savings</div>
                <div className="text-lg font-bold text-green-400">
                  {formatPrice(calculation.savings)}
                </div>
              </div>
            )}

            {calculation.markup_percentage !== undefined && (
              <div className={`rounded-lg p-4 border ${
                calculation.markup_percentage >= 0
                  ? 'bg-blue-500/10 border-blue-500/30'
                  : 'bg-red-500/10 border-red-500/30'
              }`}>
                <div className={`text-xs mb-1 ${
                  calculation.markup_percentage >= 0 ? 'text-blue-300' : 'text-red-300'
                }`}>
                  Margin vs Base
                </div>
                <div className={`text-lg font-bold ${
                  calculation.markup_percentage >= 0 ? 'text-blue-400' : 'text-red-400'
                }`}>
                  {calculation.markup_percentage > 0 ? '+' : ''}
                  {calculation.markup_percentage.toFixed(1)}%
                </div>
              </div>
            )}
          </div>
        </div>

        {applicableRules.length > 0 && (
          <div className="border-t border-slate-800 pt-4">
            <div className="text-sm font-medium text-slate-300 mb-3">
              All Applicable Rules ({applicableRules.length})
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {applicableRules.map((rule) => (
                <div
                  key={rule.id}
                  className="p-3 bg-slate-800/30 rounded-lg border border-slate-700 text-sm"
                >
                  <div className="flex items-start justify-between mb-1">
                    <div className="font-medium text-slate-200">{rule.name}</div>
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      rule.is_active ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-400'
                    }`}>
                      {rule.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {EnhancedPricingEngine.getRuleSummary(rule)}
                  </div>
                  {rule.description && (
                    <div className="text-xs text-slate-500 mt-1 italic">{rule.description}</div>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs text-slate-500">Priority: {rule.priority}</span>
                    {rule.min_quantity && rule.min_quantity > 1 && (
                      <span className="text-xs text-slate-500">
                        Min Qty: {rule.min_quantity}
                      </span>
                    )}
                    {rule.max_quantity && (
                      <span className="text-xs text-slate-500">
                        Max Qty: {rule.max_quantity}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-slate-800/50 border-t border-slate-700">
        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-400">
            Calculated for {selectedQuantity} unit{selectedQuantity !== 1 ? 's' : ''}
          </div>
          <button
            onClick={loadPricing}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-all"
          >
            Refresh Calculation
          </button>
        </div>
      </div>
    </div>
  );
}
