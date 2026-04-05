'use client';

import { useState, memo } from 'react';

interface HeatmapData {
  day: string;
  hour: number;
  count: number;
}

interface ActivityHeatmapProps {
  data: HeatmapData[];
}

const ActivityHeatmap = memo(({ data }: ActivityHeatmapProps) => {
  const [hoveredCell, setHoveredCell] = useState<HeatmapData | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const maxCount = Math.max(...data.map(d => d.count), 1);

  const getIntensity = (count: number) => {
    const intensity = count / maxCount;
    if (intensity === 0) return 'bg-slate-800/30';
    if (intensity < 0.2) return 'bg-cyan-900/40';
    if (intensity < 0.4) return 'bg-cyan-700/60';
    if (intensity < 0.6) return 'bg-cyan-600/80';
    if (intensity < 0.8) return 'bg-cyan-500';
    return 'bg-cyan-400';
  };

  const getCellData = (day: string, hour: number): HeatmapData => {
    return data.find(d => d.day === day && d.hour === hour) || { day, hour, count: 0 };
  };

  const handleMouseMove = (e: React.MouseEvent, cellData: HeatmapData) => {
    setHoveredCell(cellData);
    setMousePosition({ x: e.clientX, y: e.clientY });
  };

  const handleMouseLeave = () => {
    setHoveredCell(null);
  };

  const formatHour = (hour: number) => {
    if (hour === 0) return '12am';
    if (hour < 12) return `${hour}am`;
    if (hour === 12) return '12pm';
    return `${hour - 12}pm`;
  };

  return (
    <div className="bg-slate-900/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6 hover:border-slate-700/50 transition-all duration-300">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-200 mb-2 flex items-center gap-2">
          <span className="text-orange-400">🔥</span>
          Order Activity Heatmap
        </h3>
        <p className="text-sm text-slate-400">Identify peak order times throughout the week</p>
      </div>

      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          <div className="flex gap-2">
            <div className="flex flex-col justify-between pt-8 pr-2">
              {days.map(day => (
                <div key={day} className="h-8 flex items-center text-xs font-medium text-slate-400">
                  {day}
                </div>
              ))}
            </div>

            <div className="flex-1">
              <div className="flex gap-1 mb-2">
                {hours.map(hour => (
                  hour % 4 === 0 && (
                    <div key={hour} className="text-xs text-slate-400 w-8 text-center">
                      {formatHour(hour)}
                    </div>
                  )
                ))}
              </div>

              <div className="space-y-1">
                {days.map(day => (
                  <div key={day} className="flex gap-1">
                    {hours.map(hour => {
                      const cellData = getCellData(day, hour);
                      return (
                        <div
                          key={`${day}-${hour}`}
                          className={`w-8 h-8 rounded-lg cursor-pointer transition-all hover:ring-2 hover:ring-cyan-400 hover:scale-110 ${getIntensity(cellData.count)}`}
                          onMouseMove={(e) => handleMouseMove(e, cellData)}
                          onMouseLeave={handleMouseLeave}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2">
            <span className="text-xs text-slate-400">Less</span>
            <div className="flex gap-1">
              <div className="w-4 h-4 bg-slate-800/30 border border-slate-700/50 rounded"></div>
              <div className="w-4 h-4 bg-cyan-900/40 rounded"></div>
              <div className="w-4 h-4 bg-cyan-700/60 rounded"></div>
              <div className="w-4 h-4 bg-cyan-600/80 rounded"></div>
              <div className="w-4 h-4 bg-cyan-500 rounded"></div>
              <div className="w-4 h-4 bg-cyan-400 rounded shadow-lg shadow-cyan-400/50"></div>
            </div>
            <span className="text-xs text-slate-400">More</span>
          </div>
        </div>
      </div>

      {hoveredCell && (
        <div
          className="fixed bg-slate-900 border border-cyan-500/30 text-white text-xs rounded-xl px-3 py-2 pointer-events-none z-50 shadow-2xl shadow-cyan-500/20 backdrop-blur-xl"
          style={{
            left: `${mousePosition.x + 10}px`,
            top: `${mousePosition.y - 10}px`,
            transform: 'translateY(-100%)',
          }}
        >
          <div className="font-semibold text-cyan-400">{hoveredCell.day} at {formatHour(hoveredCell.hour)}</div>
          <div className="text-slate-300 mt-1">{hoveredCell.count} orders</div>
        </div>
      )}
    </div>
  );
});

ActivityHeatmap.displayName = 'ActivityHeatmap';

export default ActivityHeatmap;
