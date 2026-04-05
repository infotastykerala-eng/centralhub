'use client';

import { useState, useEffect } from 'react';
import { ResolvedProduct } from '@/lib/types';
import { ProductService } from '@/lib/services/productService';
import { AIProductSuggestionService, ProductSuggestion } from '@/lib/services/aiProductSuggestionService';
import { supabase } from '@/lib/supabase';

interface ProductSidePanelProps {
  product: ResolvedProduct;
  storeId: string;
  onClose: () => void;
  onSave: () => void;
}

export default function ProductSidePanel({ product, storeId, onClose, onSave }: ProductSidePanelProps) {
  const [overrideData, setOverrideData] = useState({
    name_override: product.name !== product.base_name ? product.name : '',
    price_override: product.override_price !== null ? String(product.override_price) : '',
    description_override: product.description !== product.base_description ? product.description : '',
    is_active: product.is_active,
  });

  const [aiSuggestion, setAiSuggestion] = useState<ProductSuggestion | null>(null);
  const [isLoadingSuggestion, setIsLoadingSuggestion] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [salesCount, setSalesCount] = useState(0);
  const [currentStock, setCurrentStock] = useState(0);

  useEffect(() => {
    loadProductData();
  }, [product.id]);

  const loadProductData = async () => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const { data: sales } = await supabase
      .from('order_items')
      .select('quantity, orders(store_id, created_at)')
      .eq('product_id', product.id)
      .gte('orders.created_at', sevenDaysAgo.toISOString());

    let totalSales = 0;
    if (sales) {
      sales.forEach((sale: any) => {
        if (sale.orders?.store_id === storeId) {
          totalSales += sale.quantity;
        }
      });
    }
    setSalesCount(totalSales);

    const { data: inventory } = await supabase
      .from('central_inventory')
      .select('stock_quantity, reserved_quantity')
      .eq('product_id', product.id)
      .maybeSingle();

    if (inventory) {
      setCurrentStock(inventory.stock_quantity - inventory.reserved_quantity);
    }
  };

  const handleGenerateSuggestion = async () => {
    setIsLoadingSuggestion(true);
    try {
      const { data: productData } = await supabase
        .from('products')
        .select('*')
        .eq('id', product.id)
        .maybeSingle();

      const suggestion = await AIProductSuggestionService.generateProductSuggestion({
        productId: product.id,
        productName: product.base_name,
        basePrice: product.base_price,
        currentStock,
        salesCount,
        categoryId: product.category_id,
        storeId,
        brand: productData?.brand_id || null,
        currentDescription: product.base_description,
      });

      setAiSuggestion(suggestion);
    } catch (error) {
      console.error('Error generating suggestion:', error);
      alert('Failed to generate AI suggestion');
    } finally {
      setIsLoadingSuggestion(false);
    }
  };

  const handleApplyName = (name: string) => {
    setOverrideData({
      ...overrideData,
      name_override: name,
    });
  };

  const handleApplyDescription = () => {
    if (!aiSuggestion) return;

    setOverrideData({
      ...overrideData,
      description_override: aiSuggestion.suggested_description,
    });
  };

  const handleApplyAction = () => {
    if (!aiSuggestion || !aiSuggestion.smart_action.suggested_value) return;

    setOverrideData({
      ...overrideData,
      price_override: String(aiSuggestion.smart_action.suggested_value),
    });
  };

  const handleApplyAll = () => {
    if (!aiSuggestion) return;

    const updates: any = {
      ...overrideData,
      description_override: aiSuggestion.suggested_description,
    };

    if (aiSuggestion.name_suggestions.length > 0) {
      updates.name_override = aiSuggestion.name_suggestions[0];
    }

    if (aiSuggestion.smart_action.suggested_value) {
      updates.price_override = String(aiSuggestion.smart_action.suggested_value);
    }

    setOverrideData(updates);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const nameOverride = overrideData.name_override.trim() || null;
      const priceOverride = overrideData.price_override.trim()
        ? parseFloat(overrideData.price_override)
        : null;
      const descriptionOverride = overrideData.description_override.trim() || null;

      console.log('Saving price override:', priceOverride);

      const { error } = await supabase.from('store_products').upsert({
        store_id: storeId,
        product_id: product.id,
        name_override: nameOverride,
        price_override: priceOverride,
        description_override: descriptionOverride,
        is_active: overrideData.is_active,
      });

      if (error) throw error;

      onSave();
      onClose();
    } catch (error) {
      console.error('Error saving overrides:', error);
      alert('Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  };

  const formatCurrency = (amount: number) => `£${Number(amount).toFixed(2)}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose}></div>

      <div className="relative w-full max-w-2xl bg-white shadow-2xl overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{product.base_name}</h2>
            <p className="text-sm text-gray-500">Product ID: {product.id}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Product Stats</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-gray-500">Base Price</p>
                <p className="text-lg font-bold text-gray-900">{formatCurrency(product.base_price)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Sales (7 days)</p>
                <p className="text-lg font-bold text-gray-900">{salesCount}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">In Stock</p>
                <p className="text-lg font-bold text-gray-900">{currentStock}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">AI Suggestions</h3>
              <button
                onClick={handleGenerateSuggestion}
                disabled={isLoadingSuggestion}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium"
              >
                {isLoadingSuggestion ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Analyzing...
                  </span>
                ) : (
                  'Suggest with AI'
                )}
              </button>
            </div>

            {aiSuggestion && (
              <div className={`rounded-lg p-5 border ${
                aiSuggestion.isValid
                  ? 'bg-gradient-to-br from-purple-50 to-blue-50 border-purple-200'
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full animate-pulse ${
                      aiSuggestion.isValid ? 'bg-green-500' : 'bg-red-500'
                    }`}></div>
                    <p className="text-sm font-semibold text-gray-700">
                      {aiSuggestion.isValid ? 'AI Smart Suggestions' : 'Validation Failed'}
                    </p>
                  </div>
                  <span className="text-xs px-2 py-1 bg-white rounded-full text-purple-700 font-medium">
                    {aiSuggestion.confidence}% confident
                  </span>
                </div>

                {!aiSuggestion.isValid && (
                  <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded text-sm text-red-800">
                    AI suggestion failed validation. It may contain generic phrases or not match the product type.
                  </div>
                )}

                {aiSuggestion.isValid && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Smart Name Suggestions</p>
                      </div>
                      <div className="space-y-2">
                        {aiSuggestion.name_suggestions.map((name, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between bg-white rounded-lg p-3 border border-gray-200 hover:border-purple-300 transition-colors"
                          >
                            <p className="text-sm font-medium text-gray-900">{name}</p>
                            <button
                              onClick={() => handleApplyName(name)}
                              className="px-3 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors font-medium"
                            >
                              Apply
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Smart Description</p>
                        <button
                          onClick={handleApplyDescription}
                          className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors font-medium"
                        >
                          Apply Description
                        </button>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <p className="text-sm text-gray-700">{aiSuggestion.suggested_description}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">Smart Action</p>
                      <div className={`rounded-lg p-4 border ${
                        aiSuggestion.smart_action.type === 'restock'
                          ? 'bg-orange-50 border-orange-200'
                          : aiSuggestion.smart_action.type === 'price_increase'
                          ? 'bg-green-50 border-green-200'
                          : aiSuggestion.smart_action.type === 'price_decrease'
                          ? 'bg-yellow-50 border-yellow-200'
                          : aiSuggestion.smart_action.type === 'visibility'
                          ? 'bg-red-50 border-red-200'
                          : 'bg-gray-50 border-gray-200'
                      }`}>
                        <div className="flex items-start gap-3">
                          <span className="text-2xl">
                            {aiSuggestion.smart_action.type === 'restock' && '📦'}
                            {aiSuggestion.smart_action.type === 'price_increase' && '📈'}
                            {aiSuggestion.smart_action.type === 'price_decrease' && '📉'}
                            {aiSuggestion.smart_action.type === 'visibility' && '👁️'}
                            {aiSuggestion.smart_action.type === 'none' && '✅'}
                          </span>
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-gray-900 mb-1 capitalize">
                              {aiSuggestion.smart_action.type.replace('_', ' ')}
                            </p>
                            <p className="text-sm text-gray-700">{aiSuggestion.smart_action.reason}</p>
                            {aiSuggestion.smart_action.suggested_value && (
                              <div className="mt-3 flex items-center gap-2">
                                <p className="text-lg font-bold text-gray-900">
                                  Suggested: {formatCurrency(aiSuggestion.smart_action.suggested_value)}
                                </p>
                                <button
                                  onClick={handleApplyAction}
                                  className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors font-medium"
                                >
                                  Apply Price
                                </button>
                              </div>
                            )}
                            {aiSuggestion.smart_action.type === 'visibility' && (
                              <button
                                onClick={() => setOverrideData({ ...overrideData, is_active: false })}
                                className="mt-3 px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors font-medium"
                              >
                                Hide Product
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-200">
                      <button
                        onClick={handleApplyAll}
                        className="w-full px-4 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all font-semibold"
                      >
                        Apply All Suggestions
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Store Overrides</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name Override
                </label>
                <input
                  type="text"
                  value={overrideData.name_override}
                  onChange={(e) => setOverrideData({ ...overrideData, name_override: e.target.value })}
                  placeholder={product.base_name}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Base: {product.base_name}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price Override (£)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={overrideData.price_override}
                  onChange={(e) => setOverrideData({ ...overrideData, price_override: e.target.value })}
                  placeholder={Number(product.base_price).toFixed(2)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Base: {formatCurrency(product.base_price)}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description Override
                </label>
                <textarea
                  value={overrideData.description_override}
                  onChange={(e) => setOverrideData({ ...overrideData, description_override: e.target.value })}
                  placeholder={product.base_description}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Base: {product.base_description}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={overrideData.is_active}
                  onChange={(e) => setOverrideData({ ...overrideData, is_active: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                  Active in this store
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
