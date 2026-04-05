'use client';

import { useState, useEffect } from 'react';
import { StoreService } from '@/lib/services/storeService';
import { ProductAssignmentService } from '@/lib/services/productAssignmentService';
import { Store } from '@/lib/types';
import { Card, CardContent, Button, Badge, designTokens } from '@/lib/design-system';

interface ProductStoreAssignmentProps {
  productId: string;
  productName: string;
  onUpdate?: () => void;
}

export default function ProductStoreAssignment({
  productId,
  productName,
  onUpdate
}: ProductStoreAssignmentProps) {
  const [stores, setStores] = useState<Store[]>([]);
  const [assignedStores, setAssignedStores] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadData();
  }, [productId]);

  const loadData = async () => {
    setIsLoading(true);
    const [storesData, assignedStoresData] = await Promise.all([
      StoreService.getAllStores(),
      ProductAssignmentService.getStoresForProduct(productId),
    ]);
    setStores(storesData);
    setAssignedStores(assignedStoresData);
    setIsLoading(false);
  };

  const toggleStore = async (storeId: string) => {
    const isCurrentlyAssigned = assignedStores.includes(storeId);
    setIsSaving(true);

    let success;
    if (isCurrentlyAssigned) {
      success = await ProductAssignmentService.unassignProductFromStore(productId, storeId);
      if (success) {
        setAssignedStores(prev => prev.filter(id => id !== storeId));
      }
    } else {
      success = await ProductAssignmentService.assignProductToStore(productId, storeId);
      if (success) {
        setAssignedStores(prev => [...prev, storeId]);
      }
    }

    setIsSaving(false);
    if (success && onUpdate) {
      onUpdate();
    }
  };

  const assignToAll = async () => {
    setIsSaving(true);
    const allStoreIds = stores.map(s => s.id);
    const success = await ProductAssignmentService.assignProductsToStores([productId], allStoreIds);
    if (success) {
      setAssignedStores(allStoreIds);
      if (onUpdate) onUpdate();
    }
    setIsSaving(false);
  };

  const removeFromAll = async () => {
    setIsSaving(true);
    for (const storeId of assignedStores) {
      await ProductAssignmentService.unassignProductFromStore(productId, storeId);
    }
    setAssignedStores([]);
    setIsSaving(false);
    if (onUpdate) onUpdate();
  };

  if (!showModal) {
    return (
      <Button
        variant="secondary"
        onClick={() => setShowModal(true)}
        className="text-xs"
      >
        🏪 Assign Stores ({assignedStores.length})
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className={`px-6 py-4 border-b ${designTokens.colors.border.default}`}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className={designTokens.typography.cardTitle}>Store Assignment</h3>
              <p className={`${designTokens.typography.body} mt-1`}>{productName}</p>
            </div>
            <button
              onClick={() => setShowModal(false)}
              className={`${designTokens.colors.text.secondary} hover:text-white ${designTokens.transition.default}`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <CardContent className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="text-center py-8">
              <div className="inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <p className={`${designTokens.typography.body} mt-4`}>Loading stores...</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <p className={designTokens.typography.body}>
                  Select which stores should display this product
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={assignToAll}
                    disabled={isSaving}
                    className="text-xs"
                  >
                    Assign to All
                  </Button>
                  <Button
                    variant="danger"
                    onClick={removeFromAll}
                    disabled={isSaving || assignedStores.length === 0}
                    className="text-xs"
                  >
                    Remove from All
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                {stores.map(store => {
                  const isAssigned = assignedStores.includes(store.id);
                  return (
                    <div
                      key={store.id}
                      className={`flex items-center justify-between p-4 ${designTokens.borderRadius.button} border ${designTokens.colors.border.default} ${designTokens.transition.default} ${
                        isAssigned ? 'bg-blue-500/10' : 'bg-slate-800/30'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 ${designTokens.borderRadius.button} flex items-center justify-center text-xl`}
                          style={{ backgroundColor: '#3B82F6' }}
                        >
                          🏪
                        </div>
                        <div>
                          <h4 className={`${designTokens.typography.cardTitle} text-base`}>
                            {store.name}
                          </h4>
                          <p className={`${designTokens.typography.body} text-xs`}>
                            Store ID: {store.id.substring(0, 8)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {isAssigned && (
                          <Badge variant="success">Assigned</Badge>
                        )}
                        <button
                          onClick={() => toggleStore(store.id)}
                          disabled={isSaving}
                          className={`w-12 h-6 ${designTokens.borderRadius.full} relative ${designTokens.transition.default} ${
                            isAssigned
                              ? 'bg-blue-500'
                              : 'bg-slate-700'
                          }`}
                        >
                          <div
                            className={`absolute top-1 w-4 h-4 bg-white ${designTokens.borderRadius.full} ${designTokens.transition.default} ${
                              isAssigned ? 'right-1' : 'left-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>

        <div className={`px-6 py-4 border-t ${designTokens.colors.border.default} flex justify-end gap-3`}>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Close
          </Button>
        </div>
      </Card>
    </div>
  );
}
