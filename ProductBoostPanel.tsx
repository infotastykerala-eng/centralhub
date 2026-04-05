'use client';

import { useState, useEffect } from 'react';
import { boostService, ProductBoost, BoostReason } from '@/lib/services/boostService';

const BOOST_REASONS: { value: BoostReason; label: string }[] = [
  { value: 'manual', label: 'Manual Boost' },
  { value: 'overstock', label: 'Overstock Clearance' },
  { value: 'supplier_deal', label: 'Supplier Deal' },
  { value: 'clearance', label: 'Clearance Sale' },
  { value: 'expiry_auto', label: 'Auto (Expiry)' },
];

interface ProductBoostPanelProps {
  productId: string;
  storeId: string;
}

export default function ProductBoostPanel({ productId, storeId }: ProductBoostPanelProps) {
  const [boost, setBoost] = useState<ProductBoost | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [boostScore, setBoostScore] = useState(0);
  const [reason, setReason] = useState<BoostReason>('manual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    loadBoost();
  }, [productId, storeId]);

  const loadBoost = async () => {
    setLoading(true);
    const activeBoost = await boostService.getActiveBoost(productId, storeId);

    if (activeBoost) {
      setBoost(activeBoost);
      setBoostScore(activeBoost.boost_score);
      setReason(activeBoost.reason);
      setStartDate(activeBoost.start_at.split('T')[0]);
      setEndDate(activeBoost.end_at.split('T')[0]);
      setIsActive(activeBoost.is_active);
    } else {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      setBoostScore(50);
      setReason('manual');
      setStartDate(new Date().toISOString().split('T')[0]);
      setEndDate(tomorrow.toISOString().split('T')[0]);
      setIsActive(true);
    }

    setLoading(false);
  };

  const handleApplyBoost = async () => {
    setSaving(true);

    const success = await boostService.createOrUpdateBoost(productId, storeId, {
      boost_score: boostScore,
      reason,
      start_at: new Date(startDate).toISOString(),
      end_at: new Date(endDate).toISOString(),
      created_by: 'admin',
    });

    if (success) {
      await loadBoost();
    }

    setSaving(false);
  };

  const handleRemoveBoost = async () => {
    if (!boost) return;

    setSaving(true);
    const success = await boostService.deactivateBoost(productId, storeId);

    if (success) {
      await loadBoost();
    }

    setSaving(false);
  };

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-lg p-4 border border-orange-200">
        <div className="flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-lg p-4 border border-orange-200">
      <div className="mb-3">
        <h4 className="text-sm font-medium text-gray-700 flex items-center gap-2">
          <span>🔥</span>
          Boost Product
        </h4>
        <p className="text-xs text-gray-500 mt-1">
          Increase visibility on homepage sections
        </p>
      </div>

      {boost && (
        <div className="mb-3 p-2 bg-orange-100 border border-orange-300 rounded">
          <p className="text-xs font-medium text-orange-900">
            ⚡ Active Boost: {boost.boost_score} points
          </p>
          <p className="text-xs text-orange-700">
            Until {new Date(boost.end_at).toLocaleDateString()}
          </p>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Boost Score (0-100)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="0"
              max="100"
              value={boostScore}
              onChange={(e) => setBoostScore(parseInt(e.target.value))}
              className="flex-1"
            />
            <span className="text-lg font-bold text-orange-600 w-12 text-right">
              {boostScore}
            </span>
          </div>
          {boostScore >= 80 && (
            <p className="text-xs text-orange-700 font-medium mt-1">
              ⚡ High priority! Will appear in Offers, Trending, and Deals sections
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Reason
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as BoostReason)}
            className="w-full px-3 py-2 border border-orange-300 rounded-lg text-sm"
          >
            {BOOST_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-orange-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-orange-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleApplyBoost}
            disabled={saving}
            className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium text-sm disabled:opacity-50"
          >
            {saving ? 'Saving...' : boost ? 'Update Boost' : 'Apply Boost'}
          </button>
          {boost && (
            <button
              onClick={handleRemoveBoost}
              disabled={saving}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium text-sm disabled:opacity-50"
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
