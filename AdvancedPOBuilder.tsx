'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { supplierMappingService } from '@/lib/services/suppliers/supplierMappingService';
import { supplierComparisonService } from '@/lib/services/suppliers/supplierComparisonService';

interface PODraftItem {
  product_id: string;
  product_name?: string;
  quantity: number;
  unit_cost: number;
  backorder_quantity?: number;
  reason?: string;
  supplier_product_name?: string;
  has_mapping?: boolean;
  has_better_alternative?: boolean;
}

interface PODraft {
  id: string;
  supplier_id: string;
  supplier_name: string;
  supplier_code: string;
  draft_items: PODraftItem[];
  recommended_items?: any[];
  skipped_items?: any[];
  total_amount: number;
  estimated_delivery_date: string;
  delivery_date: string;
  trigger_reason: string;
  merged_trigger_ids?: string[];
}

interface AdvancedPOBuilderProps {
  drafts: any[];
  onCreatePOs: () => void;
  onClose: () => void;
}

export default function AdvancedPOBuilder({ drafts, onCreatePOs, onClose }: AdvancedPOBuilderProps) {
  const [enhancedDrafts, setEnhancedDrafts] = useState<PODraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAddOns, setSelectedAddOns] = useState<Record<string, string[]>>({});
  const [expandedDrafts, setExpandedDrafts] = useState<Set<string>>(new Set());

  useEffect(() => {
    enhanceDrafts();
  }, [drafts]);

  const enhanceDrafts = async () => {
    setLoading(true);

    const enhanced = await Promise.all(
      drafts.map(async (draft) => {
        const supplier = draft.supplier || {};
        const items = draft.draft_items || [];

        const enhancedItems = await Promise.all(
          items.map(async (item: any) => {
            const { data: product } = await supabase
              .from('products')
              .select('name')
              .eq('id', item.product_id)
              .maybeSingle();

            const mapping = await supplierMappingService.getMapping(
              item.product_id,
              draft.supplier_id
            );

            const comparison = await supplierComparisonService.compareSuppliers(
              item.product_id,
              draft.supplier_id
            );

            return {
              ...item,
              product_name: product?.name || 'Unknown Product',
              supplier_product_name: mapping?.supplier_product_name,
              has_mapping: !!mapping,
              has_better_alternative: !!comparison?.best_alternative,
              comparison,
            };
          })
        );

        return {
          id: draft.id,
          supplier_id: draft.supplier_id,
          supplier_name: supplier.name || 'Unknown Supplier',
          supplier_code: supplier.code || '',
          draft_items: enhancedItems,
          recommended_items: draft.recommended_items || [],
          skipped_items: draft.skipped_items || [],
          total_amount: draft.total_amount,
          estimated_delivery_date: draft.estimated_delivery_date,
          delivery_date: draft.delivery_date,
          trigger_reason: draft.trigger_reason,
          merged_trigger_ids: draft.merged_trigger_ids || [],
        };
      })
    );

    setEnhancedDrafts(enhanced);
    setLoading(false);
  };

  const toggleAddOn = (draftId: string, productId: string) => {
    setSelectedAddOns((prev) => {
      const current = prev[draftId] || [];
      if (current.includes(productId)) {
        return { ...prev, [draftId]: current.filter((id) => id !== productId) };
      } else {
        return { ...prev, [draftId]: [...current, productId] };
      }
    });
  };

  const toggleExpanded = (draftId: string) => {
    setExpandedDrafts((prev) => {
      const next = new Set(prev);
      if (next.has(draftId)) {
        next.delete(draftId);
      } else {
        next.add(draftId);
      }
      return next;
    });
  };

  const getItemTypeColor = (item: any) => {
    if (item.backorder_quantity && item.backorder_quantity > 0) return 'border-red-500/50 bg-red-500/10';
    if (item.reason?.includes('predict')) return 'border-yellow-500/50 bg-yellow-500/10';
    return 'border-blue-500/50 bg-blue-500/10';
  };

  const getItemTypeLabel = (item: any) => {
    if (item.backorder_quantity && item.backorder_quantity > 0) return { text: 'Backorder', color: 'text-red-400' };
    if (item.reason?.includes('predict')) return { text: 'Predicted', color: 'text-yellow-400' };
    return { text: 'Bundle', color: 'text-blue-400' };
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="inline-block w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-lg border border-slate-700 max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold text-white">
              {enhancedDrafts.length} Purchase Order Draft(s)
            </h3>
            <p className="text-sm text-slate-400">Review and create purchase orders</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-2xl">
            ×
          </button>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <div className="space-y-6">
            {enhancedDrafts.map((draft) => {
              const isExpanded = expandedDrafts.has(draft.id);
              const missingMappings = draft.draft_items.filter((item) => !item.has_mapping);
              const betterAlternatives = draft.draft_items.filter(
                (item) => item.has_better_alternative
              );

              return (
                <div key={draft.id} className="bg-slate-800 rounded-lg border border-slate-700">
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="text-lg font-medium text-white">{draft.supplier_name}</h4>
                          <span className="text-sm text-slate-400">{draft.supplier_code}</span>
                          {draft.merged_trigger_ids && draft.merged_trigger_ids.length > 1 && (
                            <span className="px-2 py-1 text-xs rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                              Merged ({draft.merged_trigger_ids.length} triggers)
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-400">{draft.trigger_reason}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Delivery: {new Date(draft.delivery_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-cyan-400">
                          ${draft.total_amount.toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-400">{draft.draft_items.length} items</p>
                      </div>
                    </div>

                    {(missingMappings.length > 0 || betterAlternatives.length > 0) && (
                      <div className="mb-4 space-y-2">
                        {missingMappings.length > 0 && (
                          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                            <p className="text-sm text-red-400 font-medium">
                              ⚠️ {missingMappings.length} item(s) missing supplier mapping
                            </p>
                          </div>
                        )}
                        {betterAlternatives.length > 0 && (
                          <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                            <p className="text-sm text-yellow-400 font-medium">
                              💡 {betterAlternatives.length} item(s) have better supplier alternatives
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      onClick={() => toggleExpanded(draft.id)}
                      className="w-full text-left text-sm text-cyan-400 hover:text-cyan-300 mb-3"
                    >
                      {isExpanded ? '▼ Hide' : '▶ Show'} Items
                    </button>

                    {isExpanded && (
                      <div className="space-y-3 mb-4">
                        {draft.draft_items.map((item, idx) => {
                          const label = getItemTypeLabel(item);
                          return (
                            <div
                              key={idx}
                              className={`p-3 rounded-lg border ${getItemTypeColor(item)}`}
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <p className="text-white font-medium">{item.product_name}</p>
                                    <span className={`text-xs ${label.color}`}>{label.text}</span>
                                    {!item.has_mapping && (
                                      <span className="text-xs text-red-400">No Mapping</span>
                                    )}
                                    {item.has_better_alternative && (
                                      <span className="text-xs text-yellow-400">
                                        Better Alternative
                                      </span>
                                    )}
                                  </div>
                                  {item.supplier_product_name && (
                                    <p className="text-xs text-slate-400">
                                      Supplier: {item.supplier_product_name}
                                    </p>
                                  )}
                                  {item.reason && (
                                    <p className="text-xs text-slate-500 mt-1">{item.reason}</p>
                                  )}
                                  {item.backorder_quantity && item.backorder_quantity > 0 && (
                                    <p className="text-xs text-red-400 mt-1">
                                      Backorders: {item.backorder_quantity} units
                                    </p>
                                  )}
                                </div>
                                <div className="text-right">
                                  <p className="text-lg font-semibold text-white">
                                    {item.quantity}
                                  </p>
                                  <p className="text-xs text-slate-400">
                                    × ${item.unit_cost.toFixed(2)}
                                  </p>
                                  <p className="text-sm text-cyan-400 mt-1">
                                    ${(item.quantity * item.unit_cost).toFixed(2)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {draft.recommended_items && draft.recommended_items.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-slate-700">
                        <p className="text-sm font-medium text-yellow-400 mb-3">
                          💡 Suggested Add-ons from this Supplier
                        </p>
                        <div className="space-y-2">
                          {draft.recommended_items.map((item: any, idx: number) => (
                            <div
                              key={idx}
                              className="p-3 bg-slate-700/50 rounded-lg border border-slate-600 flex items-center justify-between"
                            >
                              <div className="flex-1">
                                <p className="text-sm text-white font-medium">
                                  {item.product_name}
                                </p>
                                <p className="text-xs text-slate-400">{item.reason}</p>
                                <p className="text-xs text-slate-500">
                                  Velocity: {item.velocity_7d}/day • {item.days_remaining} days
                                  remaining
                                </p>
                              </div>
                              <div className="text-right mr-4">
                                <p className="text-sm text-white">{item.quantity} units</p>
                                <p className="text-xs text-cyan-400">
                                  ${(item.quantity * item.unit_cost).toFixed(2)}
                                </p>
                              </div>
                              <button
                                onClick={() => toggleAddOn(draft.id, item.product_id)}
                                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                  selectedAddOns[draft.id]?.includes(item.product_id)
                                    ? 'bg-green-600 text-white'
                                    : 'bg-slate-600 text-slate-300 hover:bg-slate-500'
                                }`}
                              >
                                {selectedAddOns[draft.id]?.includes(item.product_id)
                                  ? 'Added'
                                  : 'Add'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {draft.skipped_items && draft.skipped_items.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-slate-700">
                        <p className="text-sm font-medium text-red-400 mb-3">
                          ⚠️ Skipped Items (Missing Mapping)
                        </p>
                        <div className="space-y-2">
                          {draft.skipped_items.map((item: any, idx: number) => (
                            <div key={idx} className="p-2 bg-red-500/10 rounded text-xs text-red-400">
                              {item.product_name || item.product_id} - {item.skip_reason}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-700 flex justify-between items-center bg-slate-800/50">
          <div>
            <p className="text-sm text-slate-400">
              Total: $
              {enhancedDrafts.reduce((sum, d) => sum + d.total_amount, 0).toLocaleString()}
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onCreatePOs}
              className="px-6 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors font-medium"
            >
              Create All Purchase Orders
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
