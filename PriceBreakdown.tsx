'use client';

import { useEffect, useState } from 'react';
import { PricingService } from '@/lib/services/pricingService';
import { PriceBreakdown as PriceBreakdownType } from '@/lib/types';

interface PriceBreakdownProps {
  basePrice: number;
  overridePrice: number | null;
  productId: string;
  categoryId: string | null;
  storeId: string | null;
}

export default function PriceBreakdown({
  basePrice,
  overridePrice,
  productId,
  categoryId,
  storeId,
}: PriceBreakdownProps) {
  const [breakdown, setBreakdown] = useState<PriceBreakdownType | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadBreakdown();
  }, [basePrice, overridePrice, productId, categoryId, storeId]);

  const loadBreakdown = async () => {
    setIsLoading(true);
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

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
      <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <span className="text-lg">💰</span>
        Price Breakdown
      </h3>

      <div className="space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-blue-200">
          <span className="text-sm text-gray-600">Base Price:</span>
          <span className="text-sm font-medium text-gray-900">
            {formatPrice(breakdown.base_price)}
          </span>
        </div>

        {hasOverride && (
          <div className="flex items-center justify-between pb-2 border-b border-blue-200">
            <span className="text-sm text-gray-600">Store Override:</span>
            <span className="text-sm font-medium text-blue-700">
              {formatPrice(breakdown.override_price!)}
            </span>
          </div>
        )}

        {!hasOverride && (
          <div className="flex items-center justify-between pb-2 border-b border-blue-200">
            <span className="text-sm text-gray-600">After Override:</span>
            <span className="text-sm font-medium text-gray-900">
              {formatPrice(breakdown.price_after_override)}
            </span>
          </div>
        )}

        {hasRules && (
          <div className="space-y-2 py-2">
            <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
              Applied Rules:
            </p>
            {breakdown.applied_rules.map((rule, index) => (
              <div
                key={rule.rule_id}
                className="bg-white rounded-md p-3 border border-blue-100"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-gray-900">
                    {index + 1}. {rule.rule_name}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      rule.price_after > rule.price_before
                        ? 'text-red-600'
                        : 'text-green-600'
                    }`}
                  >
                    {rule.type === 'percentage'
                      ? `${rule.value > 0 ? '+' : ''}${rule.value}%`
                      : `${rule.value > 0 ? '+' : ''}${formatPrice(rule.value)}`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{formatPrice(rule.price_before)}</span>
                  <span>→</span>
                  <span className="font-medium text-gray-900">
                    {formatPrice(rule.price_after)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {!hasRules && (
          <div className="py-2">
            <p className="text-xs text-gray-500 italic">No pricing rules applied</p>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t-2 border-blue-300">
          <span className="text-base font-bold text-gray-900">Final Price:</span>
          <span className="text-2xl font-bold text-blue-600">
            {formatPrice(breakdown.final_price)}
          </span>
        </div>

        {breakdown.final_price !== breakdown.price_after_override && (
          <div className="text-xs text-center text-gray-600 bg-white rounded-md py-2 px-3 border border-blue-100">
            Total adjustment:{' '}
            <span
              className={`font-semibold ${
                breakdown.final_price > breakdown.price_after_override
                  ? 'text-red-600'
                  : 'text-green-600'
              }`}
            >
              {PricingService.formatPriceChange(
                breakdown.price_after_override,
                breakdown.final_price
              )}{' '}
              ({PricingService.formatPercentageChange(
                breakdown.price_after_override,
                breakdown.final_price
              )})
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
