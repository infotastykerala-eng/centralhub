'use client';

import { useState, useEffect } from 'react';
import { ResolvedProduct } from '@/lib/types';
import { StockMaskingUtils } from '@/lib/utils/stockMasking';
import { supabase } from '@/lib/supabase';
import { AIProductNamingService, ProductNamingSuggestion } from '@/lib/services/aiProductNamingService';

interface StoreProductOverrideRowProps {
  product: ResolvedProduct;
  storeId: string;
  maxDisplayStock?: number;
  onUpdate: () => void;
}

export default function StoreProductOverrideRow({
  product,
  storeId,
  maxDisplayStock = 5,
  onUpdate,
}: StoreProductOverrideRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingName, setIsGeneratingName] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<ProductNamingSuggestion | null>(null);

  const [nameOverride, setNameOverride] = useState(product.name_override || '');
  const [priceOverride, setPriceOverride] = useState(
    product.price_override ? product.price_override.toString() : ''
  );
  const [stockOverride, setStockOverride] = useState(
    product.stock_override?.toString() || ''
  );
  const [isActive, setIsActive] = useState(product.is_active ?? true);

  const hasNameOverride = product.name_override !== null;
  const hasPriceOverride = product.price_override !== null;
  const hasStockOverride = product.stock_override !== null;
  const hasAnyOverride = hasNameOverride || hasPriceOverride || hasStockOverride;

  const formatCurrency = (amount: number) => `£${Number(amount).toFixed(2)}`;

  useEffect(() => {
    if (isEditing && !hasNameOverride) {
      handleGenerateAISuggestion();
    }
  }, [isEditing]);

  const handleGenerateAISuggestion = async () => {
    setIsGeneratingName(true);
    setAiSuggestion(null);
    try {
      const suggestion = await AIProductNamingService.generateProductName({
        baseName: product.base_name,
        brand: null,
        category: null,
        existingUnit: null,
      });
      setAiSuggestion(suggestion);
      setNameOverride(suggestion.suggestedName);
    } catch (error) {
      console.error('Failed to generate AI suggestion:', error);
    } finally {
      setIsGeneratingName(false);
    }
  };

  const handleRevertToBase = () => {
    setNameOverride(product.base_name);
    setAiSuggestion(null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let validatedPriceOverride: number | null = null;
      if (priceOverride) {
        const parsedPrice = parseFloat(priceOverride);
        if (isNaN(parsedPrice)) {
          throw new Error(`Invalid price: "${priceOverride}" is not a valid number`);
        }
        if (parsedPrice < 0) {
          throw new Error('Price cannot be negative');
        }
        validatedPriceOverride = parsedPrice;
      }

      let validatedStockOverride: number | null = null;
      if (stockOverride) {
        const parsedStock = parseInt(stockOverride, 10);
        if (isNaN(parsedStock)) {
          throw new Error(`Invalid stock: "${stockOverride}" is not a valid number`);
        }
        if (parsedStock < 0) {
          throw new Error('Stock cannot be negative');
        }
        validatedStockOverride = parsedStock;
      }

      const validatedNameOverride = nameOverride.trim() || null;

      console.log('Saving overrides:', {
        name: validatedNameOverride,
        price: validatedPriceOverride,
        stock: validatedStockOverride,
      });

      const { error } = await supabase
        .from('store_products')
        .upsert(
          {
            store_id: storeId,
            product_id: product.product_id,
            name_override: validatedNameOverride,
            price_override: validatedPriceOverride,
            stock_override: validatedStockOverride,
            is_active: isActive,
          },
          {
            onConflict: 'store_id,product_id',
          }
        );

      if (error) throw error;

      setIsEditing(false);
      setAiSuggestion(null);
      onUpdate();
    } catch (error: any) {
      console.error('Failed to save override:', error);
      const errorMessage = error?.message || error?.toString() || 'Failed to save override';
      alert(`Failed to save override:\n\n${errorMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!confirm('Reset all overrides for this product? This will use base values.')) {
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('store_products')
        .upsert(
          {
            store_id: storeId,
            product_id: product.product_id,
            name_override: null,
            price_override: null,
            stock_override: null,
            is_active: true,
          },
          {
            onConflict: 'store_id,product_id',
          }
        );

      if (error) throw error;

      setNameOverride('');
      setPriceOverride('');
      setStockOverride('');
      setIsActive(true);
      setIsEditing(false);
      onUpdate();
    } catch (error: any) {
      console.error('Failed to reset override:', error);
      const errorMessage = error?.message || error?.toString() || 'Failed to reset override';
      alert(`Failed to reset override:\n\n${errorMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (isEditing) {
    return (
      <tr className="bg-blue-50 hover:bg-blue-100">
        <td className="px-6 py-4">
          <div className="space-y-2">
            {isGeneratingName && !hasNameOverride && (
              <div className="flex items-center gap-2 text-purple-600 text-sm mb-2">
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Generating AI-suggested name...</span>
              </div>
            )}
            <input
              type="text"
              value={nameOverride}
              onChange={(e) => setNameOverride(e.target.value)}
              placeholder={product.base_name}
              disabled={isGeneratingName && !hasNameOverride}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm disabled:bg-gray-100 disabled:cursor-wait"
            />
            {aiSuggestion && (
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-purple-900">AI Auto-Filled</span>
                      <span className="text-xs text-purple-600">Confidence: {aiSuggestion.confidence}%</span>
                    </div>
                    <p className="text-xs text-purple-700 mt-1">{aiSuggestion.reasoning}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-purple-600">
                      <span>Brand: {aiSuggestion.breakdown.brand}</span>
                      <span>Product: {aiSuggestion.breakdown.product}</span>
                      {aiSuggestion.breakdown.variant && <span>Variant: {aiSuggestion.breakdown.variant}</span>}
                      <span>Unit: {aiSuggestion.breakdown.unit}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRevertToBase}
                    className="px-3 py-1 bg-purple-200 text-purple-700 rounded text-xs font-medium hover:bg-purple-300 whitespace-nowrap"
                  >
                    Use Original
                  </button>
                </div>
              </div>
            )}
            <p className="text-xs text-gray-500">Base: {product.base_name}</p>
          </div>
        </td>
        <td className="px-6 py-4">
          <p className="text-sm text-gray-600">{product.sku || 'N/A'}</p>
        </td>
        <td className="px-6 py-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-gray-600">£</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={priceOverride}
                onChange={(e) => setPriceOverride(e.target.value)}
                placeholder={Number(product.base_price).toFixed(2)}
                className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>
            <p className="text-xs text-gray-500">Base: {formatCurrency(product.base_price)}</p>
          </div>
        </td>
        <td className="px-6 py-4">
          <div className="space-y-2">
            <input
              type="number"
              min="0"
              value={stockOverride}
              onChange={(e) => setStockOverride(e.target.value)}
              placeholder={product.base_stock?.toString() || '0'}
              className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            <p className="text-xs text-gray-500">Central: {product.base_stock || 0}</p>
          </div>
        </td>
        <td className="px-6 py-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">Active</span>
          </label>
        </td>
        <td className="px-6 py-4">
          <div className="flex items-center gap-2 justify-end">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
            >
              {isSaving ? 'Saving...' : 'Save'}
            </button>
            <button
              onClick={() => {
                setIsEditing(false);
                setNameOverride(product.name_override || '');
                setPriceOverride(product.price_override ? product.price_override.toString() : '');
                setStockOverride(product.stock_override?.toString() || '');
                setIsActive(product.is_active ?? true);
                setAiSuggestion(null);
              }}
              disabled={isSaving}
              className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 text-sm font-medium"
            >
              Cancel
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="hover:bg-gray-50">
      <td className="px-6 py-4">
        <div className="flex items-start gap-2">
          <div className="flex-1">
            <p className={`font-medium ${hasNameOverride ? 'text-green-700' : 'text-gray-900'}`}>
              {product.name}
            </p>
            {hasNameOverride && (
              <p className="text-xs text-gray-500 mt-1">Base: {product.base_name}</p>
            )}
          </div>
          {hasNameOverride && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
              Override
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-4">
        <p className="text-sm text-gray-600">{product.sku || 'N/A'}</p>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-start gap-2">
          <div className="flex-1">
            <p className={`text-sm font-bold ${hasPriceOverride ? 'text-green-700' : 'text-gray-900'}`}>
              {formatCurrency(product.final_price)}
            </p>
            {hasPriceOverride && (
              <p className="text-xs text-gray-500 mt-1">Base: {formatCurrency(product.base_price)}</p>
            )}
          </div>
          {hasPriceOverride && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
              Override
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-start gap-2">
          <div className="flex-1">
            {(() => {
              const actualStock = product.final_stock !== null ? product.final_stock : 0;
              const stockInfo = StockMaskingUtils.getStockDisplayInfo(actualStock, maxDisplayStock);

              return (
                <div>
                  <p className={`text-sm font-medium ${hasStockOverride ? 'text-green-700' : 'text-gray-900'}`}>
                    {product.final_stock !== null ? product.final_stock : 'N/A'}
                  </p>
                  {hasStockOverride && (
                    <p className="text-xs text-gray-500 mt-1">Central: {product.base_stock || 0}</p>
                  )}
                  {stockInfo.isMasked && (
                    <p className="text-xs text-blue-600 mt-1">
                      Display: {stockInfo.displayStock} (masked)
                    </p>
                  )}
                </div>
              );
            })()}
          </div>
          {hasStockOverride && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
              Override
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-4">
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            product.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
          }`}
        >
          {product.is_active ? 'Active' : 'Inactive'}
        </span>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-2 justify-end">
          <button
            onClick={() => setIsEditing(true)}
            className="px-3 py-1.5 text-blue-600 hover:text-blue-800 font-medium text-sm hover:bg-blue-50 rounded-lg transition-colors"
          >
            Edit Override
          </button>
          {hasAnyOverride && (
            <button
              onClick={handleReset}
              disabled={isSaving}
              className="px-3 py-1.5 text-orange-600 hover:text-orange-800 font-medium text-sm hover:bg-orange-50 rounded-lg transition-colors disabled:opacity-50"
            >
              Reset
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
