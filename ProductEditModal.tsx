'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store/useStore';
import { ProductService } from '@/lib/services/productService';
import { ResolvedProduct } from '@/lib/types';
import PriceBreakdown from './PriceBreakdown';
import PriceSimulator from './PriceSimulator';
import { AIProductNamingService, ProductNamingSuggestion } from '@/lib/services/aiProductNamingService';
import PricingSuggestionPanel from './PricingSuggestionPanel';
import { SEOTitleService } from '@/lib/services/seoTitleService';
import HomepageVisibilityPanel from './HomepageVisibilityPanel';
import ProductBoostPanel from './ProductBoostPanel';
import AutoPricingPanel from './AutoPricingPanel';

interface ProductEditModalProps {
  product: ResolvedProduct | null;
  onClose: () => void;
  onSave: () => void;
}

type TabType = 'general' | 'overrides' | 'preview';

export default function ProductEditModal({
  product,
  onClose,
  onSave,
}: ProductEditModalProps) {
  const { selectedStore, stores } = useStore();
  const [activeTab, setActiveTab] = useState<TabType>('general');
  const [isSaving, setIsSaving] = useState(false);

  const [generalData, setGeneralData] = useState({
    name: '',
    description: '',
    price: 0,
    image_url: '',
    seo_title: '',
    allow_backorder: false,
    backorder_limit: 0,
    taxable: true,
    vat_rate: 20,
    tax_category: 'standard' as 'standard' | 'reduced' | 'zero' | 'exempt',
    cost_price: 0,
    target_margin: 30,
    min_margin: 15,
    avg_packing_cost_net: 0,
    avg_shipping_cost_net: 0,
    avg_gateway_fee: 2.9,
    auto_price_enabled: false,
  });

  const [overrideData, setOverrideData] = useState<Record<string, {
    name_override: string;
    description_override: string;
    price_override: string;
    image_override: string;
    seo_title_override: string;
    is_active: boolean;
  }>>({});

  const [namingSuggestions, setNamingSuggestions] = useState<Record<string, ProductNamingSuggestion | null>>({});
  const [isLoadingNameSuggestion, setIsLoadingNameSuggestion] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (product) {
      const baseSeoTitle = (product as any).seo_title || SEOTitleService.generateTitle(product.base_name).title;
      setGeneralData({
        name: product.base_name,
        description: product.base_description,
        price: product.base_price,
        image_url: product.base_image_url || '',
        seo_title: baseSeoTitle,
        allow_backorder: (product as any).allow_backorder || false,
        backorder_limit: (product as any).backorder_limit || 0,
        taxable: (product as any).taxable !== false,
        vat_rate: (product as any).vat_rate || 20,
        tax_category: (product as any).tax_category || 'standard',
        cost_price: (product as any).cost_price || 0,
        target_margin: (product as any).target_margin || 30,
        min_margin: (product as any).min_margin || 15,
        avg_packing_cost_net: (product as any).avg_packing_cost_net || 0,
        avg_shipping_cost_net: (product as any).avg_shipping_cost_net || 0,
        avg_gateway_fee: (product as any).avg_gateway_fee || 2.9,
        auto_price_enabled: (product as any).auto_price_enabled || false,
      });

      const overrides: typeof overrideData = {};
      stores.forEach((store) => {
        if (selectedStore && store.id === selectedStore.id) {
          overrides[store.id] = {
            name_override: product.has_name_override ? product.name : '',
            description_override: product.has_description_override ? product.description : '',
            price_override: product.has_price_override ? String(product.price) : '',
            image_override: product.has_image_override ? (product.image_url || '') : '',
            seo_title_override: '',
            is_active: product.is_active,
          };
        } else {
          overrides[store.id] = {
            name_override: '',
            description_override: '',
            price_override: '',
            image_override: '',
            seo_title_override: '',
            is_active: true,
          };
        }
      });
      setOverrideData(overrides);
    }
  }, [product, stores, selectedStore]);

  const handleSave = async () => {
    if (!product) return;

    if (!generalData.name || !generalData.name.trim()) {
      alert('Product name is required');
      return;
    }

    if (generalData.price <= 0) {
      alert('Product price must be greater than 0');
      return;
    }

    setIsSaving(true);

    try {
      await ProductService.updateProduct(product.id, {
        name: generalData.name.trim(),
        description: generalData.description,
        price: generalData.price,
        image_url: generalData.image_url || undefined,
        seo_title: generalData.seo_title || undefined,
        allow_backorder: generalData.allow_backorder,
        backorder_limit: generalData.backorder_limit > 0 ? generalData.backorder_limit : undefined,
        taxable: generalData.taxable,
        vat_rate: generalData.vat_rate,
        tax_category: generalData.tax_category,
        cost_price: generalData.cost_price,
        target_margin: generalData.target_margin,
        min_margin: generalData.min_margin,
        avg_packing_cost_net: generalData.avg_packing_cost_net,
        avg_shipping_cost_net: generalData.avg_shipping_cost_net,
        avg_gateway_fee: generalData.avg_gateway_fee,
        auto_price_enabled: generalData.auto_price_enabled,
      });

      for (const store of stores) {
        const override = overrideData[store.id];
        if (!override) continue;

        let validatedPriceOverride: number | null = null;
        if (override.price_override) {
          const parsedPrice = parseFloat(override.price_override);
          if (isNaN(parsedPrice)) {
            throw new Error(`Invalid price override for ${store.name}: "${override.price_override}" is not a valid number`);
          }
          if (parsedPrice < 0) {
            throw new Error(`Invalid price override for ${store.name}: price cannot be negative`);
          }
          validatedPriceOverride = parsedPrice;
        }

        const validatedNameOverride = override.name_override?.trim() || null;

        const hasAnyOverride =
          validatedNameOverride ||
          override.description_override ||
          validatedPriceOverride !== null ||
          override.image_override ||
          override.seo_title_override;

        if (hasAnyOverride || !override.is_active) {
          await ProductService.upsertStoreProduct({
            product_id: product.id,
            store_id: store.id,
            name_override: validatedNameOverride,
            description_override: override.description_override || null,
            price_override: validatedPriceOverride,
            image_override: override.image_override || null,
            seo_title_override: override.seo_title_override || null,
            is_active: override.is_active,
          });
        }
      }

      onSave();
      onClose();
    } catch (error: any) {
      console.error('Error saving product:', error);
      const errorMessage = error?.message || error?.toString() || 'Failed to save product';
      alert(`Failed to save product:\n\n${errorMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleGenerateNameSuggestion = async (storeId: string) => {
    if (!product) return;

    setIsLoadingNameSuggestion({ ...isLoadingNameSuggestion, [storeId]: true });

    try {
      const suggestion = await AIProductNamingService.generateProductName({
        baseName: generalData.name,
        brand: null,
        category: null,
        existingUnit: null,
      });

      setNamingSuggestions({ ...namingSuggestions, [storeId]: suggestion });
    } catch (error) {
      console.error('Error generating name suggestion:', error);
      alert('Failed to generate name suggestion');
    } finally {
      setIsLoadingNameSuggestion({ ...isLoadingNameSuggestion, [storeId]: false });
    }
  };

  const handleApplyNameSuggestion = (storeId: string) => {
    const suggestion = namingSuggestions[storeId];
    if (!suggestion) return;

    setOverrideData({
      ...overrideData,
      [storeId]: {
        ...overrideData[storeId],
        name_override: suggestion.suggestedName,
      },
    });

    setNamingSuggestions({ ...namingSuggestions, [storeId]: null });
  };

  const handleDismissNameSuggestion = (storeId: string) => {
    setNamingSuggestions({ ...namingSuggestions, [storeId]: null });
  };

  if (!product) return null;

  const formatPrice = (price: number) => {
    return `£${Number(price).toFixed(2)}`;
  };

  const getPreviewData = () => {
    const storeOverride = selectedStore ? overrideData[selectedStore.id] : null;

    return {
      name: storeOverride?.name_override || generalData.name,
      description: storeOverride?.description_override || generalData.description,
      price: storeOverride?.price_override
        ? parseFloat(storeOverride.price_override)
        : generalData.price,
      image_url: storeOverride?.image_override || generalData.image_url,
      is_active: storeOverride?.is_active ?? true,
    };
  };

  const previewData = getPreviewData();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Edit Product</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="border-b border-gray-200">
          <nav className="flex">
            <button
              onClick={() => setActiveTab('general')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'general'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              General
            </button>
            <button
              onClick={() => setActiveTab('overrides')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'overrides'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Store Overrides
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'preview'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Preview
            </button>
          </nav>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  value={generalData.name}
                  onChange={(e) =>
                    setGeneralData({ ...generalData, name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={generalData.description}
                  onChange={(e) =>
                    setGeneralData({ ...generalData, description: e.target.value })
                  }
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Base Price (in cents)
                </label>
                <input
                  type="number"
                  value={generalData.price}
                  onChange={(e) =>
                    setGeneralData({ ...generalData, price: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Display: {formatPrice(generalData.price)}
                </p>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200">
                <PricingSuggestionPanel
                  product={product}
                  onApplyPrice={(newPrice) => {
                    setGeneralData({ ...generalData, price: newPrice });
                  }}
                />
              </div>

              <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-lg p-4 border border-indigo-200">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Taxable Product
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      Subject to VAT
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGeneralData({ ...generalData, taxable: !generalData.taxable })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      generalData.taxable ? 'bg-indigo-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        generalData.taxable ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {generalData.taxable && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tax Category
                      </label>
                      <select
                        value={generalData.tax_category}
                        onChange={(e) => {
                          const category = e.target.value as 'standard' | 'reduced' | 'zero' | 'exempt';
                          const rates = { standard: 20, reduced: 5, zero: 0, exempt: 0 };
                          setGeneralData({
                            ...generalData,
                            tax_category: category,
                            vat_rate: rates[category]
                          });
                        }}
                        className="w-full px-4 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="standard">Standard Rate (20%)</option>
                        <option value="reduced">Reduced Rate (5%)</option>
                        <option value="zero">Zero Rate (0%)</option>
                        <option value="exempt">Exempt</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        VAT Rate (%)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={generalData.vat_rate}
                        onChange={(e) =>
                          setGeneralData({ ...generalData, vat_rate: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full px-4 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        VAT on £100: £{((100 * generalData.vat_rate) / 100).toFixed(2)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Image URL
                </label>
                <input
                  type="text"
                  value={generalData.image_url}
                  onChange={(e) =>
                    setGeneralData({ ...generalData, image_url: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="bg-gradient-to-br from-green-50 to-teal-50 rounded-lg p-4 border border-green-200">
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-700">
                    SEO Title
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const generated = SEOTitleService.generateTitle(generalData.name);
                      setGeneralData({ ...generalData, seo_title: generated.title });
                    }}
                    className="flex items-center gap-1 px-3 py-1 text-xs font-medium text-green-700 bg-green-100 border border-green-300 rounded-lg hover:bg-green-200 transition-colors"
                  >
                    <span>✨</span>
                    Auto-Generate
                  </button>
                </div>
                <input
                  type="text"
                  value={generalData.seo_title}
                  onChange={(e) =>
                    setGeneralData({ ...generalData, seo_title: e.target.value })
                  }
                  maxLength={60}
                  className="w-full px-4 py-2 border border-green-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 mb-2"
                  placeholder="Buy {Product Name} Online UK | Kerala Grocery"
                />
                <div className="flex items-center justify-between text-xs">
                  <div className={`font-medium ${
                    SEOTitleService.getCharacterInfo(generalData.seo_title).status === 'error'
                      ? 'text-red-600'
                      : SEOTitleService.getCharacterInfo(generalData.seo_title).status === 'warning'
                      ? 'text-orange-600'
                      : 'text-green-600'
                  }`}>
                    {SEOTitleService.getCharacterInfo(generalData.seo_title).current} / 60 characters
                  </div>
                  {generalData.seo_title && !generalData.seo_title.includes('Kerala Grocery') && (
                    <span className="text-red-600 font-medium">⚠️ Missing brand keyword</span>
                  )}
                </div>
                <div className="mt-2 p-2 bg-white rounded border border-green-200">
                  <p className="text-xs text-gray-500 mb-1">Search Preview:</p>
                  <p className="text-sm font-medium text-blue-600 mb-1">{generalData.seo_title || 'No title set'}</p>
                  <p className="text-xs text-gray-600 line-clamp-2">{generalData.description || 'No description available'}</p>
                </div>
              </div>

              <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-lg p-4 border border-yellow-200">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Allow Backorders
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      Customers can order when stock is zero
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGeneralData({ ...generalData, allow_backorder: !generalData.allow_backorder })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      generalData.allow_backorder ? 'bg-green-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        generalData.allow_backorder ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {generalData.allow_backorder && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Backorder Limit (optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={generalData.backorder_limit}
                      onChange={(e) =>
                        setGeneralData({ ...generalData, backorder_limit: parseInt(e.target.value) || 0 })
                      }
                      className="w-full px-4 py-2 border border-yellow-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500"
                      placeholder="Leave 0 for unlimited"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Maximum backorder quantity allowed (0 = unlimited)
                    </p>
                  </div>
                )}
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
                <h4 className="font-bold text-gray-900 mb-4">Cost & Pricing Intelligence</h4>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cost Price (£)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={generalData.cost_price}
                      onChange={(e) =>
                        setGeneralData({ ...generalData, cost_price: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-4 py-2 border border-purple-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Target Margin (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={generalData.target_margin}
                      onChange={(e) =>
                        setGeneralData({ ...generalData, target_margin: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-4 py-2 border border-purple-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Avg Packing Cost (£)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={generalData.avg_packing_cost_net}
                      onChange={(e) =>
                        setGeneralData({ ...generalData, avg_packing_cost_net: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Avg Shipping Cost (£)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={generalData.avg_shipping_cost_net}
                      onChange={(e) =>
                        setGeneralData({ ...generalData, avg_shipping_cost_net: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Gateway Fee (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={generalData.avg_gateway_fee}
                      onChange={(e) =>
                        setGeneralData({ ...generalData, avg_gateway_fee: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-purple-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <AutoPricingPanel
                  productId={product?.id || ''}
                  costPrice={generalData.cost_price}
                  currentPrice={generalData.price}
                  targetMargin={generalData.target_margin}
                  vatRate={generalData.vat_rate}
                  avgPackingCost={generalData.avg_packing_cost_net}
                  avgShippingCost={generalData.avg_shipping_cost_net}
                  avgGatewayFee={generalData.avg_gateway_fee}
                  onApplyPrice={(newPrice) => {
                    setGeneralData({ ...generalData, price: newPrice });
                  }}
                />
              </div>

              {selectedStore && (
                <>
                  <HomepageVisibilityPanel
                    productId={product.id}
                    storeId={selectedStore.id}
                  />

                  <ProductBoostPanel
                    productId={product.id}
                    storeId={selectedStore.id}
                  />
                </>
              )}
            </div>
          )}

          {activeTab === 'overrides' && (
            <div className="space-y-6">
              {stores.map((store) => {
                const override = overrideData[store.id] || {
                  name_override: '',
                  description_override: '',
                  price_override: '',
                  image_override: '',
                  seo_title_override: '',
                  is_active: true,
                };

                return (
                  <div
                    key={store.id}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      {store.name}
                    </h3>

                    <div className="space-y-4">
                      <div>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={override.is_active}
                            onChange={(e) =>
                              setOverrideData({
                                ...overrideData,
                                [store.id]: {
                                  ...override,
                                  is_active: e.target.checked,
                                },
                              })
                            }
                            className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-gray-700">
                            Active in this store
                          </span>
                        </label>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-sm font-medium text-gray-700">
                            Name Override
                          </label>
                          <button
                            type="button"
                            onClick={() => handleGenerateNameSuggestion(store.id)}
                            disabled={isLoadingNameSuggestion[store.id]}
                            className="flex items-center gap-1 px-3 py-1 text-xs font-medium text-purple-600 bg-purple-50 border border-purple-200 rounded-lg hover:bg-purple-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isLoadingNameSuggestion[store.id] ? (
                              <>
                                <span className="animate-spin">⏳</span>
                                Generating...
                              </>
                            ) : (
                              <>
                                <span>✨</span>
                                Suggest Name
                              </>
                            )}
                          </button>
                        </div>

                        {namingSuggestions[store.id] && (
                          <div className="mb-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-purple-900 mb-1">
                                  Suggested Name
                                </p>
                                <p className="text-base font-semibold text-purple-700">
                                  {namingSuggestions[store.id]!.suggestedName}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 px-2 py-1 bg-purple-100 rounded text-xs font-medium text-purple-700">
                                {namingSuggestions[store.id]!.confidence}%
                              </div>
                            </div>

                            <div className="mb-3 text-xs text-purple-700">
                              <p className="font-medium mb-1">Breakdown:</p>
                              <div className="space-y-0.5 text-purple-600">
                                <p>Brand: <span className="font-medium">{namingSuggestions[store.id]!.breakdown.brand}</span></p>
                                <p>Product: <span className="font-medium">{namingSuggestions[store.id]!.breakdown.product}</span></p>
                                {namingSuggestions[store.id]!.breakdown.variant && (
                                  <p>Variant: <span className="font-medium">{namingSuggestions[store.id]!.breakdown.variant}</span></p>
                                )}
                                <p>Unit: <span className="font-medium">{namingSuggestions[store.id]!.breakdown.unit}</span></p>
                              </div>
                            </div>

                            <p className="text-xs text-purple-600 mb-3 italic">
                              {namingSuggestions[store.id]!.reasoning}
                            </p>

                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleApplyNameSuggestion(store.id)}
                                className="flex-1 px-3 py-1.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors"
                              >
                                Apply This Name
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDismissNameSuggestion(store.id)}
                                className="px-3 py-1.5 text-purple-600 text-sm font-medium hover:bg-purple-100 rounded-lg transition-colors"
                              >
                                Dismiss
                              </button>
                            </div>
                          </div>
                        )}

                        <input
                          type="text"
                          value={override.name_override}
                          onChange={(e) =>
                            setOverrideData({
                              ...overrideData,
                              [store.id]: {
                                ...override,
                                name_override: e.target.value,
                              },
                            })
                          }
                          placeholder={generalData.name}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Description Override
                        </label>
                        <textarea
                          value={override.description_override}
                          onChange={(e) =>
                            setOverrideData({
                              ...overrideData,
                              [store.id]: {
                                ...override,
                                description_override: e.target.value,
                              },
                            })
                          }
                          placeholder={generalData.description}
                          rows={3}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Price Override (in cents)
                        </label>
                        <input
                          type="number"
                          value={override.price_override}
                          onChange={(e) =>
                            setOverrideData({
                              ...overrideData,
                              [store.id]: {
                                ...override,
                                price_override: e.target.value,
                              },
                            })
                          }
                          placeholder={String(generalData.price)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        {override.price_override && (
                          <p className="text-sm text-gray-500 mt-1">
                            Display: {formatPrice(parseFloat(override.price_override))}
                          </p>
                        )}

                        {product && (
                          <PriceSimulator
                            basePrice={generalData.price}
                            currentOverride={override.price_override}
                            onOverrideChange={(value) =>
                              setOverrideData({
                                ...overrideData,
                                [store.id]: {
                                  ...override,
                                  price_override: value,
                                },
                              })
                            }
                            productId={product.id}
                            categoryId={product.category_id}
                            storeId={store.id}
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Image URL Override
                        </label>
                        <input
                          type="text"
                          value={override.image_override}
                          onChange={(e) =>
                            setOverrideData({
                              ...overrideData,
                              [store.id]: {
                                ...override,
                                image_override: e.target.value,
                              },
                            })
                          }
                          placeholder={generalData.image_url}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'preview' && (
            <div>
              <div className="mb-6 text-center">
                <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                  Preview for {selectedStore?.name || 'Selected Store'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wide">
                    Base Product
                  </h4>

                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden mb-4">
                      {generalData.image_url ? (
                        <img
                          src={generalData.image_url}
                          alt={generalData.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-gray-400 text-4xl">📦</span>
                      )}
                    </div>

                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {generalData.name}
                    </h3>

                    <div className="mb-3">
                      <p className="text-sm text-gray-500 mb-1">Price</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {formatPrice(generalData.price)}
                      </p>
                    </div>

                    <div className="mb-3">
                      <p className="text-sm text-gray-500 mb-1">Description</p>
                      <p className="text-sm text-gray-600">{generalData.description || 'No description'}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 rounded-lg p-6 border-2 border-blue-200">
                  <h4 className="text-sm font-semibold text-blue-900 mb-4 uppercase tracking-wide flex items-center gap-2">
                    Final Product (After Overrides)
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-200 text-blue-800">
                      Live
                    </span>
                  </h4>

                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden mb-4">
                      {previewData.image_url ? (
                        <img
                          src={previewData.image_url}
                          alt={previewData.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-gray-400 text-4xl">📦</span>
                      )}
                    </div>

                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {previewData.name}
                      {previewData.name !== generalData.name && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                          Override
                        </span>
                      )}
                    </h3>

                    <div className="mb-3">
                      <p className="text-sm text-gray-500 mb-1">Price</p>
                      <div>
                        {previewData.price !== generalData.price && (
                          <p className="text-sm text-gray-400 line-through">
                            {formatPrice(generalData.price)}
                          </p>
                        )}
                        <p className="text-2xl font-bold text-blue-600">
                          {formatPrice(previewData.price)}
                          {previewData.price !== generalData.price && (
                            <span className="ml-2 text-sm font-normal text-blue-500">
                              {((previewData.price - generalData.price) / generalData.price * 100).toFixed(1)}%
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="mb-3">
                      <p className="text-sm text-gray-500 mb-1">Description</p>
                      <p className="text-sm text-gray-600">
                        {previewData.description || 'No description'}
                        {previewData.description !== generalData.description && (
                          <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                            Override
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 pt-3 border-t border-gray-100">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                          previewData.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {previewData.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {product && (
                <div className="mt-6">
                  <PriceBreakdown
                    basePrice={generalData.price}
                    overridePrice={
                      previewData.price !== generalData.price
                        ? previewData.price
                        : null
                    }
                    productId={product.id}
                    categoryId={product.category_id}
                    storeId={selectedStore?.id || null}
                  />
                </div>
              )}

              <div className="mt-6 bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Resolution Logic Summary
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Name:</span>
                      <span className={`font-medium ${previewData.name !== generalData.name ? 'text-blue-600' : 'text-gray-900'}`}>
                        {previewData.name === generalData.name ? 'Using Base' : 'Using Override'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Price:</span>
                      <span className={`font-medium ${previewData.price !== generalData.price ? 'text-blue-600' : 'text-gray-900'}`}>
                        {previewData.price === generalData.price ? 'Using Base' : 'Using Override'}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Description:</span>
                      <span className={`font-medium ${previewData.description !== generalData.description ? 'text-blue-600' : 'text-gray-900'}`}>
                        {previewData.description === generalData.description ? 'Using Base' : 'Using Override'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Image:</span>
                      <span className={`font-medium ${previewData.image_url !== generalData.image_url ? 'text-blue-600' : 'text-gray-900'}`}>
                        {previewData.image_url === generalData.image_url ? 'Using Base' : 'Using Override'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            disabled={isSaving}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
