'use client';

import { useState, useEffect } from 'react';
import { ComprehensiveProductService, ProductData, PricingCalculation } from '@/lib/services/products/comprehensiveProductService';
import { designTokens } from '@/lib/design-system';
import { formatCurrency } from '@/lib/utils/currency';
import ProductVariantManager from '@/components/ProductVariantManager';

interface ComprehensiveProductFormProps {
  productId?: string;
  onSave?: (product: any) => void;
  onCancel?: () => void;
}

type TabType = 'basic' | 'type' | 'variants' | 'pricing' | 'inventory' | 'suppliers' | 'warehouse' | 'logistics' | 'marketing' | 'ai' | 'advanced';

export default function ComprehensiveProductForm({ productId, onSave, onCancel }: ComprehensiveProductFormProps) {
  const [activeTab, setActiveTab] = useState<TabType>('basic');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState<ProductData>({
    name: '',
    product_type: 'simple',
    price: 0,
    cost_price: 0,
    stock: 0,
    vat_rate: 20,
    enable_stock_tracking: true,
    low_stock_threshold: 10,
    storage_type: 'ambient',
  });

  const [pricing, setPricing] = useState<PricingCalculation | null>(null);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [marketingTags, setMarketingTags] = useState({
    is_best_seller: false,
    is_trending: false,
    is_new_arrival: false,
    is_deal: false,
    homepage_section: '',
    bundle_eligible: true,
    push_priority_score: 50,
  });

  useEffect(() => {
    if (productId) {
      loadProduct();
    }
  }, [productId]);

  useEffect(() => {
    if (formData.cost_price && formData.price) {
      const calc = ComprehensiveProductService.calculatePricing(
        formData.cost_price,
        formData.price,
        formData.vat_rate || 20
      );
      setPricing(calc);
    }
  }, [formData.cost_price, formData.price, formData.vat_rate]);

  const loadProduct = async () => {
    if (!productId) return;
    setIsLoading(true);
    const product = await ComprehensiveProductService.getProduct(productId);
    if (product) {
      setFormData(product);
      setSuppliers(product.product_suppliers || []);
      setBatches(product.product_batches || []);
      if (product.product_marketing_tags && product.product_marketing_tags.length > 0) {
        setMarketingTags(product.product_marketing_tags[0]);
      }
    }
    setIsLoading(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let product;
      if (productId) {
        product = await ComprehensiveProductService.updateProduct(productId, formData);
      } else {
        product = await ComprehensiveProductService.createProduct(formData);
      }

      if (onSave) {
        onSave(product);
      }
    } catch (error) {
      console.error('Error saving product:', error);
    }
    setIsSaving(false);
  };

  const updateField = (field: keyof ProductData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getAIPriceSuggestion = () => {
    if (!formData.cost_price) return;
    const suggested = ComprehensiveProductService.calculateAIPriceSuggestion(formData.cost_price, 30);
    updateField('price', Number(suggested.toFixed(2)));
  };

  const renderTabButton = (tab: TabType, label: string, icon: string) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex-shrink-0 ${
        activeTab === tab
          ? 'bg-blue-500 text-white'
          : 'bg-slate-800 text-slate-400 hover:bg-slate-700 active:bg-slate-600'
      }`}
    >
      <span className="hidden sm:inline">{icon} {label}</span>
      <span className="sm:hidden">{icon}</span>
    </button>
  );

  if (isLoading) {
    return <div className="p-8 text-center">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-4 md:p-6">
        <h2 className={designTokens.typography.cardTitle + ' mb-4 text-xl md:text-2xl'}>
          {productId ? 'Edit Product' : 'Create New Product'}
        </h2>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2 -mx-2 px-2 scrollbar-hide">
          {renderTabButton('basic', 'Basic Info', '📝')}
          {renderTabButton('type', 'Product Type', '🔧')}
          {productId && renderTabButton('variants', 'Variants', '🔀')}
          {renderTabButton('pricing', 'Pricing & VAT', '💰')}
          {renderTabButton('inventory', 'Inventory', '📦')}
          {renderTabButton('suppliers', 'Suppliers', '🏭')}
          {renderTabButton('warehouse', 'Warehouse', '🏢')}
          {renderTabButton('logistics', 'Logistics', '🚚')}
          {renderTabButton('marketing', 'Marketing', '📣')}
          {renderTabButton('ai', 'AI Automation', '🤖')}
          {renderTabButton('advanced', 'Advanced', '⚙️')}
        </div>

        <div className="min-h-[400px]">
          {activeTab === 'basic' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Product Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 text-base"
                  placeholder="Enter product name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Slug (auto-generated)</label>
                <input
                  type="text"
                  value={formData.slug || ComprehensiveProductService.generateSlug(formData.name)}
                  onChange={(e) => updateField('slug', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  placeholder="product-slug"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Brand</label>
                <input
                  type="text"
                  value={formData.brand || ''}
                  onChange={(e) => updateField('brand', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  placeholder="Brand name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Short Description</label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => updateField('description', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  rows={3}
                  placeholder="Brief description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Rich Description (AI Assist Available)</label>
                <textarea
                  value={formData.rich_description || ''}
                  onChange={(e) => updateField('rich_description', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  rows={6}
                  placeholder="Detailed product description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Image URL</label>
                <input
                  type="text"
                  value={formData.image_url || ''}
                  onChange={(e) => updateField('image_url', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  placeholder="https://..."
                />
              </div>
            </div>
          )}

          {activeTab === 'type' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Product Type</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {['simple', 'variable', 'bundle'].map((type) => (
                    <button
                      key={type}
                      onClick={() => updateField('product_type', type)}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        formData.product_type === type
                          ? 'border-blue-500 bg-blue-500/10'
                          : 'border-slate-700 bg-slate-800/30 hover:border-slate-600 active:border-slate-500'
                      }`}
                    >
                      <div className="text-2xl mb-2">
                        {type === 'simple' && '📦'}
                        {type === 'variable' && '🔧'}
                        {type === 'bundle' && '🎁'}
                      </div>
                      <div className="font-medium text-slate-200 capitalize">{type}</div>
                      <div className="text-xs text-slate-400 mt-1">
                        {type === 'simple' && 'Standard single product'}
                        {type === 'variable' && 'Size, weight variations'}
                        {type === 'bundle' && 'Combo of products'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {formData.product_type === 'variable' && (
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
                  <p className="text-blue-300 text-sm">
                    Variable products allow you to create variants with different sizes, weights, or attributes.
                    {productId ? ' Use the Variants tab to manage product variations.' : ' Configure variants after saving the base product.'}
                  </p>
                </div>
              )}

              {formData.product_type === 'bundle' && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
                  <p className="text-green-300 text-sm">
                    Bundle products combine multiple products together. You can set component products and discounts after saving.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'variants' && productId && (
            <div className="space-y-4">
              <ProductVariantManager
                productId={productId}
                productName={formData.name}
                onVariantsChange={loadProduct}
              />
            </div>
          )}

          {activeTab === 'pricing' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Cost Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.cost_price || 0}
                    onChange={(e) => updateField('cost_price', Number(e.target.value))}
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 text-base"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Selling Price *</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => updateField('price', Number(e.target.value))}
                      className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 text-base"
                    />
                    <button
                      onClick={getAIPriceSuggestion}
                      className="px-4 py-3 bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white rounded-lg text-sm whitespace-nowrap"
                    >
                      AI Suggest
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">VAT Rate</label>
                <select
                  value={formData.vat_rate || 20}
                  onChange={(e) => updateField('vat_rate', Number(e.target.value))}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                >
                  <option value={20}>Standard 20%</option>
                  <option value={5}>Reduced 5%</option>
                  <option value={0}>Zero-rated 0%</option>
                  <option value={13}>Custom 13%</option>
                </select>
              </div>

              {pricing && (
                <div className="bg-gradient-to-br from-emerald-900/30 to-emerald-800/20 rounded-xl p-4 md:p-6 space-y-3">
                  <h3 className="font-semibold text-emerald-400 mb-4">Pricing Breakdown</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Net Price:</span>
                      <span className="font-semibold text-slate-200">{formatCurrency(pricing.net_price, 'GBP')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">VAT ({pricing.vat_rate}%):</span>
                      <span className="font-semibold text-slate-200">{formatCurrency(pricing.vat_amount, 'GBP')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Gross Price:</span>
                      <span className="font-semibold text-slate-200">{formatCurrency(pricing.gross_price, 'GBP')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Gateway Fee ({pricing.gateway_fee_percent}%):</span>
                      <span className="font-semibold text-red-400">{formatCurrency(pricing.gateway_fee_amount, 'GBP')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Net Profit:</span>
                      <span className={`font-semibold ${pricing.net_profit > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {formatCurrency(pricing.net_profit, 'GBP')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Profit Margin:</span>
                      <span className={`font-semibold ${pricing.profit_margin > 20 ? 'text-emerald-400' : pricing.profit_margin > 10 ? 'text-yellow-400' : 'text-red-400'}`}>
                        {pricing.profit_margin.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <input
                  type="checkbox"
                  checked={formData.enable_stock_tracking || false}
                  onChange={(e) => updateField('enable_stock_tracking', e.target.checked)}
                  className="w-5 h-5"
                />
                <label className="text-sm font-medium text-slate-300">Enable Stock Tracking</label>
              </div>

              {formData.enable_stock_tracking && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">Current Stock</label>
                      <input
                        type="number"
                        value={formData.stock || 0}
                        onChange={(e) => updateField('stock', Number(e.target.value))}
                        className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 text-base"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">Low Stock Threshold</label>
                      <input
                        type="number"
                        value={formData.low_stock_threshold || 10}
                        onChange={(e) => updateField('low_stock_threshold', Number(e.target.value))}
                        className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 text-base"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-800/30 rounded-xl p-4">
                    <h4 className="font-medium text-slate-200 mb-3">Batch Tracking</h4>
                    <p className="text-sm text-slate-400 mb-3">
                      Track inventory by batches with expiry dates and purchase costs
                    </p>
                    <button className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm">
                      Add Batch
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'suppliers' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-400">
                Add multiple suppliers with different prices and lead times. Mark one as preferred for auto-reordering.
              </p>

              <button className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm">
                + Add Supplier
              </button>

              {suppliers.length === 0 && (
                <div className="text-center py-8 text-slate-400">
                  No suppliers configured yet
                </div>
              )}
            </div>
          )}

          {activeTab === 'warehouse' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Warehouse Name</label>
                <input
                  type="text"
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  placeholder="Main Warehouse"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Rack Location</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                    placeholder="A-12"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Bin Location</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                    placeholder="B3"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'logistics' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Weight (grams)</label>
                  <input
                    type="number"
                    value={formData.weight_grams || 0}
                    onChange={(e) => updateField('weight_grams', Number(e.target.value))}
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 text-base"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Storage Type</label>
                  <select
                    value={formData.storage_type || 'ambient'}
                    onChange={(e) => updateField('storage_type', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 text-base"
                  >
                    <option value="ambient">Ambient</option>
                    <option value="refrigerated">Refrigerated</option>
                    <option value="frozen">Frozen</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Dimensions (cm)</label>
                <div className="grid grid-cols-3 gap-4">
                  <input
                    type="number"
                    placeholder="Length"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  />
                  <input
                    type="number"
                    placeholder="Width"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  />
                  <input
                    type="number"
                    placeholder="Height"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'marketing' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: 'is_best_seller', label: 'Best Seller', icon: '⭐' },
                  { key: 'is_trending', label: 'Trending', icon: '📈' },
                  { key: 'is_new_arrival', label: 'New Arrival', icon: '🆕' },
                  { key: 'is_deal', label: 'Deal', icon: '🔥' },
                ].map((tag) => (
                  <label key={tag.key} className="flex items-center gap-3 p-4 bg-slate-800/30 rounded-xl cursor-pointer hover:bg-slate-800/50 transition-all">
                    <input
                      type="checkbox"
                      checked={marketingTags[tag.key as keyof typeof marketingTags] as boolean}
                      onChange={(e) => setMarketingTags(prev => ({ ...prev, [tag.key]: e.target.checked }))}
                      className="w-5 h-5"
                    />
                    <span className="text-2xl">{tag.icon}</span>
                    <span className="text-sm font-medium text-slate-300">{tag.label}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Homepage Section</label>
                <select
                  value={marketingTags.homepage_section || ''}
                  onChange={(e) => setMarketingTags(prev => ({ ...prev, homepage_section: e.target.value }))}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                >
                  <option value="">Not on homepage</option>
                  <option value="offers">Offers</option>
                  <option value="featured">Featured</option>
                  <option value="bundles">Bundles</option>
                  <option value="low_price">Low Price</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Push Priority Score (0-100)</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={marketingTags.push_priority_score}
                  onChange={(e) => setMarketingTags(prev => ({ ...prev, push_priority_score: Number(e.target.value) }))}
                  className="w-full"
                />
                <div className="text-center text-2xl font-bold text-blue-400 mt-2">
                  {marketingTags.push_priority_score}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/20 rounded-xl p-6">
                <h3 className="font-semibold text-purple-400 mb-4">🤖 AI Automation</h3>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-200">AI Price Suggestion</div>
                      <div className="text-sm text-slate-400">Auto-calculate optimal price based on cost and margin</div>
                    </div>
                    <button
                      onClick={getAIPriceSuggestion}
                      className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm"
                    >
                      Calculate
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-200">Auto-Reorder Suggestion</div>
                      <div className="text-sm text-slate-400">Based on sales velocity and lead time</div>
                    </div>
                    <button className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm">
                      Analyze
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-200">Expiry-Based Discounts</div>
                      <div className="text-sm text-slate-400">Auto-apply discounts for near-expiry items</div>
                    </div>
                    <button className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm">
                      Configure
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'advanced' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">SEO Meta Title</label>
                <input
                  type="text"
                  value={formData.seo_meta_title || ''}
                  onChange={(e) => updateField('seo_meta_title', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  placeholder="Optimized title for search engines"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">SEO Meta Description</label>
                <textarea
                  value={formData.seo_meta_description || ''}
                  onChange={(e) => updateField('seo_meta_description', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  rows={3}
                  placeholder="Description for search engines (max 160 characters)"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Internal Admin Notes</label>
                <textarea
                  value={formData.admin_notes || ''}
                  onChange={(e) => updateField('admin_notes', e.target.value)}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-100"
                  rows={4}
                  placeholder="Internal notes (not visible to customers)"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-6 pt-6 border-t border-slate-800">
          <button
            onClick={handleSave}
            disabled={isSaving || !formData.name || !formData.price}
            className="w-full sm:w-auto px-6 py-3 bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isSaving ? 'Saving...' : productId ? 'Update Product' : 'Create Product'}
          </button>
          {onCancel && (
            <button
              onClick={onCancel}
              className="w-full sm:w-auto px-6 py-3 bg-slate-700 hover:bg-slate-600 active:bg-slate-500 text-white rounded-xl font-medium transition-all"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
