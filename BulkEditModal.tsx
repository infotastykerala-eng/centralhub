'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

interface BulkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedProductIds: string[];
  onSuccess: () => void;
  mode: 'edit' | 'delete' | 'assign' | 'visibility';
  storeId?: string;
}

export default function BulkEditModal({
  isOpen,
  onClose,
  selectedProductIds,
  onSuccess,
  mode,
  storeId,
}: BulkEditModalProps) {
  const [loading, setLoading] = useState(false);
  const [stores, setStores] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);

  // Form fields for bulk edit
  const [editFields, setEditFields] = useState({
    price: '',
    cost_price: '',
    stock: '',
    is_active: '',
    category_id: '',
    brand_id: '',
    tags: '',
  });

  // Store assignment fields
  const [storeFields, setStoreFields] = useState({
    selectedStores: [] as string[],
    storePrice: '',
    storeStock: '',
    is_visible: true,
    is_featured: false,
  });

  useEffect(() => {
    if (isOpen) {
      fetchMetadata();
    }
  }, [isOpen]);

  const fetchMetadata = async () => {
    try {
      const [storesRes, categoriesRes, brandsRes] = await Promise.all([
        supabase.from('stores').select('id, name').order('name'),
        supabase.from('categories').select('id, name').order('name'),
        supabase.from('brands').select('id, name').order('name'),
      ]);

      if (storesRes.data) setStores(storesRes.data);
      if (categoriesRes.data) setCategories(categoriesRes.data);
      if (brandsRes.data) setBrands(brandsRes.data);
    } catch (error) {
      console.error('Error fetching metadata:', error);
    }
  };

  const handleBulkEdit = async () => {
    if (selectedProductIds.length === 0) return;

    setLoading(true);
    try {
      const updates: any = {};

      // Only include fields that have values
      if (editFields.price) updates.price = parseFloat(editFields.price);
      if (editFields.cost_price) updates.cost_price = parseFloat(editFields.cost_price);
      if (editFields.stock) updates.stock = parseInt(editFields.stock);
      if (editFields.is_active !== '') updates.is_active = editFields.is_active === 'true';
      if (editFields.category_id) updates.category_id = editFields.category_id;
      if (editFields.brand_id) updates.brand_id = editFields.brand_id;
      if (editFields.tags) updates.tags = editFields.tags.split(',').map(t => t.trim());

      if (Object.keys(updates).length > 0) {
        const { error } = await supabase
          .from('products')
          .update(updates)
          .in('id', selectedProductIds);

        if (error) throw error;
      }

      // Log bulk operation
      await supabase.from('bulk_operations_log').insert({
        operation_type: 'bulk_edit',
        entity_type: 'product',
        affected_count: selectedProductIds.length,
        metadata: { updates, product_ids: selectedProductIds },
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error in bulk edit:', error);
      alert('Failed to update products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedProductIds.length === 0) return;

    const confirmed = confirm(
      `Are you sure you want to delete ${selectedProductIds.length} product(s)? This action cannot be undone.`
    );

    if (!confirmed) return;

    setLoading(true);
    try {
      // Soft delete
      const { error } = await supabase
        .from('products')
        .update({ is_deleted: true, deleted_at: new Date().toISOString() })
        .in('id', selectedProductIds);

      if (error) throw error;

      // Log bulk operation
      await supabase.from('bulk_operations_log').insert({
        operation_type: 'bulk_delete',
        entity_type: 'product',
        affected_count: selectedProductIds.length,
        metadata: { product_ids: selectedProductIds },
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error in bulk delete:', error);
      alert('Failed to delete products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkStoreAssign = async () => {
    if (selectedProductIds.length === 0 || storeFields.selectedStores.length === 0) {
      alert('Please select at least one store');
      return;
    }

    setLoading(true);
    try {
      const assignments = [];

      for (const productId of selectedProductIds) {
        for (const storeId of storeFields.selectedStores) {
          assignments.push({
            product_id: productId,
            store_id: storeId,
            price: storeFields.storePrice ? parseFloat(storeFields.storePrice) : null,
            stock: storeFields.storeStock ? parseInt(storeFields.storeStock) : null,
            is_visible: storeFields.is_visible,
            is_featured: storeFields.is_featured,
          });
        }
      }

      const { error } = await supabase
        .from('store_products')
        .upsert(assignments, { onConflict: 'product_id,store_id' });

      if (error) throw error;

      // Log bulk operation
      await supabase.from('bulk_operations_log').insert({
        operation_type: 'bulk_store_assign',
        entity_type: 'product',
        affected_count: selectedProductIds.length,
        metadata: {
          product_ids: selectedProductIds,
          store_ids: storeFields.selectedStores,
        },
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error in bulk store assign:', error);
      alert('Failed to assign products to stores. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkVisibilityChange = async () => {
    if (selectedProductIds.length === 0) return;

    setLoading(true);
    try {
      if (storeId) {
        // Update visibility for specific store
        const { error } = await supabase
          .from('store_products')
          .update({
            is_visible: storeFields.is_visible,
            is_featured: storeFields.is_featured,
          })
          .in('product_id', selectedProductIds)
          .eq('store_id', storeId);

        if (error) throw error;
      } else if (storeFields.selectedStores.length > 0) {
        // Update visibility for selected stores
        for (const store of storeFields.selectedStores) {
          await supabase
            .from('store_products')
            .update({
              is_visible: storeFields.is_visible,
              is_featured: storeFields.is_featured,
            })
            .in('product_id', selectedProductIds)
            .eq('store_id', store);
        }
      }

      // Log bulk operation
      await supabase.from('bulk_operations_log').insert({
        operation_type: 'bulk_visibility_change',
        entity_type: 'product',
        affected_count: selectedProductIds.length,
        metadata: {
          product_ids: selectedProductIds,
          visibility: storeFields.is_visible,
          featured: storeFields.is_featured,
        },
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error in bulk visibility change:', error);
      alert('Failed to update visibility. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    switch (mode) {
      case 'edit':
        await handleBulkEdit();
        break;
      case 'delete':
        await handleBulkDelete();
        break;
      case 'assign':
        await handleBulkStoreAssign();
        break;
      case 'visibility':
        await handleBulkVisibilityChange();
        break;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              {mode === 'edit' && `Bulk Edit ${selectedProductIds.length} Products`}
              {mode === 'delete' && `Delete ${selectedProductIds.length} Products`}
              {mode === 'assign' && `Assign ${selectedProductIds.length} Products to Stores`}
              {mode === 'visibility' && `Change Visibility for ${selectedProductIds.length} Products`}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
              disabled={loading}
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {mode === 'edit' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 mb-4">
                Leave fields empty to keep existing values. Only filled fields will be updated.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editFields.price}
                    onChange={(e) => setEditFields({ ...editFields, price: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Leave empty to skip"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cost Price
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editFields.cost_price}
                    onChange={(e) => setEditFields({ ...editFields, cost_price: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Leave empty to skip"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Stock
                  </label>
                  <input
                    type="number"
                    value={editFields.stock}
                    onChange={(e) => setEditFields({ ...editFields, stock: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Leave empty to skip"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={editFields.is_active}
                    onChange={(e) => setEditFields({ ...editFields, is_active: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Don&apos;t change</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={editFields.category_id}
                    onChange={(e) => setEditFields({ ...editFields, category_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Don&apos;t change</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Brand
                  </label>
                  <select
                    value={editFields.brand_id}
                    onChange={(e) => setEditFields({ ...editFields, brand_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Don&apos;t change</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id}>{brand.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={editFields.tags}
                  onChange={(e) => setEditFields({ ...editFields, tags: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., organic, sale, featured"
                />
              </div>
            </div>
          )}

          {mode === 'delete' && (
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start">
                  <svg className="w-6 h-6 text-red-600 mr-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <div>
                    <h3 className="text-sm font-medium text-red-800 mb-1">Warning: Bulk Delete</h3>
                    <p className="text-sm text-red-700">
                      You are about to delete {selectedProductIds.length} product(s). This will soft-delete the products (they can be restored later). Are you sure you want to continue?
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {mode === 'assign' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Stores *
                </label>
                <div className="border border-gray-300 rounded-lg p-3 max-h-48 overflow-y-auto">
                  {stores.map((store) => (
                    <label key={store.id} className="flex items-center py-2 hover:bg-gray-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={storeFields.selectedStores.includes(store.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setStoreFields({
                              ...storeFields,
                              selectedStores: [...storeFields.selectedStores, store.id],
                            });
                          } else {
                            setStoreFields({
                              ...storeFields,
                              selectedStores: storeFields.selectedStores.filter(id => id !== store.id),
                            });
                          }
                        }}
                        className="mr-3"
                      />
                      <span className="text-sm text-gray-700">{store.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Store Price (optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={storeFields.storePrice}
                    onChange={(e) => setStoreFields({ ...storeFields, storePrice: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Leave empty for default"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Store Stock (optional)
                  </label>
                  <input
                    type="number"
                    value={storeFields.storeStock}
                    onChange={(e) => setStoreFields({ ...storeFields, storeStock: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Leave empty for default"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-6">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={storeFields.is_visible}
                    onChange={(e) => setStoreFields({ ...storeFields, is_visible: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">Visible in store</span>
                </label>

                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={storeFields.is_featured}
                    onChange={(e) => setStoreFields({ ...storeFields, is_featured: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">Featured</span>
                </label>
              </div>
            </div>
          )}

          {mode === 'visibility' && (
            <div className="space-y-4">
              {!storeId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Stores
                  </label>
                  <div className="border border-gray-300 rounded-lg p-3 max-h-48 overflow-y-auto">
                    {stores.map((store) => (
                      <label key={store.id} className="flex items-center py-2 hover:bg-gray-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={storeFields.selectedStores.includes(store.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setStoreFields({
                                ...storeFields,
                                selectedStores: [...storeFields.selectedStores, store.id],
                              });
                            } else {
                              setStoreFields({
                                ...storeFields,
                                selectedStores: storeFields.selectedStores.filter(id => id !== store.id),
                              });
                            }
                          }}
                          className="mr-3"
                        />
                        <span className="text-sm text-gray-700">{store.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-6 bg-gray-50 p-4 rounded-lg">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={storeFields.is_visible}
                    onChange={(e) => setStoreFields({ ...storeFields, is_visible: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm font-medium text-gray-700">Visible in store</span>
                </label>

                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={storeFields.is_featured}
                    onChange={(e) => setStoreFields({ ...storeFields, is_featured: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm font-medium text-gray-700">Featured product</span>
                </label>
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-4 py-2 text-sm font-medium text-white rounded-lg disabled:opacity-50 ${
                mode === 'delete'
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {loading ? 'Processing...' : mode === 'delete' ? 'Delete Products' : 'Apply Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
