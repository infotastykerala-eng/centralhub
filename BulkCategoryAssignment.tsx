'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { StoreService } from '@/lib/services/storeService';
import { ProductAssignmentService } from '@/lib/services/productAssignmentService';
import { Store } from '@/lib/types';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Badge,
  SectionHeader,
  designTokens,
  getInputClasses,
} from '@/lib/design-system';

interface Category {
  id: string;
  name: string;
  product_count?: number;
}

export default function BulkCategoryAssignment() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedStores, setSelectedStores] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [categoryAssignments, setCategoryAssignments] = useState<Map<string, string[]>>(new Map());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);

    const [storesData, categoriesData] = await Promise.all([
      StoreService.getAllStores(),
      loadCategories(),
    ]);

    setStores(storesData);
    setCategories(categoriesData);

    const assignments = new Map<string, string[]>();
    for (const store of storesData) {
      const categoryAssignments = await ProductAssignmentService.getCategoryAssignmentsForStore(store.id);
      assignments.set(store.id, categoryAssignments.map(c => c.category_id));
    }
    setCategoryAssignments(assignments);

    setIsLoading(false);
  };

  const loadCategories = async (): Promise<Category[]> => {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name')
      .order('name');

    if (error) {
      console.error('Error loading categories:', error);
      return [];
    }

    const categoriesWithCount = await Promise.all(
      (data || []).map(async (cat) => {
        const { count } = await supabase
          .from('products')
          .select('*', { count: 'exact', head: true })
          .eq('category_id', cat.id);

        return {
          ...cat,
          product_count: count || 0,
        };
      })
    );

    return categoriesWithCount;
  };

  const handleAssign = async () => {
    if (!selectedCategory || selectedStores.length === 0) return;

    setIsSaving(true);
    const success = await ProductAssignmentService.assignCategoriesToStores(
      [selectedCategory],
      selectedStores
    );

    if (success) {
      await loadData();
      setSelectedCategory('');
      setSelectedStores([]);
    }
    setIsSaving(false);
  };

  const handleUnassign = async (categoryId: string, storeId: string) => {
    setIsSaving(true);
    const success = await ProductAssignmentService.unassignCategoryFromStore(categoryId, storeId);
    if (success) {
      await loadData();
    }
    setIsSaving(false);
  };

  const toggleStoreSelection = (storeId: string) => {
    setSelectedStores(prev =>
      prev.includes(storeId)
        ? prev.filter(id => id !== storeId)
        : [...prev, storeId]
    );
  };

  const selectedCategoryData = categories.find(c => c.id === selectedCategory);

  return (
    <div className={designTokens.spacing.section}>
      <Card>
        <CardHeader>
          <SectionHeader
            title="Bulk Category Assignment"
            subtitle="Assign entire categories to stores. All products in the category will be visible."
            icon="📁"
          />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <p className={`${designTokens.typography.body} mt-4`}>Loading...</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className={`block ${designTokens.typography.label} mb-2`}>
                    Select Category
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className={getInputClasses()}
                  >
                    <option value="">Choose a category...</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} ({cat.product_count} products)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block ${designTokens.typography.label} mb-2`}>
                    Select Stores ({selectedStores.length} selected)
                  </label>
                  <div className="space-y-2 max-h-48 overflow-y-auto p-3 bg-slate-800/30 rounded-xl">
                    {stores.map(store => (
                      <label key={store.id} className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedStores.includes(store.id)}
                          onChange={() => toggleStoreSelection(store.id)}
                          className="w-4 h-4 rounded border-slate-600 text-blue-500 focus:ring-blue-500"
                        />
                        <span className={designTokens.typography.body}>{store.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {selectedCategoryData && selectedStores.length > 0 && (
                <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                  <p className={designTokens.typography.body}>
                    📊 <strong>{selectedCategoryData.product_count} products</strong> from{' '}
                    <strong>{selectedCategoryData.name}</strong> will be assigned to{' '}
                    <strong>{selectedStores.length} store(s)</strong>
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  variant="primary"
                  onClick={handleAssign}
                  disabled={!selectedCategory || selectedStores.length === 0 || isSaving}
                >
                  {isSaving ? 'Assigning...' : 'Assign Category to Stores'}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current Category Assignments</CardTitle>
          <CardDescription>View and manage existing category assignments</CardDescription>
        </CardHeader>
        <CardContent>
          {stores.length === 0 ? (
            <p className={designTokens.typography.body}>No stores available</p>
          ) : (
            <div className="space-y-4">
              {stores.map(store => {
                const assignedCategories = categoryAssignments.get(store.id) || [];
                const assignedCategoryNames = assignedCategories
                  .map(catId => categories.find(c => c.id === catId)?.name)
                  .filter(Boolean);

                return (
                  <div
                    key={store.id}
                    className={`p-4 ${designTokens.borderRadius.button} border ${designTokens.colors.border.default}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 ${designTokens.borderRadius.button} flex items-center justify-center text-lg`}
                          style={{ backgroundColor: '#3B82F6' }}
                        >
                          🏪
                        </div>
                        <div>
                          <h4 className={`${designTokens.typography.cardTitle} text-sm`}>
                            {store.name}
                          </h4>
                          <p className={`${designTokens.typography.body} text-xs`}>
                            {assignedCategories.length} categories assigned
                          </p>
                        </div>
                      </div>
                    </div>

                    {assignedCategories.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {assignedCategories.map(catId => {
                          const category = categories.find(c => c.id === catId);
                          return (
                            <div
                              key={catId}
                              className="flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-lg"
                            >
                              <span className={`text-xs ${designTokens.colors.text.primary}`}>
                                {category?.name || 'Unknown'}
                              </span>
                              <button
                                onClick={() => handleUnassign(catId, store.id)}
                                disabled={isSaving}
                                className="text-red-400 hover:text-red-300"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className={`${designTokens.typography.body} text-xs`}>
                        No categories assigned
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
