'use client';

import { useState, useEffect } from 'react';
import { homepageService, SectionName } from '@/lib/services/homepageService';

const SECTION_LABELS: Record<SectionName, string> = {
  offers: 'Offers',
  bestsellers: 'Best Sellers',
  new_arrivals: 'New Arrivals',
  trending: 'Trending Now',
  low_price: 'Low Price',
  deals_for_you: 'Deals For You',
};

const SECTION_ICONS: Record<SectionName, string> = {
  offers: '🔥',
  bestsellers: '⭐',
  new_arrivals: '✨',
  trending: '📈',
  low_price: '💰',
  deals_for_you: '🎁',
};

interface HomepageVisibilityPanelProps {
  productId: string;
  storeId: string;
}

export default function HomepageVisibilityPanel({ productId, storeId }: HomepageVisibilityPanelProps) {
  const [activeSections, setActiveSections] = useState<Set<SectionName>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActiveSections();
  }, [productId, storeId]);

  const loadActiveSections = async () => {
    setLoading(true);
    const sections = await homepageService.getProductSections(productId, storeId);
    setActiveSections(new Set(sections));
    setLoading(false);
  };

  const handleToggle = async (sectionName: SectionName) => {
    const isCurrentlyActive = activeSections.has(sectionName);

    const success = await homepageService.toggleProductInSection(
      storeId,
      productId,
      sectionName,
      !isCurrentlyActive
    );

    if (success) {
      const newSet = new Set(activeSections);
      if (isCurrentlyActive) {
        newSet.delete(sectionName);
      } else {
        newSet.add(sectionName);
      }
      setActiveSections(newSet);
    }
  };

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
        <div className="flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
      <div className="mb-3">
        <h4 className="text-sm font-medium text-gray-700 flex items-center gap-2">
          <span>🏠</span>
          Homepage Visibility
        </h4>
        <p className="text-xs text-gray-500 mt-1">
          Feature this product in homepage sections
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(Object.keys(SECTION_LABELS) as SectionName[]).map((sectionName) => {
          const isActive = activeSections.has(sectionName);

          return (
            <button
              key={sectionName}
              onClick={() => handleToggle(sectionName)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all ${
                isActive
                  ? 'bg-purple-100 border-purple-400 text-purple-900'
                  : 'bg-white border-purple-200 text-gray-600 hover:border-purple-300'
              }`}
            >
              <input
                type="checkbox"
                checked={isActive}
                onChange={() => {}}
                className="w-4 h-4 text-purple-600 rounded"
              />
              <span className="text-sm">{SECTION_ICONS[sectionName]}</span>
              <span className="text-xs font-medium">{SECTION_LABELS[sectionName]}</span>
            </button>
          );
        })}
      </div>

      {activeSections.size > 0 && (
        <div className="mt-3 pt-3 border-t border-purple-200">
          <p className="text-xs text-purple-700 font-medium">
            ✓ Featured in {activeSections.size} section{activeSections.size !== 1 ? 's' : ''}
          </p>
        </div>
      )}
    </div>
  );
}
