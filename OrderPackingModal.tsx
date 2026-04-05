'use client';

import { useState, useEffect } from 'react';
import { OrderWithItems, PackingMaterialWithStock, DimensionalBoxRecommendation } from '@/lib/types';
import { PackingMaterialsService } from '@/lib/services/packingMaterialsService';
import { OrderPackingService } from '@/lib/services/orderPackingService';
import { AdvancedPackingSuggestionService } from '@/lib/services/advancedPackingSuggestionService';

interface OrderPackingModalProps {
  order: OrderWithItems;
  onClose: () => void;
  onComplete: () => void;
}

export default function OrderPackingModal({ order, onClose, onComplete }: OrderPackingModalProps) {
  const [materials, setMaterials] = useState<PackingMaterialWithStock[]>([]);
  const [aiSuggestion, setAiSuggestion] = useState<DimensionalBoxRecommendation | null>(null);
  const [selectedMaterials, setSelectedMaterials] = useState<
    Array<{ material_id: string; quantity_used: number }>
  >([]);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setIsGenerating(true);
    try {
      const [materialsData, suggestion] = await Promise.all([
        PackingMaterialsService.getAllMaterials(),
        AdvancedPackingSuggestionService.suggestBoxWithDimensions(order.items),
      ]);

      setMaterials(materialsData.filter((m) => m.current_stock > 0));
      setAiSuggestion(suggestion);

      if (suggestion.suggested_materials.length > 0) {
        setSelectedMaterials(
          suggestion.suggested_materials.map((sm) => ({
            material_id: sm.material_id,
            quantity_used: sm.quantity,
          }))
        );
      }
    } catch (error) {
      console.error('Error loading packing data:', error);
    } finally {
      setIsLoading(false);
      setIsGenerating(false);
    }
  };

  const handleMaterialChange = (materialId: string, quantity: number) => {
    setSelectedMaterials((prev) => {
      const existing = prev.find((m) => m.material_id === materialId);
      if (existing) {
        if (quantity === 0) {
          return prev.filter((m) => m.material_id !== materialId);
        }
        return prev.map((m) =>
          m.material_id === materialId ? { ...m, quantity_used: quantity } : m
        );
      } else if (quantity > 0) {
        return [...prev, { material_id: materialId, quantity_used: quantity }];
      }
      return prev;
    });
  };

  const calculateTotalCost = () => {
    return selectedMaterials.reduce((total, selected) => {
      const material = materials.find((m) => m.id === selected.material_id);
      if (!material) return total;
      const cost = material.selling_cost_per_unit || material.purchase_cost_per_unit;
      return total + cost * selected.quantity_used;
    }, 0);
  };

  const handleSave = async () => {
    if (selectedMaterials.length === 0) {
      alert('Please select at least one packing material');
      return;
    }

    setIsSaving(true);
    try {
      await OrderPackingService.createOrderPacking({
        order_id: order.id,
        items: selectedMaterials,
        notes,
      });
      onComplete();
    } catch (error: any) {
      console.error('Error saving packing:', error);
      alert(error?.message || 'Failed to save packing information');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Pack Order</h2>
              <p className="text-gray-600 mt-1">Order #{order.order_number}</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl"
            >
              ×
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center">
            <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-600 mt-4">Loading packing materials...</p>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Order Items</h3>
              <div className="space-y-2">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{item.product_name}</span>
                    <span className="text-gray-900 font-medium">x{item.quantity}</span>
                  </div>
                ))}
              </div>
            </div>

            {isGenerating ? (
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <div className="flex items-center gap-2 text-purple-700">
                  <svg
                    className="animate-spin h-5 w-5"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span>Generating AI suggestions...</span>
                </div>
              </div>
            ) : aiSuggestion && aiSuggestion.suggested_materials.length > 0 && (
              <div className="bg-gradient-to-br from-purple-50 to-blue-50 border-2 border-purple-200 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <span className="text-3xl">🎯</span>
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-bold text-purple-900 text-lg">AI Recommendation</h3>
                        <p className="text-sm text-purple-700 mt-1">{aiSuggestion.box_name}</p>
                      </div>
                      <div className="text-right">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          aiSuggestion.fit_score === 'perfect' ? 'bg-green-100 text-green-700' :
                          aiSuggestion.fit_score === 'tight' ? 'bg-yellow-100 text-yellow-700' :
                          aiSuggestion.fit_score === 'loose' ? 'bg-blue-100 text-blue-700' :
                          'bg-orange-100 text-orange-700'
                        }`}>
                          {aiSuggestion.fit_score.toUpperCase()} FIT
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="bg-white rounded-lg p-3 border border-purple-200">
                        <p className="text-xs text-gray-600 mb-1">Box Dimensions</p>
                        <p className="text-sm font-semibold text-gray-900">
                          {aiSuggestion.box_dimensions.length} × {aiSuggestion.box_dimensions.width} × {aiSuggestion.box_dimensions.height} cm
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-purple-200">
                        <p className="text-xs text-gray-600 mb-1">Volume</p>
                        <p className="text-sm font-semibold text-gray-900">
                          {(aiSuggestion.box_dimensions.volume / 1000).toFixed(1)}L
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-purple-700">Volume Usage</span>
                          <span className="text-xs font-bold text-purple-900">
                            {aiSuggestion.volume_utilization.toFixed(0)}%
                          </span>
                        </div>
                        <div className="h-2 bg-purple-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-purple-600 rounded-full transition-all"
                            style={{ width: `${Math.min(100, aiSuggestion.volume_utilization)}%` }}
                          />
                        </div>
                      </div>
                      {aiSuggestion.weight_utilization > 0 && (
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-purple-700">Weight Usage</span>
                            <span className="text-xs font-bold text-purple-900">
                              {aiSuggestion.weight_utilization.toFixed(0)}%
                            </span>
                          </div>
                          <div className="h-2 bg-blue-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 rounded-full transition-all"
                              style={{ width: `${Math.min(100, aiSuggestion.weight_utilization)}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <p className="text-sm text-purple-700 mb-3">{aiSuggestion.reasoning}</p>

                    {aiSuggestion.warnings.length > 0 && (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-3">
                        <div className="flex gap-2">
                          <span className="text-yellow-600">⚠️</span>
                          <div className="flex-1">
                            {aiSuggestion.warnings.map((warning, idx) => (
                              <p key={idx} className="text-xs text-yellow-800">{warning}</p>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-purple-600">AI Confidence:</span>
                        <div className="w-20 bg-purple-200 rounded-full h-2">
                          <div
                            className="bg-purple-600 h-2 rounded-full"
                            style={{ width: `${aiSuggestion.confidence}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-purple-700">
                          {aiSuggestion.confidence}%
                        </span>
                      </div>
                      <p className="text-sm font-bold text-purple-900">
                        Est. Cost: £{aiSuggestion.estimated_cost.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Select Materials</h3>
              <div className="space-y-3">
                {materials.map((material) => {
                  const selected = selectedMaterials.find((s) => s.material_id === material.id);
                  const quantity = selected?.quantity_used || 0;

                  return (
                    <div
                      key={material.id}
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-blue-300"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-gray-900">{material.name}</p>
                          <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-700 capitalize">
                            {material.category}
                          </span>
                          {material.size && (
                            <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-700">
                              {material.size}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                          <span>Stock: {material.current_stock} {material.unit}</span>
                          <span>
                            Cost: £
                            {(material.selling_cost_per_unit || material.purchase_cost_per_unit).toFixed(2)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleMaterialChange(material.id, Math.max(0, quantity - 1))}
                          disabled={quantity === 0}
                          className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 font-medium"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          value={quantity}
                          onChange={(e) =>
                            handleMaterialChange(material.id, parseInt(e.target.value) || 0)
                          }
                          min="0"
                          max={material.current_stock}
                          className="w-16 text-center border border-gray-300 rounded-lg py-1 font-medium"
                        />
                        <button
                          onClick={() =>
                            handleMaterialChange(material.id, Math.min(material.current_stock, quantity + 1))
                          }
                          disabled={quantity >= material.current_stock}
                          className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 font-medium"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes (Optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Add any packing notes..."
              />
            </div>

            <div className="border-t border-gray-200 pt-4">
              <div className="flex items-center justify-between mb-4">
                <span className="text-lg font-semibold text-gray-900">Total Packing Cost:</span>
                <span className="text-2xl font-bold text-blue-600">
                  £{calculateTotalCost().toFixed(2)}
                </span>
              </div>
              <div className="flex justify-end gap-3">
                <button
                  onClick={onClose}
                  disabled={isSaving}
                  className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving || selectedMaterials.length === 0}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
                >
                  {isSaving ? 'Saving...' : 'Complete Packing'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
