'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useStore } from '@/lib/store/useStore';
import { ProductService } from '@/lib/services/productService';
import { InventoryService } from '@/lib/services/inventoryService';
import { ResolvedProduct, CentralInventory } from '@/lib/types';
import { StockMaskingUtils } from '@/lib/utils/stockMasking';
import StoreBadge from './StoreBadge';
import MobileProductCard from './MobileProductCard';
import { boostService } from '@/lib/services/boostService';
import { useDebounce } from '@/lib/hooks/useDebounce';

interface ProductsTableProps {
  onEditProduct: (product: ResolvedProduct) => void;
}

export default function ProductsTable({ onEditProduct }: ProductsTableProps) {
  const {
    selectedStore,
    selectedProductIds,
    toggleProductSelection,
    selectAllProducts,
    clearProductSelection
  } = useStore();
  const [products, setProducts] = useState<ResolvedProduct[]>([]);
  const [inventory, setInventory] = useState<Map<string, CentralInventory>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showBulkActions, setShowBulkActions] = useState(false);

  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const loadProducts = useCallback(async () => {
    if (!selectedStore) return;

    setIsLoading(true);
    const [productsData, inventoryData] = await Promise.all([
      ProductService.getProductsForStore(selectedStore.id),
      InventoryService.getAllInventory(),
    ]);

    setProducts(productsData);

    const inventoryMap = new Map<string, CentralInventory>();
    inventoryData.forEach((item) => {
      inventoryMap.set(item.product_id, {
        product_id: item.product_id,
        stock_quantity: item.stock_quantity,
        reserved_quantity: item.reserved_quantity,
        low_stock_threshold: item.low_stock_threshold,
        updated_at: item.updated_at,
      });
    });
    setInventory(inventoryMap);

    setIsLoading(false);
  }, [selectedStore]);

  useEffect(() => {
    if (selectedStore) {
      loadProducts();
      clearProductSelection();
    }
  }, [selectedStore, loadProducts, clearProductSelection]);

  const getStockBadge = useCallback((productId: string) => {
    const inv = inventory.get(productId);
    if (!inv) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-[#8B949E]/15 text-[#8B949E] border border-[#8B949E]/30">
          No Stock Data
        </span>
      );
    }

    const available = inv.stock_quantity - inv.reserved_quantity;
    const maxDisplayStock = selectedStore?.max_display_stock || 5;
    const stockInfo = StockMaskingUtils.getStockDisplayInfo(available, maxDisplayStock);
    const displayStock = stockInfo.displayStock || 0;

    if (available <= 0) {
      return (
        <div className="space-y-1">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-[#F85149]/15 text-[#F85149] border border-[#F85149]/30">
            Out of Stock
          </span>
        </div>
      );
    } else if (available <= inv.low_stock_threshold) {
      return (
        <div className="space-y-1">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-[#FFC107]/15 text-[#FFC107] border border-[#FFC107]/30">
            Low Stock ({displayStock})
          </span>
          {stockInfo.isMasked && (
            <div className="text-xs text-[#8B949E] mt-0.5">
              Central: {available}
            </div>
          )}
        </div>
      );
    } else {
      return (
        <div className="space-y-1">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-[#2EA043]/15 text-[#2EA043] border border-[#2EA043]/30">
            In Stock ({displayStock})
          </span>
          {stockInfo.isMasked && (
            <div className="text-xs text-[#8B949E] mt-0.5">
              Central: {available}
            </div>
          )}
        </div>
      );
    }
  }, [selectedStore]);

  const filteredProducts = useMemo(() => {
    if (!debouncedSearchQuery) return products;
    const query = debouncedSearchQuery.toLowerCase();
    return products.filter((product) =>
      product.name.toLowerCase().includes(query) ||
      product.sku?.toLowerCase().includes(query) ||
      product.description?.toLowerCase().includes(query)
    );
  }, [products, debouncedSearchQuery]);

  const formatPrice = useCallback((price: number) => {
    return `£${Number(price).toFixed(2)}`;
  }, []);

  const handleSelectAll = useCallback(() => {
    if (selectedProductIds.length === filteredProducts.length) {
      clearProductSelection();
    } else {
      selectAllProducts(filteredProducts.map((p) => p.id));
    }
  }, [selectedProductIds.length, filteredProducts, clearProductSelection, selectAllProducts]);

  const handleBulkPriceOverride = async () => {
    const percentage = prompt('Enter price adjustment percentage (e.g., 10 for +10%, -5 for -5%):');
    if (!percentage || !selectedStore) return;

    const percentValue = parseFloat(percentage);
    if (isNaN(percentValue)) {
      alert('Invalid percentage value');
      return;
    }

    try {
      await ProductService.bulkApplyPriceOverride(
        selectedProductIds,
        selectedStore.id,
        percentValue
      );
      await loadProducts();
      clearProductSelection();
      setShowBulkActions(false);
      alert('Bulk price override applied successfully');
    } catch (error) {
      alert('Failed to apply bulk price override');
    }
  };

  const handleBulkActivate = async () => {
    if (!selectedStore) return;

    try {
      await ProductService.bulkUpdateStatus(selectedProductIds, selectedStore.id, true);
      await loadProducts();
      clearProductSelection();
      setShowBulkActions(false);
      alert('Products activated successfully');
    } catch (error) {
      alert('Failed to activate products');
    }
  };

  const handleBulkDeactivate = async () => {
    if (!selectedStore) return;

    try {
      await ProductService.bulkUpdateStatus(selectedProductIds, selectedStore.id, false);
      await loadProducts();
      clearProductSelection();
      setShowBulkActions(false);
      alert('Products deactivated successfully');
    } catch (error) {
      alert('Failed to deactivate products');
    }
  };

  const handleQuickBoost = async (productId: string, boostScore: number) => {
    if (!selectedStore) return;

    const success = await boostService.quickBoost(productId, selectedStore.id, boostScore, 24);

    if (success) {
      alert(`Product boosted by ${boostScore} points for 24 hours!`);
    } else {
      alert('Failed to boost product');
    }
  };

  if (!selectedStore) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-[#8B949E]">Please select a store to view products</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-[#C9D1D9] mt-4">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1">
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 px-4 py-2.5 bg-[#0D1117] border border-[#30363D] rounded-lg text-white placeholder-[#8B949E] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
          />
          <StoreBadge store={selectedStore} size="md" />
        </div>

        {selectedProductIds.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-[#C9D1D9]">
              {selectedProductIds.length} selected
            </span>
            <button
              onClick={() => setShowBulkActions(!showBulkActions)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              Bulk Actions
            </button>
          </div>
        )}
      </div>

      {showBulkActions && selectedProductIds.length > 0 && (
        <div className="mb-4 p-4 bg-[#1C2128] border border-[#30363D] rounded-xl">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-white">
              Bulk Actions for {selectedProductIds.length} products:
            </span>
            <button
              onClick={handleBulkPriceOverride}
              className="px-3 py-1.5 bg-[#161B22] border border-[#30363D] text-[#58A6FF] rounded-lg text-sm font-medium hover:bg-[#21262D] transition-colors"
            >
              Apply Price Override
            </button>
            <button
              onClick={handleBulkActivate}
              className="px-3 py-1.5 bg-[#161B22] border border-[#30363D] text-[#2EA043] rounded-lg text-sm font-medium hover:bg-[#21262D] transition-colors"
            >
              Activate
            </button>
            <button
              onClick={handleBulkDeactivate}
              className="px-3 py-1.5 bg-[#161B22] border border-[#30363D] text-[#F85149] rounded-lg text-sm font-medium hover:bg-[#21262D] transition-colors"
            >
              Deactivate
            </button>
            <button
              onClick={() => {
                clearProductSelection();
                setShowBulkActions(false);
              }}
              className="ml-auto px-3 py-1.5 text-[#8B949E] text-sm hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-500">No products found</p>
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filteredProducts.map((product) => {
              const inv = inventory.get(product.id);
              const available = inv ? inv.stock_quantity - inv.reserved_quantity : 0;
              const maxDisplayStock = selectedStore?.max_display_stock || 5;
              const stockInfo = StockMaskingUtils.getStockDisplayInfo(available, maxDisplayStock);
              const displayStock = stockInfo.displayStock || 0;

              return (
                <MobileProductCard
                  key={product.id}
                  product={{
                    ...product,
                    stock: displayStock,
                  }}
                  onEdit={onEditProduct}
                />
              );
            })}
          </div>

          <div className="hidden md:block bg-[#161B22] rounded-lg border border-[#30363D] overflow-hidden">
            <table className="w-full">
              <thead className="bg-[#0D1117] border-b border-[#30363D]">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedProductIds.length === filteredProducts.length}
                      onChange={handleSelectAll}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#C9D1D9] uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#C9D1D9] uppercase tracking-wider">
                    Base Price
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#C9D1D9] uppercase tracking-wider">
                    Override Price
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#C9D1D9] uppercase tracking-wider">
                    Final Price
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#C9D1D9] uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#C9D1D9] uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-[#C9D1D9] uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30363D]">
                {filteredProducts.map((product) => {
                  const isSelected = selectedProductIds.includes(product.id);
                  const hasOverrides =
                    product.has_name_override ||
                    product.has_price_override ||
                    product.has_description_override ||
                    product.has_image_override;

                  return (
                    <tr
                      key={product.id}
                      className={`border-b border-[#30363D] hover:bg-[#21262D] transition-all duration-150 ${isSelected ? 'bg-[#1C2128]' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleProductSelection(product.id)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-[#0D1117] rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0 border border-[#30363D]">
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-[#8B949E] text-xl">📦</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-white truncate flex items-center gap-2">
                              <span title={product.has_name_override ? `Base name: ${product.base_name}` : ''}>
                                {product.name}
                              </span>
                              {hasOverrides && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#58A6FF]/15 text-[#58A6FF] border border-[#58A6FF]/30">
                                  Overridden
                                </span>
                              )}
                            </p>
                            {product.sku && (
                              <p className="text-xs text-[#8B949E] font-mono mt-0.5">
                                SKU: {product.sku}
                              </p>
                            )}
                            <p className="text-sm text-[#8B949E] truncate mt-0.5">
                              {product.description || 'No description'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className={`text-sm ${product.is_price_overridden ? 'text-[#8B949E] line-through' : 'text-[#C9D1D9] font-semibold'}`}>
                          {formatPrice(product.base_price)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {product.override_price !== null ? (
                          <p className="text-sm font-semibold text-[#58A6FF]">
                            {formatPrice(product.override_price)}
                          </p>
                        ) : (
                          <span className="text-sm text-[#8B949E]">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-sm font-bold text-white">
                            {formatPrice(product.final_price)}
                          </p>
                          {product.has_price_override && (
                            <div className="mt-1 space-y-0.5">
                              <p className="text-xs text-[#8B949E]">
                                Base: {formatPrice(product.base_price)}
                              </p>
                              <div className="flex items-center gap-1">
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-[#2EA043]/15 text-[#2EA043] border border-[#2EA043]/30">
                                  Override Active
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${
                            product.is_active
                              ? 'bg-[#2EA043]/15 text-[#2EA043] border-[#2EA043]/30'
                              : 'bg-[#F85149]/15 text-[#F85149] border-[#F85149]/30'
                          }`}
                        >
                          {product.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {getStockBadge(product.id)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            onClick={() => handleQuickBoost(product.id, 20)}
                            className="px-2 py-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 rounded text-xs font-medium"
                            title="Boost +20 for 24h"
                          >
                            ⚡+20
                          </button>
                          <button
                            onClick={() => handleQuickBoost(product.id, 50)}
                            className="px-2 py-1 bg-orange-100 hover:bg-orange-200 text-orange-700 rounded text-xs font-medium"
                            title="Boost +50 for 24h"
                          >
                            🚀+50
                          </button>
                          <button
                            onClick={() => handleQuickBoost(product.id, 100)}
                            className="px-2 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded text-xs font-medium"
                            title="Boost +100 for 24h"
                          >
                            🔥+100
                          </button>
                          <button
                            onClick={() => onEditProduct(product)}
                            className="text-blue-600 hover:text-blue-800 font-medium text-sm ml-2"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
