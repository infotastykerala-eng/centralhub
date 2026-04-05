'use client';

import { useEffect, useState } from 'react';
import { SyncVerificationService, ProductSyncStatus } from '@/lib/services/syncVerificationService';

export default function SyncStatusPanel() {
  const [syncStatuses, setSyncStatuses] = useState<ProductSyncStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadSyncStatus();
  }, []);

  const loadSyncStatus = async () => {
    setIsLoading(true);
    const statuses = await SyncVerificationService.verifyAllStores();
    setSyncStatuses(statuses);
    setIsLoading(false);
  };

  const handleVerifySync = async () => {
    setIsVerifying(true);
    await loadSyncStatus();
    setIsVerifying(false);
  };

  const handleFixSync = async (productId: string, storeId: string, storeUrl: string) => {
    const confirmed = confirm('Push CentralHub data to storefront?\n\nThis will overwrite storefront values.');
    if (!confirmed) return;

    const { success, error } = await SyncVerificationService.syncProductToStorefront(
      productId,
      storeId,
      storeUrl
    );

    if (success) {
      alert('Sync initiated successfully');
      await loadSyncStatus();
    } else {
      alert(`Sync failed: ${error}`);
    }
  };

  const toggleProductExpand = (productId: string) => {
    const newExpanded = new Set(expandedProducts);
    if (newExpanded.has(productId)) {
      newExpanded.delete(productId);
    } else {
      newExpanded.add(productId);
    }
    setExpandedProducts(newExpanded);
  };

  const filteredStatuses = selectedStore === 'all'
    ? syncStatuses
    : syncStatuses.filter(s => s.store_id === selectedStore);

  const summary = SyncVerificationService.getSyncSummary(filteredStatuses);
  const stores = Array.from(new Set(syncStatuses.map(s => ({ id: s.store_id, name: s.store_name }))));

  const getStatusBadge = (status: string) => {
    const styles = {
      synced: 'bg-green-100 text-green-800',
      out_of_sync: 'bg-orange-100 text-orange-800',
      error: 'bg-red-100 text-red-800',
    };

    const icons = {
      synced: '✓',
      out_of_sync: '⚠',
      error: '✗',
    };

    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status as keyof typeof styles]}`}>
        <span>{icons[status as keyof typeof icons]}</span>
        {status === 'out_of_sync' ? 'Out of Sync' : status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const formatValue = (field: string, value: any) => {
    if (field === 'price') {
      return `£${(value / 100).toFixed(2)}`;
    }
    return String(value);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 mt-4">Verifying sync status...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Sync Status</h2>
          <p className="text-sm text-gray-600 mt-1">
            Verify that CentralHub data matches storefront products
          </p>
        </div>
        <button
          onClick={handleVerifySync}
          disabled={isVerifying}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {isVerifying ? 'Verifying...' : 'Verify Sync'}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-500 mb-1">Total Products</p>
          <p className="text-2xl font-bold text-gray-900">{summary.total}</p>
        </div>
        <div className="bg-green-50 rounded-lg p-4">
          <p className="text-sm text-gray-500 mb-1">Synced</p>
          <p className="text-2xl font-bold text-green-600">{summary.synced}</p>
        </div>
        <div className="bg-orange-50 rounded-lg p-4">
          <p className="text-sm text-gray-500 mb-1">Out of Sync</p>
          <p className="text-2xl font-bold text-orange-600">{summary.outOfSync}</p>
        </div>
        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-gray-500 mb-1">Sync Rate</p>
          <p className="text-2xl font-bold text-blue-600">{summary.syncPercentage}%</p>
        </div>
      </div>

      <div className="mb-4">
        <select
          value={selectedStore}
          onChange={(e) => setSelectedStore(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Stores</option>
          {stores.map((store) => (
            <option key={store.id} value={store.id}>
              {store.name}
            </option>
          ))}
        </select>
      </div>

      {filteredStatuses.length === 0 ? (
        <div className="text-center py-8 bg-gray-50 rounded-lg">
          <p className="text-gray-500">No products to verify</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredStatuses.map((status) => (
            <div
              key={`${status.product_id}-${status.store_id}`}
              className="border border-gray-200 rounded-lg overflow-hidden"
            >
              <div
                className="flex items-center justify-between p-4 hover:bg-gray-50 cursor-pointer"
                onClick={() => toggleProductExpand(status.product_id)}
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{status.product_name}</p>
                    <p className="text-sm text-gray-500">{status.store_name}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {getStatusBadge(status.overall_status)}
                    {status.mismatches.length > 0 && (
                      <span className="text-sm text-gray-500">
                        {status.mismatches.length} field{status.mismatches.length !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
                <button className="ml-4 text-gray-400 hover:text-gray-600">
                  <svg
                    className={`w-5 h-5 transition-transform ${expandedProducts.has(status.product_id) ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>

              {expandedProducts.has(status.product_id) && (
                <div className="border-t border-gray-200 bg-gray-50 p-4">
                  {status.mismatches.length === 0 ? (
                    <p className="text-sm text-green-600">All fields are in sync</p>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm font-medium text-gray-700">Mismatched Fields:</p>
                      {status.mismatches.map((mismatch, idx) => (
                        <div key={idx} className="bg-white rounded-lg p-3 border border-orange-200">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-900 capitalize">
                              {mismatch.field}
                            </span>
                            <span className="text-xs text-orange-600">Out of Sync</span>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-gray-500 mb-1">CentralHub</p>
                              <p className="font-medium text-gray-900">
                                {formatValue(mismatch.field, mismatch.centralhub_value)}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-500 mb-1">Storefront</p>
                              <p className="font-medium text-gray-900">
                                {formatValue(mismatch.field, mismatch.website_value)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFixSync(status.product_id, status.store_id, '');
                        }}
                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                      >
                        Fix Sync (Push to Storefront)
                      </button>
                    </div>
                  )}
                  <p className="text-xs text-gray-500 mt-3">
                    Last checked: {new Date(status.last_checked_at).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
