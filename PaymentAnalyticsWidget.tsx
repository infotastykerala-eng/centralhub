'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store/useStore';
import { cashflowEngine } from '@/lib/services/payments/cashflowEngine';
import { paymentGatewayService } from '@/lib/services/payments/paymentGatewayService';

export default function PaymentAnalyticsWidget() {
  const { selectedStore } = useStore();
  const [gatewayPerformance, setGatewayPerformance] = useState<any[]>([]);
  const [paymentMethodStats, setPaymentMethodStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (selectedStore) {
      loadAnalytics();
    }
  }, [selectedStore]);

  const loadAnalytics = async () => {
    if (!selectedStore) return;

    setLoading(true);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    const endDate = new Date();

    const [gatewayData, methodData] = await Promise.all([
      paymentGatewayService.getGatewayPerformance(
        selectedStore.id,
        startDate.toISOString(),
        endDate.toISOString()
      ),
      cashflowEngine.getPaymentMethodProfitability(
        selectedStore.id,
        startDate.toISOString(),
        endDate.toISOString()
      ),
    ]);

    setGatewayPerformance(gatewayData);
    setPaymentMethodStats(methodData);
    setLoading(false);
  };

  if (!selectedStore) {
    return null;
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Gateway Performance (30 Days)</h3>

        {gatewayPerformance.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No gateway data available</p>
        ) : (
          <div className="space-y-4">
            {gatewayPerformance.map((gateway, index) => (
              <div key={index} className="p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-medium text-gray-900">{gateway.gateway_name}</p>
                    <p className="text-sm text-gray-600">{gateway.payment_method}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">
                      {gateway.avg_fee_percentage.toFixed(2)}%
                    </p>
                    <p className="text-xs text-gray-600">Avg Fee</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <p className="text-gray-600">Transactions</p>
                    <p className="font-medium text-gray-900">{gateway.total_transactions}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Revenue</p>
                    <p className="font-medium text-gray-900">
                      £{gateway.total_revenue.toFixed(0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Fees Paid</p>
                    <p className="font-medium text-red-600">£{gateway.total_fees.toFixed(0)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Payment Method Impact</h3>

        {paymentMethodStats.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No payment method data available</p>
        ) : (
          <div className="space-y-4">
            {paymentMethodStats.map((method, index) => (
              <div key={index} className="p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-medium text-gray-900 capitalize">{method.payment_method}</p>
                    <p className="text-sm text-gray-600">{method.total_transactions} orders</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-red-600">
                      -{method.avg_fee_percentage.toFixed(2)}%
                    </p>
                    <p className="text-xs text-gray-600">Margin Impact</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div>
                    <p className="text-gray-600">Total Revenue</p>
                    <p className="font-medium text-gray-900">£{method.total_revenue.toFixed(0)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-600">Total Fees</p>
                    <p className="font-medium text-red-600">£{method.total_fees.toFixed(0)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
