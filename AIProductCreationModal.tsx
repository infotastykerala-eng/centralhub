'use client';

import { useState } from 'react';
import { AIProductParserService, ParsedProductData } from '@/lib/services/ai/aiProductParserService';

interface AIProductCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProductCreated: () => void;
}

export default function AIProductCreationModal({
  isOpen,
  onClose,
  onProductCreated,
}: AIProductCreationModalProps) {
  const [rawInput, setRawInput] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedProductData | null>(null);
  const [costPrice, setCostPrice] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [stockQuantity, setStockQuantity] = useState<number>(0);
  const [creating, setCreating] = useState(false);

  const handleParse = async () => {
    if (!rawInput.trim()) {
      alert('Please enter product information');
      return;
    }

    setParsing(true);
    const result = await AIProductParserService.parseProductInput(rawInput);
    setParsing(false);

    if (result.success && result.data) {
      setParsedData(result.data);
    } else {
      alert('Failed to parse product: ' + result.error);
    }
  };

  const handleCreate = async () => {
    if (!parsedData) return;

    setCreating(true);
    const result = await AIProductParserService.createProductFromParsedData(parsedData, {
      cost_price: costPrice,
      selling_price: sellingPrice,
      stock_quantity: stockQuantity,
    });
    setCreating(false);

    if (result.success) {
      alert('Product created successfully!');
      handleReset();
      onProductCreated();
      onClose();
    } else {
      alert('Failed to create product: ' + result.error);
    }
  };

  const handleReset = () => {
    setRawInput('');
    setParsedData(null);
    setCostPrice(0);
    setSellingPrice(0);
    setStockQuantity(0);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-2xl border border-slate-700 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-700 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
          <div>
            <h2 className="text-2xl font-bold text-white">AI Product Creation</h2>
            <p className="text-sm text-slate-400 mt-1">
              Enter product information and let AI structure it for you
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-2xl"
          >
            ✕
          </button>
        </div>

        <div className="p-6">
          {!parsedData ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Product Information
                </label>
                <textarea
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  placeholder="Example: Tilda Premium Basmati Rice 5kg"
                  rows={4}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <div className="text-xs text-slate-500 mt-2">
                  Include brand, product name, variant, quantity, and unit
                </div>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <div className="text-sm font-medium text-blue-300 mb-2">Examples:</div>
                <ul className="text-xs text-blue-200 space-y-1">
                  <li>• Tilda Premium Basmati Rice 5kg</li>
                  <li>• Aashirvaad Whole Wheat Atta 10kg</li>
                  <li>• Nestlé Pure Life Mineral Water 1.5L</li>
                  <li>• MDH Chana Masala Powder 100g</li>
                </ul>
              </div>

              <button
                onClick={handleParse}
                disabled={parsing || !rawInput.trim()}
                className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg font-medium hover:from-blue-600 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {parsing ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Parsing with AI...
                  </span>
                ) : (
                  'Generate Product Data'
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <svg className="w-6 h-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <div className="text-sm font-medium text-green-300">Parsed Successfully</div>
                    <div className="text-xs text-green-200">
                      Confidence: {(parsedData.confidence_score * 100).toFixed(0)}%
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleReset}
                  className="px-4 py-2 bg-slate-700 text-white rounded-lg text-sm hover:bg-slate-600"
                >
                  Start Over
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Product Name
                  </label>
                  <input
                    type="text"
                    value={parsedData.product_name}
                    onChange={(e) => setParsedData({ ...parsedData, product_name: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={parsedData.brand || ''}
                    onChange={(e) => setParsedData({ ...parsedData, brand: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  />
                  {parsedData.brand_id && (
                    <div className="text-xs text-green-400 mt-1">✓ Matched existing brand</div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Category
                  </label>
                  <input
                    type="text"
                    value={parsedData.category || ''}
                    readOnly
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  />
                  {parsedData.category_id && (
                    <div className="text-xs text-green-400 mt-1">✓ Auto-detected</div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Variant
                  </label>
                  <input
                    type="text"
                    value={parsedData.variant || ''}
                    onChange={(e) => setParsedData({ ...parsedData, variant: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Quantity
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={parsedData.quantity || ''}
                    onChange={(e) =>
                      setParsedData({ ...parsedData, quantity: parseFloat(e.target.value) || undefined })
                    }
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Unit
                  </label>
                  <select
                    value={parsedData.unit || ''}
                    onChange={(e) => setParsedData({ ...parsedData, unit: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="">Select unit</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="g">Gram (g)</option>
                    <option value="l">Liter (L)</option>
                    <option value="ml">Milliliter (ml)</option>
                    <option value="pcs">Pieces</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-700 pt-4">
                <h3 className="text-lg font-semibold text-white mb-4">Pricing & Stock</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Cost Price (£)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={costPrice}
                      onChange={(e) => setCostPrice(parseFloat(e.target.value) || 0)}
                      className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Selling Price (£)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(parseFloat(e.target.value) || 0)}
                      className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Stock Quantity
                    </label>
                    <input
                      type="number"
                      value={stockQuantity}
                      onChange={(e) => setStockQuantity(parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                    />
                  </div>
                </div>
              </div>

              {parsedData.seo_data && (
                <div className="border-t border-slate-700 pt-4">
                  <h3 className="text-lg font-semibold text-white mb-4">Generated SEO</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">SEO Title</label>
                      <div className="px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-200">
                        {parsedData.seo_data.seo_title}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Slug</label>
                      <div className="px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-200 font-mono">
                        {parsedData.seo_data.slug}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Keywords</label>
                      <div className="flex flex-wrap gap-2">
                        {parsedData.seo_data.keywords.map((keyword, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded text-xs"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleCreate}
                  disabled={creating}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-medium hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 transition-all"
                >
                  {creating ? 'Creating Product...' : 'Create Product'}
                </button>
                <button
                  onClick={onClose}
                  className="px-6 py-3 bg-slate-700 text-white rounded-lg font-medium hover:bg-slate-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
