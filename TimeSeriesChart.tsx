'use client';

import { useEffect, useRef, useState, memo } from 'react';

interface DataPoint {
  date: string;
  revenue: number;
  orders: number;
  profit: number;
}

interface TimeSeriesChartProps {
  data: DataPoint[];
  timeRange: string;
}

type MetricKey = 'revenue' | 'orders' | 'profit';

const TimeSeriesChart = memo(({ data, timeRange }: TimeSeriesChartProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeMetrics, setActiveMetrics] = useState<Set<MetricKey>>(new Set<MetricKey>(['revenue', 'orders', 'profit']));
  const [hoveredPoint, setHoveredPoint] = useState<{ index: number; x: number; y: number } | null>(null);

  const toggleMetric = (metric: MetricKey) => {
    const newMetrics = new Set(activeMetrics);
    if (newMetrics.has(metric)) {
      if (newMetrics.size > 1) {
        newMetrics.delete(metric);
      }
    } else {
      newMetrics.add(metric);
    }
    setActiveMetrics(newMetrics);
  };

  const formatCurrency = (amount: number) => `£${Number(amount).toFixed(2)}`;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    if (timeRange === 'today' || timeRange === '7days') {
      return date.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
    } else if (timeRange === 'month' || timeRange === '30days') {
      return date.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
    }
    return date.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.scale(dpr, dpr);

    const padding = { top: 20, right: 20, bottom: 40, left: 60 };
    const chartWidth = rect.width - padding.left - padding.right;
    const chartHeight = rect.height - padding.top - padding.bottom;

    ctx.clearRect(0, 0, rect.width, rect.height);

    const metrics = [
      { key: 'revenue' as MetricKey, color: '#2563eb', label: 'Revenue' },
      { key: 'orders' as MetricKey, color: '#10b981', label: 'Orders' },
      { key: 'profit' as MetricKey, color: '#f59e0b', label: 'Profit' },
    ];

    const getMaxValue = (key: MetricKey) => Math.max(...data.map(d => d[key]), 1);

    metrics.forEach(metric => {
      if (!activeMetrics.has(metric.key)) return;

      const maxValue = getMaxValue(metric.key);
      const points: { x: number; y: number }[] = [];

      data.forEach((point, i) => {
        const x = padding.left + (i / (data.length - 1)) * chartWidth;
        const y = padding.top + chartHeight - (point[metric.key] / maxValue) * chartHeight;
        points.push({ x, y });
      });

      ctx.strokeStyle = metric.color;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      points.forEach((point, i) => {
        if (i === 0) {
          ctx.moveTo(point.x, point.y);
        } else {
          const prevPoint = points[i - 1];
          const cpx = (prevPoint.x + point.x) / 2;
          ctx.bezierCurveTo(cpx, prevPoint.y, cpx, point.y, point.x, point.y);
        }
      });
      ctx.stroke();

      points.forEach((point, i) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = metric.color;
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    });

    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top + chartHeight);
    ctx.lineTo(padding.left + chartWidth, padding.top + chartHeight);
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';

    const step = Math.ceil(data.length / 6);
    data.forEach((point, i) => {
      if (i % step === 0 || i === data.length - 1) {
        const x = padding.left + (i / (data.length - 1)) * chartWidth;
        ctx.fillText(formatDate(point.date), x, padding.top + chartHeight + 25);
      }
    });

  }, [data, activeMetrics, timeRange]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const padding = { left: 60, right: 20 };
    const chartWidth = rect.width - padding.left - padding.right;

    const index = Math.round(((x - padding.left) / chartWidth) * (data.length - 1));

    if (index >= 0 && index < data.length) {
      setHoveredPoint({ index, x: e.clientX, y: e.clientY });
    } else {
      setHoveredPoint(null);
    }
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Performance Trends</h3>
        <div className="flex gap-4">
          <button
            onClick={() => toggleMetric('revenue')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeMetrics.has('revenue')
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-500'
            }`}
          >
            <span className="w-3 h-3 rounded-full bg-blue-600"></span>
            Revenue
          </button>
          <button
            onClick={() => toggleMetric('orders')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeMetrics.has('orders')
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-500'
            }`}
          >
            <span className="w-3 h-3 rounded-full bg-green-600"></span>
            Orders
          </button>
          <button
            onClick={() => toggleMetric('profit')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeMetrics.has('profit')
                ? 'bg-orange-100 text-orange-700'
                : 'bg-gray-100 text-gray-500'
            }`}
          >
            <span className="w-3 h-3 rounded-full bg-orange-600"></span>
            Profit
          </button>
        </div>
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="w-full h-80 cursor-crosshair"
          style={{ width: '100%', height: '320px' }}
        />

        {hoveredPoint && data[hoveredPoint.index] && (
          <div
            className="fixed bg-gray-900 text-white text-xs rounded-lg px-3 py-2 pointer-events-none z-50 shadow-xl"
            style={{
              left: `${hoveredPoint.x + 10}px`,
              top: `${hoveredPoint.y - 10}px`,
              transform: 'translateY(-100%)',
            }}
          >
            <div className="font-semibold mb-1">{formatDate(data[hoveredPoint.index].date)}</div>
            {activeMetrics.has('revenue') && (
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                <span>Revenue: {formatCurrency(data[hoveredPoint.index].revenue)}</span>
              </div>
            )}
            {activeMetrics.has('orders') && (
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-600"></span>
                <span>Orders: {data[hoveredPoint.index].orders}</span>
              </div>
            )}
            {activeMetrics.has('profit') && (
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-orange-600"></span>
                <span>Profit: {formatCurrency(data[hoveredPoint.index].profit)}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

TimeSeriesChart.displayName = 'TimeSeriesChart';

export default TimeSeriesChart;
