'use client';

import { useEffect, useState } from 'react';
import { SyncVerificationService, ProductSyncStatus } from '@/lib/services/syncVerificationService';

export default function SyncStatusBar() {
  const [syncStatuses, setSyncStatuses] = useState<ProductSyncStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);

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

  const summary = SyncVerificationService.getSyncSummary(syncStatuses);

  const getSyncRateColor = () => {
    if (summary.syncPercentage === 100) return 'bg-green-50 border-green-200';
    if (summary.syncPercentage >= 80) return 'bg-yellow-50 border-yellow-200';
    return 'bg-red-50 border-red-200';
  };

  const getSyncRateTextColor = () => {
    if (summary.syncPercentage === 100) return 'text-green-700';
    if (summary.syncPercentage >= 80) return 'text-yellow-700';
    return 'text-red-700';
  };

  const getSyncRateBadgeColor = () => {
    if (summary.syncPercentage === 100) return 'bg-green-600';
    if (summary.syncPercentage >= 80) return 'bg-yellow-600';
    return 'bg-red-600';
  };

  if (isLoading) {
    return (
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 md:px-8 py-3">
        <div className="max-w-[1600px] mx-auto">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm text-gray-500">Loading sync status...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`sticky top-0 z-10 border-b ${getSyncRateColor()}`}>
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-3">
        <div className="hidden md:flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${getSyncRateBadgeColor()}`}></div>
              <span className={`font-semibold ${getSyncRateTextColor()}`}>
                Sync: {summary.syncPercentage}%
              </span>
            </div>

            <div className="h-6 w-px bg-gray-300"></div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Synced:</span>
              <span className="font-semibold text-green-600">{summary.synced}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Issues:</span>
              <span className={`font-semibold ${summary.outOfSync > 0 ? 'text-orange-600' : 'text-gray-400'}`}>
                {summary.outOfSync}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Total:</span>
              <span className="font-semibold text-gray-900">{summary.total}</span>
            </div>
          </div>

          <button
            onClick={handleVerifySync}
            disabled={isVerifying}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed text-sm font-medium flex items-center gap-2"
          >
            {isVerifying ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>Verify Sync</span>
              </>
            )}
          </button>
        </div>

        <div className="md:hidden space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${getSyncRateBadgeColor()}`}></div>
              <span className={`font-semibold ${getSyncRateTextColor()}`}>
                Sync: {summary.syncPercentage}%
              </span>
            </div>
            <button
              onClick={handleVerifySync}
              disabled={isVerifying}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed text-xs font-medium"
            >
              {isVerifying ? 'Verifying...' : 'Verify'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="bg-white rounded-lg p-2 border border-gray-200">
              <p className="text-xs text-gray-500 mb-1">Synced</p>
              <p className="text-lg font-bold text-green-600">{summary.synced}</p>
            </div>
            <div className="bg-white rounded-lg p-2 border border-gray-200">
              <p className="text-xs text-gray-500 mb-1">Issues</p>
              <p className={`text-lg font-bold ${summary.outOfSync > 0 ? 'text-orange-600' : 'text-gray-400'}`}>
                {summary.outOfSync}
              </p>
            </div>
            <div className="bg-white rounded-lg p-2 border border-gray-200">
              <p className="text-xs text-gray-500 mb-1">Total</p>
              <p className="text-lg font-bold text-gray-900">{summary.total}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
