'use client';

import { useState, useEffect } from 'react';
import { procurementEventsService, ProcurementEvent } from '@/lib/services/suppliers/procurementEventsService';

export default function ProcurementEventFeed() {
  const [events, setEvents] = useState<ProcurementEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEvents();
    const interval = setInterval(loadEvents, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadEvents = async () => {
    const data = await procurementEventsService.getRecentEvents(20);
    setEvents(data);
    setLoading(false);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'success': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'warning': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'error': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    }
  };

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'stock_zero': return '📉';
      case 'backorder_created': return '🔄';
      case 'po_draft_generated': return '📝';
      case 'po_created': return '✅';
      case 'po_sent': return '📤';
      case 'po_received': return '📦';
      case 'stock_replenished': return '📈';
      case 'alert_created': return '⚠️';
      case 'price_change': return '💰';
      default: return '📊';
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Live Activity Feed</h3>
        <button
          onClick={loadEvents}
          className="text-xs text-cyan-400 hover:text-cyan-300"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <div className="inline-block w-6 h-6 border-3 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {events.map((event) => (
            <div
              key={event.id}
              className={`p-3 rounded-lg border ${getSeverityColor(event.severity)} ${
                !event.is_read ? 'font-medium' : 'opacity-70'
              }`}
            >
              <div className="flex items-start gap-2">
                <span className="text-xl">{getEventIcon(event.event_type)}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-white font-medium">{event.title}</p>
                    <span className="text-xs text-slate-400 whitespace-nowrap">
                      {formatTime(event.created_at)}
                    </span>
                  </div>
                  {event.description && (
                    <p className="text-xs text-slate-400 mt-1">{event.description}</p>
                  )}
                </div>
              </div>
            </div>
          ))}

          {events.length === 0 && (
            <div className="text-center py-8 text-slate-400">
              No recent activity
            </div>
          )}
        </div>
      )}
    </div>
  );
}
