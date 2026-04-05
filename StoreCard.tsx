import { memo, useMemo, useCallback } from 'react';
import { StoreStats } from '@/lib/services/storeStatsService';
import StoreBadge from './StoreBadge';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store/useStore';

interface StoreCardProps {
  stats: StoreStats;
}

const StoreCard = memo(({ stats }: StoreCardProps) => {
  const router = useRouter();
  const { setSelectedStore } = useStore();

  const formatCurrency = useCallback((amount: number) => `£${Number(amount).toFixed(2)}`, []);

  const handleClick = useCallback(() => {
    setSelectedStore({
      id: stats.storeId,
      name: stats.storeName,
      slug: stats.storeSlug,
      max_display_stock: 5,
      created_at: '',
    });
    router.push(`/stores/${stats.storeId}`);
  }, [stats.storeId, stats.storeName, stats.storeSlug, router, setSelectedStore]);

  const { totalInventory, healthPercentage, healthColor, needsRestock, glowColor } = useMemo(() => {
    const total = stats.activeProducts + stats.lowStockCount + stats.outOfStockCount;
    const healthy = stats.activeProducts;
    const percentage = total > 0 ? (healthy / total) * 100 : 100;

    const color = percentage >= 80 ? 'emerald' : percentage >= 50 ? 'orange' : 'rose';
    const restock = stats.lowStockCount + stats.outOfStockCount;
    const glow = stats.storeSlug === 'kutcherry-general-store' ? 'cyan' : 'blue';

    return {
      totalInventory: total,
      healthPercentage: percentage,
      healthColor: color,
      needsRestock: restock,
      glowColor: glow,
    };
  }, [stats.activeProducts, stats.lowStockCount, stats.outOfStockCount, stats.storeSlug]);

  return (
    <div
      onClick={handleClick}
      className={`relative bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6 hover:border-${glowColor}-500/50 hover:shadow-2xl hover:shadow-${glowColor}-500/20 transition-all duration-300 cursor-pointer group hover:scale-[1.02]`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-lg font-bold text-slate-100 group-hover:text-${glowColor}-400 transition-colors`}>
          {stats.storeName}
        </h3>
        <StoreBadge
          store={{ name: stats.storeName, slug: stats.storeSlug }}
          size="md"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-slate-400 mb-1 uppercase tracking-wider">Products</p>
          <p className="text-2xl font-bold text-slate-100">{stats.activeProducts}</p>
          <p className="text-xs text-slate-500">of {stats.totalProducts}</p>
        </div>

        <div>
          <p className="text-xs text-slate-400 mb-1 uppercase tracking-wider">Orders</p>
          <p className="text-2xl font-bold text-slate-100">{stats.totalOrders}</p>
          {stats.pendingOrders > 0 && (
            <p className="text-xs text-orange-400">{stats.pendingOrders} pending</p>
          )}
        </div>

        <div className="col-span-2">
          <p className="text-xs text-slate-400 mb-1 uppercase tracking-wider">Revenue</p>
          <p className="text-2xl font-bold text-emerald-400">{formatCurrency(stats.totalRevenue)}</p>
        </div>

        <div>
          <p className="text-xs text-slate-400 mb-1 uppercase tracking-wider">Low Stock</p>
          <p className={`text-xl font-bold ${stats.lowStockCount > 0 ? 'text-orange-400' : 'text-slate-600'}`}>
            {stats.lowStockCount}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-400 mb-1 uppercase tracking-wider">Out of Stock</p>
          <p className={`text-xl font-bold ${stats.outOfStockCount > 0 ? 'text-rose-400' : 'text-slate-600'}`}>
            {stats.outOfStockCount}
          </p>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-800/50">
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-400">Stock Health</span>
            <span className={`font-semibold text-${healthColor}-400`}>
              {healthPercentage.toFixed(0)}%
            </span>
          </div>
          <div className="w-full bg-slate-800/50 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-500 bg-gradient-to-r ${
                healthColor === 'emerald'
                  ? 'from-emerald-500 to-emerald-400'
                  : healthColor === 'orange'
                  ? 'from-orange-500 to-orange-400'
                  : 'from-rose-500 to-rose-400'
              }`}
              style={{ width: `${healthPercentage}%` }}
            ></div>
          </div>
        </div>

        {needsRestock > 0 && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-orange-500/10 border border-orange-500/20 mb-3">
            <span className="text-orange-400 text-sm">⚠</span>
            <span className="text-xs text-orange-400 font-medium">
              {needsRestock} items need restock
            </span>
          </div>
        )}

        <p className={`text-sm text-${glowColor}-400 group-hover:text-${glowColor}-300 font-medium flex items-center gap-1`}>
          View Store Details
          <span className="group-hover:translate-x-1 transition-transform">→</span>
        </p>
      </div>
    </div>
  );
});

StoreCard.displayName = 'StoreCard';

export default StoreCard;
