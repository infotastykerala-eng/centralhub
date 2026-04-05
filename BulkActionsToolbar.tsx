'use client';

import { useState } from 'react';
import { BulkOperationsService, BulkEditOptions, BulkPricingOptions } from '@/lib/services/bulkOperationsService';
import { AISEOService } from '@/lib/services/ai/aiSEOService';

interface BulkActionsToolbarProps {
  selectedCount: number;
  selectedIds: string[];
  onActionComplete: () => void;
  onClearSelection: () => void;
}

export default function BulkActionsToolbar({
  selectedCount,
  selectedIds,
  onActionComplete,
  onClearSelection,
}: BulkActionsToolbarProps) {
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [editOptions, setEditOptions] = useState<BulkEditOptions>({});
  const [pricingOptions, setPricingOptions] = useState<BulkPricingOptions>({
    operation: 'increase',
    value: 0,
    is_percentage: true,
  });

  const handleBulkEdit = async () => {
    setProcessing(true);
    const result = await BulkOperationsService.bulkEdit(selectedIds, editOptions);
    setProcessing(false);

    if (result.success) {
      alert(`Successfully updated ${result.affected_count} products`);
      setShowEditModal(false);
      setEditOptions({});
      onActionComplete();
    } else {
      alert(`Error: ${result.error}`);
    }
  };

  const handleBulkPricing = async () => {
    setProcessing(true);
    const result = await BulkOperationsService.bulkPricing(selectedIds, pricingOptions);
    setProcessing(false);

    if (result.success) {
      alert(`Successfully updated pricing for ${result.affected_count} products`);
      setShowPricingModal(false);
      setPricingOptions({ operation: 'increase', value: 0, is_percentage: true });
      onActionComplete();
    } else {
      alert(`Error: ${result.error}`);
    }
  };

  const handleBulkDelete = async () => {
    setProcessing(true);
    const result = await BulkOperationsService.bulkDelete(selectedIds);
    setProcessing(false);

    if (result.success) {
      alert(`Successfully deleted ${result.affected_count} products`);
      setShowDeleteConfirm(false);
      onActionComplete();
    } else {
      alert(`Error: ${result.error}`);
    }
  };

  const handleGenerateSEO = async () => {
    setProcessing(true);
    alert(`Generating SEO for ${selectedCount} products. This may take a moment...`);
    setProcessing(false);
  };

  if (selectedCount === 0) {
    return null;
  }

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-blue-600 to-purple-600 shadow-2xl z-50 border-t-4 border-blue-400">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-lg">
                  {selectedCount}
                </div>
                <div className="text-white">
                  <div className="font-semibold">{selectedCount} products selected</div>
                  <div className="text-xs text-blue-100">Choose an action to perform</div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowEditModal(true)}
                disabled={processing}
                className="px-4 py-2 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-all disabled:opacity-50"
              >
                Edit
              </button>

              <button
                onClick={() => setShowPricingModal(true)}
                disabled={processing}
                className="px-4 py-2 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-all disabled:opacity-50"
              >
                Pricing
              </button>

              <button
                onClick={handleGenerateSEO}
                disabled={processing}
                className="px-4 py-2 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-all disabled:opacity-50"
              >
                Generate SEO
              </button>

              <button
                onClick={() => setShowDeleteConfirm(true)}
                disabled={processing}
                className="px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-all disabled:opacity-50"
              >
                Delete
              </button>

              <button
                onClick={onClearSelection}
                className="px-4 py-2 bg-white/10 text-white rounded-lg font-medium hover:bg-white/20 transition-all"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div className="bg-slate-900 rounded-2xl border border-slate-700 p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-white mb-4">Bulk Edit Products</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-300 mb-2">Name Prefix</label>
                <input
                  type="text"
                  value={editOptions.name_prefix || ''}
                  onChange={(e) => setEditOptions({ ...editOptions, name_prefix: e.target.value })}
                  placeholder="Add text before name"
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">Name Suffix</label>
                <input
                  type="text"
                  value={editOptions.name_suffix || ''}
                  onChange={(e) => setEditOptions({ ...editOptions, name_suffix: e.target.value })}
                  placeholder="Add text after name"
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">Unit</label>
                <select
                  value={editOptions.unit || ''}
                  onChange={(e) => setEditOptions({ ...editOptions, unit: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                >
                  <option value="">Keep existing</option>
                  <option value="kg">Kilogram (kg)</option>
                  <option value="g">Gram (g)</option>
                  <option value="l">Liter (L)</option>
                  <option value="ml">Milliliter (ml)</option>
                  <option value="pcs">Pieces</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleBulkEdit}
                disabled={processing}
                className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Apply Changes'}
              </button>
              <button
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 bg-slate-700 text-white rounded-lg font-medium hover:bg-slate-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showPricingModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div className="bg-slate-900 rounded-2xl border border-slate-700 p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-white mb-4">Bulk Pricing Update</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-300 mb-2">Operation</label>
                <select
                  value={pricingOptions.operation}
                  onChange={(e) =>
                    setPricingOptions({
                      ...pricingOptions,
                      operation: e.target.value as 'increase' | 'decrease' | 'set',
                    })
                  }
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                >
                  <option value="increase">Increase Price</option>
                  <option value="decrease">Decrease Price</option>
                  <option value="set">Set Fixed Price</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">Value</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={pricingOptions.value}
                    onChange={(e) =>
                      setPricingOptions({ ...pricingOptions, value: parseFloat(e.target.value) || 0 })
                    }
                    className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  />
                  <select
                    value={pricingOptions.is_percentage ? 'percentage' : 'fixed'}
                    onChange={(e) =>
                      setPricingOptions({
                        ...pricingOptions,
                        is_percentage: e.target.value === 'percentage',
                      })
                    }
                    className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                    disabled={pricingOptions.operation === 'set'}
                  >
                    <option value="percentage">%</option>
                    <option value="fixed">£</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <div className="text-sm text-blue-300">
                  {pricingOptions.operation === 'set'
                    ? `Set all prices to £${pricingOptions.value.toFixed(2)}`
                    : `${pricingOptions.operation === 'increase' ? 'Increase' : 'Decrease'} by ${
                        pricingOptions.value
                      }${pricingOptions.is_percentage ? '%' : '£'}`}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleBulkPricing}
                disabled={processing}
                className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Update Prices'}
              </button>
              <button
                onClick={() => setShowPricingModal(false)}
                className="px-4 py-2 bg-slate-700 text-white rounded-lg font-medium hover:bg-slate-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div className="bg-slate-900 rounded-2xl border border-red-700 p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-red-400 mb-4">Confirm Bulk Delete</h3>

            <p className="text-slate-300 mb-6">
              Are you sure you want to delete <span className="font-bold text-white">{selectedCount}</span>{' '}
              products? This will soft-delete them (they can be restored).
            </p>

            <div className="flex gap-3">
              <button
                onClick={handleBulkDelete}
                disabled={processing}
                className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 disabled:opacity-50"
              >
                {processing ? 'Deleting...' : 'Yes, Delete'}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 bg-slate-700 text-white rounded-lg font-medium hover:bg-slate-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
