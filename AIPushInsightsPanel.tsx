'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store/useStore';
import { aiPushInsightsService, PushInsight } from '@/lib/services/aiPushInsightsService';
import { boostService } from '@/lib/services/boostService';
import { homepageService } from '@/lib/services/homepageService';
import { promotionService } from '@/lib/services/promotionService';

export default function AIPushInsightsPanel() {
  const { selectedStore } = useStore();
  const [insights, setInsights] = useState<PushInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoMode, setAutoMode] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (selectedStore) {
      loadInsights();
    }
  }, [selectedStore]);

  const loadInsights = async () => {
    if (!selectedStore) return;

    setLoading(true);
    const data = await aiPushInsightsService.getTopPushProducts(selectedStore.id, 10);
    setInsights(data);
    setLoading(false);
  };

  const handleBoost = async (productId: string) => {
    if (!selectedStore) return;

    setProcessing(true);
    const success = await boostService.quickBoost(productId, selectedStore.id, 50, 24);

    if (success) {
      alert('Product boosted successfully!');
    } else {
      alert('Failed to boost product');
    }

    setProcessing(false);
  };

  const handleAddToOffers = async (productId: string) => {
    if (!selectedStore) return;

    setProcessing(true);
    const success = await homepageService.toggleProductInSection(
      selectedStore.id,
      productId,
      'offers',
      true
    );

    if (success) {
      alert('Product added to Offers!');
    } else {
      alert('Failed to add to offers');
    }

    setProcessing(false);
  };

  const handleCreateBundle = async (productId: string) => {
    if (!selectedStore) return;

    const product = insights.find((p) => p.product_id === productId);
    if (!product) return;

    const similarProducts = insights
      .filter((p) => p.product_id !== productId)
      .slice(0, 2);

    if (similarProducts.length < 2) {
      alert('Not enough products to create a bundle');
      return;
    }

    setProcessing(true);

    const productIds = [productId, ...similarProducts.map((p) => p.product_id)];
    const totalPrice = product.price + similarProducts.reduce((sum, p) => sum + p.price, 0);
    const bundlePrice = totalPrice * 0.85;

    const campaignId = await promotionService.createBundleCampaign(
      selectedStore.id,
      `Bundle: ${product.product_name}`,
      productIds,
      bundlePrice
    );

    if (campaignId) {
      alert('Bundle created successfully!');
    } else {
      alert('Failed to create bundle');
    }

    setProcessing(false);
  };

  const handleCreateBOGO = async (productId: string) => {
    if (!selectedStore) return;

    const product = insights.find((p) => p.product_id === productId);
    if (!product) return;

    const complementary = insights.find(
      (p) => p.product_id !== productId && p.price <= product.price
    );

    if (!complementary) {
      alert('No suitable complementary product found');
      return;
    }

    setProcessing(true);

    const campaignId = await promotionService.createBOGOCampaign(
      selectedStore.id,
      `BOGO: ${product.product_name}`,
      productId,
      complementary.product_id
    );

    if (campaignId) {
      alert('BOGO created successfully!');
    } else {
      alert('Failed to create BOGO');
    }

    setProcessing(false);
  };

  const handleAutoApply = async () => {
    if (!selectedStore) return;

    setProcessing(true);
    const count = await aiPushInsightsService.autoApplyTopPicks(selectedStore.id, 3);
    alert(`Auto-boosted ${count} products!`);
    setProcessing(false);
    await loadInsights();
  };

  const getReasonBadgeColor = (reason: string) => {
    if (reason.includes('Expiring')) return 'bg-red-100 text-red-800';
    if (reason.includes('Stock')) return 'bg-orange-100 text-orange-800';
    if (reason.includes('Sales')) return 'bg-yellow-100 text-yellow-800';
    if (reason.includes('Margin')) return 'bg-green-100 text-green-800';
    if (reason.includes('Trending')) return 'bg-blue-100 text-blue-800';
    return 'bg-gray-100 text-gray-800';
  };

  if (!selectedStore) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Please select a store</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <span>🔥</span>
            AI Insights: What to Push Today
          </h2>
          <p className="text-gray-600 mt-1">
            Top {insights.length} products recommended for promotion based on business signals
          </p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoMode}
              onChange={(e) => setAutoMode(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="text-sm font-medium text-gray-700">Auto Apply Top 3</span>
          </label>
          {autoMode && (
            <button
              onClick={handleAutoApply}
              disabled={processing}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium text-sm disabled:opacity-50"
            >
              Apply Now
            </button>
          )}
        </div>
      </div>

      {insights.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-500">No products need pushing at the moment</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {insights.map((insight, index) => (
            <div
              key={insight.product_id}
              className="bg-white rounded-lg border-2 border-gray-200 p-4 hover:border-blue-300 transition-colors"
            >
              <div className="flex gap-4">
                <div className="relative">
                  {insight.image_url ? (
                    <img
                      src={insight.image_url}
                      alt={insight.product_name}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-24 h-24 bg-gray-100 rounded-lg flex items-center justify-center">
                      <span className="text-gray-400 text-xs">No image</span>
                    </div>
                  )}
                  <div className="absolute -top-2 -left-2 w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center font-bold text-sm">
                    {index + 1}
                  </div>
                </div>

                <div className="flex-1">
                  <h3 className="font-bold text-gray-900 mb-1">{insight.product_name}</h3>
                  <p className="text-sm text-gray-600 mb-2">SKU: {insight.sku}</p>

                  <div className="flex items-center gap-2 mb-3">
                    <div className="px-3 py-1 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-full text-sm font-bold">
                      Score: {insight.push_score}
                    </div>
                    <div className="text-sm text-gray-600">
                      Stock: {insight.stock_level} | Sales: {insight.recent_sales}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {insight.reasons.map((reason, idx) => (
                      <span
                        key={idx}
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getReasonBadgeColor(
                          reason
                        )}`}
                      >
                        {reason}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleBoost(insight.product_id)}
                      disabled={processing}
                      className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded text-xs font-medium disabled:opacity-50"
                    >
                      Boost +50
                    </button>
                    <button
                      onClick={() => handleAddToOffers(insight.product_id)}
                      disabled={processing}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium disabled:opacity-50"
                    >
                      Add to Offers
                    </button>
                    <button
                      onClick={() => handleCreateBundle(insight.product_id)}
                      disabled={processing}
                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded text-xs font-medium disabled:opacity-50"
                    >
                      Create Bundle
                    </button>
                    <button
                      onClick={() => handleCreateBOGO(insight.product_id)}
                      disabled={processing}
                      className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-medium disabled:opacity-50"
                    >
                      Create BOGO
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
