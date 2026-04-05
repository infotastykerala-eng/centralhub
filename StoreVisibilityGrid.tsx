'use client';

import { useState, useEffect } from 'react';
import { StoreService } from '@/lib/services/storeService';
import { StoreVisibilityService, ProductVisibility } from '@/lib/services/storeVisibilityService';
import { ProductService } from '@/lib/services/productService';
import { Store } from '@/lib/types';
import { designTokens } from '@/lib/design-system';

interface StoreVisibilityGridProps {
  selectedProductIds?: string[];
  onSelectionChange?: (productIds: string[]) => void;
}

export default function StoreVisibilityGrid({
  selectedProductIds = [],
  onSelectionChange,
}: StoreVisibilityGridProps) {
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [visibilityMap, setVisibilityMap] = useState<Map<string, Map<string, boolean>>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStore, setFilterStore] = useState<string>('all');
  const [showHiddenOnly, setShowHiddenOnly] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    const [storesData, productsData] = await Promise.all([
      StoreService.getAllStores(),
      ProductService.getAllProducts(),
    ]);

    setStores(storesData);
    setProducts(productsData);

    const newVisibilityMap = new Map<string, Map<string, boolean>>();

    for (const store of storesData) {
      const storeProducts = await StoreVisibilityService.getProductsForStore(store.id);
      const productVisibilityMap = new Map<string, boolean>();

      storeProducts.forEach(sp => {
        productVisibilityMap.set(sp.product_id, sp.is_visible);
      });

      newVisibilityMap.set(store.id, productVisibilityMap);
    }

    setVisibilityMap(newVisibilityMap);
    setIsLoading(false);
  };

  const toggleVisibility = async (productId: string, storeId: string) => {
    const currentValue = getVisibility(productId, storeId);
    const newValue = !currentValue;

    setIsSaving(true);
    const success = await StoreVisibilityService.toggleProductVisibility(productId, storeId, newValue);

    if (success) {
      const newMap = new Map(visibilityMap);
      const storeMap = newMap.get(storeId) || new Map();
      storeMap.set(productId, newValue);
      newMap.set(storeId, storeMap);
      setVisibilityMap(newMap);
    }

    setIsSaving(false);
  };

  const getVisibility = (productId: string, storeId: string): boolean => {
    const storeMap = visibilityMap.get(storeId);
    if (!storeMap) return true;
    const value = storeMap.get(productId);
    return value !== undefined ? value : true;
  };

  const toggleProductSelection = (productId: string) => {
    if (!onSelectionChange) return;

    const newSelection = selectedProductIds.includes(productId)
      ? selectedProductIds.filter(id => id !== productId)
      : [...selectedProductIds, productId];

    onSelectionChange(newSelection);
  };

  const selectAll = () => {
    if (!onSelectionChange) return;
    onSelectionChange(filteredProducts.map(p => p.id));
  };

  const deselectAll = () => {
    if (!onSelectionChange) return;
    onSelectionChange([]);
  };

  const filteredProducts = products.filter(product => {
    if (searchQuery && !product.name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    if (filterStore !== 'all') {
      const isVisible = getVisibility(product.id, filterStore);
      if (showHiddenOnly && isVisible) return false;
      if (!showHiddenOnly && !isVisible) return false;
    }

    return true;
  });

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className={`${designTokens.typography.body} mt-4`}>Loading visibility data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 flex-wrap">
        <input
          type="text"
          placeholder="Search products..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 min-w-[200px] px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <select
          value={filterStore}
          onChange={(e) => setFilterStore(e.target.value)}
          className="px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Stores</option>
          {stores.map(store => (
            <option key={store.id} value={store.id}>{store.name}</option>
          ))}
        </select>

        <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showHiddenOnly}
            onChange={(e) => setShowHiddenOnly(e.target.checked)}
            className="w-4 h-4 rounded border-slate-600 text-blue-500 focus:ring-blue-500"
          />
          Show hidden only
        </label>

        {onSelectionChange && (
          <div className="flex items-center gap-2">
            <button
              onClick={selectAll}
              className="px-3 py-1.5 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500/20 transition-all text-sm"
            >
              Select All
            </button>
            <button
              onClick={deselectAll}
              className="px-3 py-1.5 bg-slate-700/50 text-slate-300 rounded-lg hover:bg-slate-700 transition-all text-sm"
            >
              Deselect All
            </button>
          </div>
        )}
      </div>

      <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800">
                {onSelectionChange && (
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider sticky left-0 bg-slate-900/95 z-10">
                    <input
                      type="checkbox"
                      checked={selectedProductIds.length === filteredProducts.length && filteredProducts.length > 0}
                      onChange={(e) => e.target.checked ? selectAll() : deselectAll()}
                      className="w-4 h-4 rounded border-slate-600 text-blue-500 focus:ring-blue-500"
                    />
                  </th>
                )}
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider sticky left-0 bg-slate-900/95 z-10 min-w-[200px]">
                  Product
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                  SKU
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                  Price
                </th>
                {stores.map(store => (
                  <th
                    key={store.id}
                    className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase tracking-wider"
                  >
                    <div className="flex items-center justify-center gap-2">
                      <div
                        className="w-6 h-6 rounded-lg flex items-center justify-center text-sm"
                        style={{ backgroundColor: '#3B82F6' }}
                      >
                        🏪
                      </div>
                      <span>{store.name}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={stores.length + (onSelectionChange ? 4 : 3)} className="px-4 py-8 text-center text-slate-400">
                    No products found
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product, idx) => (
                  <tr
                    key={product.id}
                    className={`border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors ${
                      idx % 2 === 0 ? 'bg-slate-900/20' : 'bg-slate-900/40'
                    }`}
                  >
                    {onSelectionChange && (
                      <td className="px-4 py-3 sticky left-0 bg-slate-900/95 z-10">
                        <input
                          type="checkbox"
                          checked={selectedProductIds.includes(product.id)}
                          onChange={() => toggleProductSelection(product.id)}
                          className="w-4 h-4 rounded border-slate-600 text-blue-500 focus:ring-blue-500"
                        />
                      </td>
                    )}
                    <td className="px-4 py-3 sticky left-0 bg-slate-900/95 z-10">
                      <div className="font-medium text-slate-100">{product.name}</div>
                      {product.category && (
                        <div className="text-xs text-slate-500 mt-1">{product.category}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-300 text-sm">{product.sku || '-'}</td>
                    <td className="px-4 py-3 text-slate-300 text-sm">${product.price?.toFixed(2) || '0.00'}</td>
                    {stores.map(store => {
                      const isVisible = getVisibility(product.id, store.id);
                      return (
                        <td key={store.id} className="px-4 py-3 text-center">
                          <button
                            onClick={() => toggleVisibility(product.id, store.id)}
                            disabled={isSaving}
                            className={`relative w-12 h-6 rounded-full transition-all ${
                              isVisible ? 'bg-emerald-500' : 'bg-slate-700'
                            } ${isSaving ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                            title={isVisible ? 'Visible' : 'Hidden'}
                          >
                            <div
                              className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                                isVisible ? 'right-1' : 'left-1'
                              }`}
                            />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-400">
        <div>
          Showing {filteredProducts.length} of {products.length} products
        </div>
        {selectedProductIds.length > 0 && (
          <div className="text-blue-400">
            {selectedProductIds.length} product{selectedProductIds.length !== 1 ? 's' : ''} selected
          </div>
        )}
      </div>
    </div>
  );
}
