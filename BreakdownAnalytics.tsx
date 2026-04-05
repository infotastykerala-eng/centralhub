'use client';

import { memo } from 'react';

interface OrderStatusBreakdown {
  status: string;
  count: number;
  percentage: number;
  color: string;
}

interface StoreRevenue {
  storeId: string;
  storeName: string;
  revenue: number;
  percentage: number;
  color: string;
}

interface CityData {
  city: string;
  orderCount: number;
  percentage: number;
}

interface BreakdownAnalyticsProps {
  ordersByStatus: OrderStatusBreakdown[];
  revenueByStore: StoreRevenue[];
  topCities: CityData[];
  repeatCustomerPercentage: number;
  totalCustomers: number;
  repeatCustomers: number;
}

const BreakdownAnalytics = memo(({
  ordersByStatus,
  revenueByStore,
  topCities,
  repeatCustomerPercentage,
  totalCustomers,
  repeatCustomers,
}: BreakdownAnalyticsProps) => {
  const formatCurrency = (amount: number) => `£${Number(amount).toFixed(2)}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-slate-900/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6 hover:border-slate-700/50 transition-all duration-300">
        <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <span className="text-blue-400">📋</span>
          Orders by Status
        </h3>
        <div className="space-y-4">
          {ordersByStatus.map((item) => (
            <div key={item.status} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-300 capitalize">{item.status}</span>
                <span className="text-slate-100 font-semibold">{item.count} ({item.percentage.toFixed(1)}%)</span>
              </div>
              <div className="w-full bg-slate-800/50 rounded-full h-3 overflow-hidden">
                <div
                  className="h-3 rounded-full transition-all duration-500 shadow-lg"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: item.color,
                    boxShadow: `0 0 10px ${item.color}40`,
                  }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-900/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6 hover:border-slate-700/50 transition-all duration-300">
        <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <span className="text-emerald-400">💰</span>
          Revenue by Store
        </h3>
        <div className="space-y-4">
          {revenueByStore.map((store) => (
            <div key={store.storeId} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-300">{store.storeName}</span>
                <span className="text-slate-100 font-semibold">
                  {formatCurrency(store.revenue)} ({store.percentage.toFixed(1)}%)
                </span>
              </div>
              <div className="w-full bg-slate-800/50 rounded-full h-3 overflow-hidden">
                <div
                  className="h-3 rounded-full transition-all duration-500 shadow-lg"
                  style={{
                    width: `${store.percentage}%`,
                    backgroundColor: '#3B82F6',
                    boxShadow: `0 0 10px #3B82F640`,
                  }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-900/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6 hover:border-slate-700/50 transition-all duration-300">
        <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <span className="text-purple-400">🌍</span>
          Top Cities
        </h3>
        <div className="space-y-3">
          {topCities.length > 0 ? (
            topCities.map((city, index) => (
              <div key={city.city} className="flex items-center justify-between p-3 rounded-xl bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-300 group">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center text-sm font-bold text-white shadow-lg group-hover:scale-110 transition-transform">
                    {index + 1}
                  </div>
                  <span className="font-medium text-slate-200">{city.city}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-slate-100">{city.orderCount} orders</div>
                  <div className="text-xs text-slate-400">{city.percentage.toFixed(1)}%</div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <div className="text-4xl mb-3 opacity-50">🌍</div>
              <p className="text-sm text-slate-500">No city data available</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-slate-900/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6 hover:border-slate-700/50 transition-all duration-300">
        <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <span className="text-emerald-400">👥</span>
          Customer Loyalty
        </h3>
        <div className="flex flex-col items-center justify-center py-4">
          <div className="relative w-48 h-48">
            <svg className="w-full h-full transform -rotate-90">
              <defs>
                <linearGradient id="loyaltyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
              </defs>
              <circle
                cx="96"
                cy="96"
                r="80"
                stroke="#1e293b"
                strokeWidth="16"
                fill="none"
              />
              <circle
                cx="96"
                cy="96"
                r="80"
                stroke="url(#loyaltyGradient)"
                strokeWidth="16"
                fill="none"
                strokeDasharray={`${(repeatCustomerPercentage / 100) * 502.65} 502.65`}
                strokeLinecap="round"
                className="drop-shadow-lg"
                style={{ filter: 'drop-shadow(0 0 10px #10b98140)' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-4xl font-bold text-emerald-400">{repeatCustomerPercentage.toFixed(1)}%</div>
              <div className="text-sm text-slate-400 mt-1">Repeat Rate</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6 mt-6 w-full">
            <div className="text-center p-3 rounded-xl bg-slate-800/30">
              <div className="text-2xl font-bold text-slate-100">{totalCustomers}</div>
              <div className="text-xs text-slate-400 mt-1">Total Customers</div>
            </div>
            <div className="text-center p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <div className="text-2xl font-bold text-emerald-400">{repeatCustomers}</div>
              <div className="text-xs text-emerald-400/70 mt-1">Repeat Customers</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

BreakdownAnalytics.displayName = 'BreakdownAnalytics';

export default BreakdownAnalytics;
