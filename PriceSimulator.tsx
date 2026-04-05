'use client';

import { useEffect, useState } from 'react';
import { PricingService } from '@/lib/services/pricingService';
import { PriceBreakdown as PriceBreakdownType } from '@/lib/types';

interface PriceSimulatorProps {
  basePrice: number;
  currentOverride: string;
  onOverrideChange: (value: string) => void;
  productId: string;
  categoryId: string | null;
  storeId: string | null;
}

export default function PriceSimulator({
  basePrice,
  currentOverride,
  onOverrideChange,
  productId,
  categoryId,
  storeId,
}: PriceSimulatorProps) {
  const [breakdown, setBreakdown] = useState<PriceBreakdownType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sliderValue, setSliderValue] = useState(0);

  useEffect(() => {
    loadBreakdown();
  }, [basePrice, currentOverride, productId, categoryId, storeId]);

  const loadBreakdown = async () => {
    setIsLoading(true);
    const overridePrice = currentOverride ? parseFloat(currentOverride) : null;
    const data = await PricingService.calculatePriceBreakdown(
      basePrice,
      overridePrice,
      productId,
      categoryId,
      storeId
    );
    setBreakdown(data);
    setIsLoading(false);
  };

  const formatPrice = (price: number) => {
    return `£${Number(price).toFixed(2)}`;
  };

  const handleSliderChange = (value: number) => {
    setSliderValue(value);
    const adjustedPrice = basePrice * (1 + value / 100);
    onOverrideChange(String(Math.round(adjustedPrice)));
  };

  const resetSlider = () => {
    setSliderValue(0);
    onOverrideChange('');
  };

  if (isLoading) {
    return (
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!breakdown) {
    return null;
  }

  const hasRules = breakdown.applied_rules.length > 0;
  const hasOverride = breakdown.override_price !== null;
  const overridePrice = currentOverride ? parseFloat(currentOverride) : null;
  const percentageChange = overridePrice
    ? ((overridePrice - basePrice) / basePrice) * 100
    : 0;

  const isHighPrice = breakdown.final_price > basePrice * 1.5;
  const isLowPrice = breakdown.final_price < basePrice * 0.7;
  const profitMargin = breakdown.final_price - basePrice;

  return (
    <div className="mt-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border-2 border-blue-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <span className="text-lg">⚡</span>
          Live Price Simulator
        </h3>
        {hasOverride && (
          <button
            onClick={resetSlider}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
          >
            Reset Override
          </button>
        )}
      </div>

      <div className="space-y-4">
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center justify-between pb-2 border-b border-gray-200">
            <span className="text-sm text-gray-600">Base Price:</span>
            <span className="text-sm font-medium text-gray-900">
              {formatPrice(basePrice)}
            </span>
          </div>

          {hasOverride && (
            <>
              <div className="flex items-center justify-between py-2 border-b border-gray-200">
                <span className="text-sm text-gray-600">Override Price:</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-blue-700">
                    {formatPrice(breakdown.override_price!)}
                  </span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    percentageChange > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                  }`}>
                    {percentageChange > 0 ? '+' : ''}{percentageChange.toFixed(1)}%
                  </span>
                </div>
              </div>
            </>
          )}

          {hasRules && (
            <div className="space-y-2 py-3 border-b border-gray-200">
              <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-1">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-700">
                  {breakdown.applied_rules.length}
                </span>
                Applied Rules:
              </p>
              {breakdown.applied_rules.map((rule, index) => (
                <div
                  key={rule.rule_id}
                  className="bg-purple-50 rounded-md p-2 border border-purple-100"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-900">
                      {rule.rule_name}
                    </span>
                    <span className="text-xs font-semibold text-purple-600">
                      {rule.type === 'percentage'
                        ? `${rule.value > 0 ? '+' : ''}${rule.value}%`
                        : `${rule.value > 0 ? '+' : ''}${formatPrice(rule.value)}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-3">
            <span className="text-base font-bold text-gray-900">Final Price:</span>
            <span className="text-2xl font-bold text-blue-600">
              {formatPrice(breakdown.final_price)}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Quick Adjustment Slider
          </label>
          <div className="space-y-3">
            <input
              type="range"
              min="-50"
              max="100"
              value={sliderValue}
              onChange={(e) => handleSliderChange(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>-50%</span>
              <span className="font-medium text-gray-900">{sliderValue > 0 ? '+' : ''}{sliderValue}%</span>
              <span>+100%</span>
            </div>
            {sliderValue !== 0 && (
              <div className="text-center">
                <span className="text-sm text-gray-600">
                  Suggested Override: <span className="font-semibold text-blue-600">{formatPrice(basePrice * (1 + sliderValue / 100))}</span>
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className={`rounded-lg p-3 border ${
            profitMargin > 0
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}>
            <p className="text-xs text-gray-600 mb-1">Profit Margin</p>
            <p className={`text-lg font-bold ${
              profitMargin > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {profitMargin > 0 ? '+' : ''}{formatPrice(profitMargin)}
            </p>
            <p className={`text-xs ${
              profitMargin > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {profitMargin > 0 ? '+' : ''}{((profitMargin / basePrice) * 100).toFixed(1)}%
            </p>
          </div>

          <div className={`rounded-lg p-3 border ${
            breakdown.final_price > basePrice
              ? 'bg-blue-50 border-blue-200'
              : 'bg-orange-50 border-orange-200'
          }`}>
            <p className="text-xs text-gray-600 mb-1">Price Change</p>
            <p className={`text-lg font-bold ${
              breakdown.final_price > basePrice ? 'text-blue-600' : 'text-orange-600'
            }`}>
              {breakdown.final_price > basePrice ? '+' : ''}{formatPrice(breakdown.final_price - basePrice)}
            </p>
            <p className={`text-xs ${
              breakdown.final_price > basePrice ? 'text-blue-600' : 'text-orange-600'
            }`}>
              {PricingService.formatPercentageChange(basePrice, breakdown.final_price)}
            </p>
          </div>
        </div>

        {isHighPrice && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <span className="text-red-600 text-lg">⚠️</span>
              <div>
                <p className="text-sm font-semibold text-red-800">High Price Warning</p>
                <p className="text-xs text-red-600 mt-1">
                  Final price is {((breakdown.final_price / basePrice - 1) * 100).toFixed(0)}% higher than base price. This may impact sales.
                </p>
              </div>
            </div>
          </div>
        )}

        {isLowPrice && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <span className="text-yellow-600 text-lg">⚠️</span>
              <div>
                <p className="text-sm font-semibold text-yellow-800">Low Price Warning</p>
                <p className="text-xs text-yellow-600 mt-1">
                  Final price is {((1 - breakdown.final_price / basePrice) * 100).toFixed(0)}% lower than base price. Check profit margins.
                </p>
              </div>
            </div>
          </div>
        )}

        {!hasRules && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <p className="text-xs text-gray-600 text-center">
              💡 No pricing rules are currently applied to this product
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
