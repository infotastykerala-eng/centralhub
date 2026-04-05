'use client';

import { useState, useEffect } from 'react';
import { autoPricingEngine, PricingOutput } from '@/lib/services/profit/autoPricingEngine';

interface AutoPricingPanelProps {
  productId: string;
  costPrice: number;
  currentPrice: number;
  targetMargin: number;
  vatRate: number;
  avgPackingCost?: number;
  avgShippingCost?: number;
  avgGatewayFee?: number;
  onApplyPrice?: (newPrice: number) => void;
}

export default function AutoPricingPanel({
  productId,
  costPrice,
  currentPrice,
  targetMargin,
  vatRate,
  avgPackingCost = 0,
  avgShippingCost = 0,
  avgGatewayFee = 2.9,
  onApplyPrice,
}: AutoPricingPanelProps) {
  const [pricingSuggestion, setPricingSuggestion] = useState<PricingOutput | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    calculateSuggestion();
  }, [costPrice, targetMargin, vatRate, avgPackingCost, avgShippingCost, avgGatewayFee]);

  const calculateSuggestion = () => {
    if (costPrice <= 0) {
      setPricingSuggestion(null);
      return;
    }

    setLoading(true);

    const suggestion = autoPricingEngine.calculateOptimalPrice({
      product_id: productId,
      cost_price_net: costPrice,
      target_margin: targetMargin,
      vat_rate: vatRate,
      avg_packing_cost_net: avgPackingCost,
      avg_shipping_cost_net: avgShippingCost,
      avg_gateway_fee_percentage: avgGatewayFee,
    });

    setPricingSuggestion(suggestion);
    setLoading(false);
  };

  if (!pricingSuggestion) {
    return (
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-sm text-gray-600">
          Enter cost price to see pricing suggestions
        </p>
      </div>
    );
  }

  const currentPriceGross = currentPrice * (1 + vatRate / 100);
  const priceChangePercentage =
    ((pricingSuggestion.suggested_price_gross - currentPriceGross) / currentPriceGross) * 100;

  const shouldAdjustPrice = Math.abs(priceChangePercentage) > 2;

  return (
    <div className="space-y-4">
      <div className="p-4 bg-gradient-to-br from-green-50 to-blue-50 rounded-lg border border-green-200">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-bold text-gray-900">Auto Pricing Suggestion</h4>
          <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-bold rounded-full">
            {targetMargin}% Margin
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-xs text-gray-600 mb-1">Current Price (Gross)</p>
            <p className="text-xl font-bold text-gray-900">
              £{currentPriceGross.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600 mb-1">Suggested Price (Gross)</p>
            <p className={`text-xl font-bold ${
              shouldAdjustPrice
                ? priceChangePercentage > 0
                  ? 'text-orange-600'
                  : 'text-green-600'
                : 'text-gray-900'
            }`}>
              £{pricingSuggestion.suggested_price_gross.toFixed(2)}
            </p>
          </div>
        </div>

        {shouldAdjustPrice && (
          <div className={`p-3 rounded-lg mb-4 ${
            priceChangePercentage > 0
              ? 'bg-orange-100 border border-orange-300'
              : 'bg-green-100 border border-green-300'
          }`}>
            <p className="text-sm font-medium">
              {priceChangePercentage > 0 ? '⬆️ Increase' : '⬇️ Decrease'} by{' '}
              {Math.abs(priceChangePercentage).toFixed(1)}%
            </p>
            <p className="text-xs text-gray-700 mt-1">
              {priceChangePercentage > 0
                ? 'Recommended to maintain target margin'
                : 'You can reduce price while maintaining target margin'}
            </p>
          </div>
        )}

        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Cost Price</span>
            <span className="font-medium">£{costPrice.toFixed(2)}</span>
          </div>
          {avgPackingCost > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">+ Packing</span>
              <span className="font-medium">£{avgPackingCost.toFixed(2)}</span>
            </div>
          )}
          {avgShippingCost > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">+ Shipping</span>
              <span className="font-medium">£{avgShippingCost.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-gray-300 pt-2">
            <span className="text-gray-700 font-medium">Total Cost</span>
            <span className="font-bold">£{pricingSuggestion.cost_breakdown.total_cost.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">+ Gateway Fee ({avgGatewayFee}%)</span>
            <span className="font-medium">£{pricingSuggestion.gateway_fee_net.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">+ Target Profit ({targetMargin}%)</span>
            <span className="font-medium text-green-600">
              £{(pricingSuggestion.suggested_price_net - pricingSuggestion.cost_breakdown.total_cost - pricingSuggestion.gateway_fee_net).toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between border-t border-gray-300 pt-2">
            <span className="text-gray-700 font-bold">Price (Net)</span>
            <span className="font-bold">£{pricingSuggestion.suggested_price_net.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">+ VAT ({vatRate}%)</span>
            <span className="font-medium">£{pricingSuggestion.vat_amount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between border-t-2 border-gray-400 pt-2">
            <span className="text-gray-900 font-bold">Price (Gross)</span>
            <span className="text-lg font-bold text-blue-600">
              £{pricingSuggestion.suggested_price_gross.toFixed(2)}
            </span>
          </div>
        </div>

        {onApplyPrice && shouldAdjustPrice && (
          <button
            onClick={() => onApplyPrice(pricingSuggestion.suggested_price_net)}
            className="w-full mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
          >
            Apply Suggested Price
          </button>
        )}
      </div>

      <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
        <p className="text-xs text-gray-700 font-medium mb-2">💡 How Pricing Works</p>
        <p className="text-xs text-gray-600 leading-relaxed">
          Price is calculated to achieve your target {targetMargin}% profit margin after all costs including
          product cost, packing, shipping, gateway fees ({avgGatewayFee}%), and VAT ({vatRate}%).
        </p>
      </div>

      <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
        <p className="text-xs text-gray-700 font-medium mb-2">⚡ Actual Margin Check</p>
        <p className="text-xs text-gray-600">
          Calculated margin: <span className="font-bold">{pricingSuggestion.calculated_margin.toFixed(2)}%</span>
          {Math.abs(pricingSuggestion.calculated_margin - targetMargin) < 0.5
            ? ' ✅ Matches target'
            : ' ⚠️ Slight variance due to rounding'}
        </p>
      </div>
    </div>
  );
}
