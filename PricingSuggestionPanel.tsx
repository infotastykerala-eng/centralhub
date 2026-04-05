'use client';

import { useState, useEffect } from 'react';
import { AIPricingSuggestionService, PricingSuggestion } from '@/lib/services/aiPricingSuggestionService';
import { ResolvedProduct } from '@/lib/types';
import { supabase } from '@/lib/supabase';

interface PricingSuggestionPanelProps {
  product: ResolvedProduct;
  onApplyPrice?: (newPrice: number) => void;
}

interface ProductSalesData {
  salesLast7Days: number;
  stockQuantity: number;
}

export default function PricingSuggestionPanel({
  product,
  onApplyPrice,
}: PricingSuggestionPanelProps) {
  const [suggestion, setSuggestion] = useState<PricingSuggestion | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [salesData, setSalesData] = useState<ProductSalesData | null>(null);

  useEffect(() => {
    loadSalesData();
  }, [product.id]);

  const loadSalesData = async () => {
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data: orderItems, error: orderError } = await supabase
        .from('order_items')
        .select('quantity, orders!inner(created_at)')
        .eq('product_id', product.id)
        .gte('orders.created_at', sevenDaysAgo.toISOString());

      if (orderError) {
        console.error('Error loading sales data:', orderError);
        setSalesData({ salesLast7Days: 0, stockQuantity: 0 });
        return;
      }

      const totalSales = orderItems?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0;

      const { data: inventoryData, error: inventoryError } = await supabase
        .from('inventory')
        .select('quantity')
        .eq('product_id', product.id)
        .single();

      const stockQuantity = inventoryData?.quantity || 0;

      setSalesData({
        salesLast7Days: totalSales,
        stockQuantity,
      });
    } catch (error) {
      console.error('Error loading sales data:', error);
      setSalesData({ salesLast7Days: 0, stockQuantity: 0 });
    }
  };

  const handleGenerateSuggestion = () => {
    if (!salesData) return;

    setIsLoading(true);

    try {
      const pricingSuggestion = AIPricingSuggestionService.generatePricingSuggestion({
        currentPrice: product.price,
        salesLast7Days: salesData.salesLast7Days,
        stockQuantity: salesData.stockQuantity,
        competitorPrice: null,
        productId: product.id,
        productName: product.name,
      });

      setSuggestion(pricingSuggestion);
    } catch (error) {
      console.error('Error generating suggestion:', error);
      alert('Failed to generate pricing suggestion');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = () => {
    if (!suggestion || !onApplyPrice) return;
    onApplyPrice(suggestion.suggestedPrice);
    setSuggestion(null);
  };

  const handleDismiss = () => {
    setSuggestion(null);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'green';
    if (confidence >= 65) return 'blue';
    return 'yellow';
  };

  const getPriceActionColor = (change: number) => {
    if (change > 0) return 'green';
    if (change < 0) return 'red';
    return 'gray';
  };

  if (!salesData) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-700">AI Pricing Suggestion</h3>
        <button
          onClick={handleGenerateSuggestion}
          disabled={isLoading}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <span className="animate-spin">⏳</span>
              Analyzing...
            </>
          ) : (
            <>
              <span>🤖</span>
              Get Suggestion
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">Current Price</p>
          <p className="text-lg font-bold text-gray-900">
            {AIPricingSuggestionService.formatPrice(product.price)}
          </p>
        </div>

        <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
          <p className="text-xs text-blue-600 mb-1">7-Day Sales</p>
          <p className="text-lg font-bold text-blue-900">{salesData.salesLast7Days}</p>
        </div>

        <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
          <p className="text-xs text-purple-600 mb-1">Stock</p>
          <p className="text-lg font-bold text-purple-900">{salesData.stockQuantity}</p>
        </div>
      </div>

      {suggestion && (
        <div className={`p-4 bg-${getConfidenceColor(suggestion.confidence)}-50 border border-${getConfidenceColor(suggestion.confidence)}-200 rounded-lg`}>
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <p className="text-sm font-medium text-gray-700">Suggested Price</p>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-${getConfidenceColor(suggestion.confidence)}-100 text-${getConfidenceColor(suggestion.confidence)}-800`}>
                  {suggestion.confidence}% Confidence
                </span>
              </div>
              <div className="flex items-baseline gap-3">
                <p className="text-2xl font-bold text-gray-900">
                  {AIPricingSuggestionService.formatPrice(suggestion.suggestedPrice)}
                </p>
                <p className={`text-lg font-semibold text-${getPriceActionColor(suggestion.priceChange)}-600`}>
                  {AIPricingSuggestionService.formatPriceChange(suggestion.priceChange)}
                  <span className="text-sm ml-1">
                    ({suggestion.priceChangePercent > 0 ? '+' : ''}{suggestion.priceChangePercent}%)
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="mb-4">
            <p className="text-xs font-medium text-gray-700 mb-1">Analysis:</p>
            <p className="text-sm text-gray-600">{suggestion.reason}</p>
          </div>

          <div className="mb-4">
            <p className="text-xs font-medium text-gray-700 mb-2">Factors:</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className={`w-2 h-2 rounded-full ${
                  suggestion.factors.stockLevel === 'low'
                    ? 'bg-red-500'
                    : suggestion.factors.stockLevel === 'medium'
                    ? 'bg-yellow-500'
                    : 'bg-green-500'
                }`}></span>
                <span className="text-gray-600">
                  Stock: <span className="font-medium text-gray-900 capitalize">{suggestion.factors.stockLevel}</span>
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className={`w-2 h-2 rounded-full ${
                  suggestion.factors.salesVelocity === 'none'
                    ? 'bg-red-500'
                    : suggestion.factors.salesVelocity === 'low'
                    ? 'bg-yellow-500'
                    : suggestion.factors.salesVelocity === 'medium'
                    ? 'bg-blue-500'
                    : 'bg-green-500'
                }`}></span>
                <span className="text-gray-600">
                  Sales: <span className="font-medium text-gray-900 capitalize">{suggestion.factors.salesVelocity}</span>
                </span>
              </div>
            </div>
          </div>

          {onApplyPrice && (
            <div className="flex gap-2">
              <button
                onClick={handleApply}
                className={`flex-1 px-4 py-2 bg-${getConfidenceColor(suggestion.confidence)}-600 text-white text-sm font-medium rounded-lg hover:bg-${getConfidenceColor(suggestion.confidence)}-700 transition-colors`}
              >
                Apply Price
              </button>
              <button
                onClick={handleDismiss}
                className="px-4 py-2 text-gray-600 text-sm font-medium hover:bg-gray-100 rounded-lg transition-colors"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
