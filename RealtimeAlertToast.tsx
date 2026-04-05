'use client';

import { useState, useEffect } from 'react';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export interface AlertToast {
  id: string;
  type: AlertType;
  message: string;
  title?: string;
  duration?: number;
}

interface RealtimeAlertToastProps {
  alerts: AlertToast[];
  onDismiss: (id: string) => void;
}

export default function RealtimeAlertToast({ alerts, onDismiss }: RealtimeAlertToastProps) {
  const [visibleAlerts, setVisibleAlerts] = useState<AlertToast[]>([]);

  useEffect(() => {
    setVisibleAlerts(alerts);

    alerts.forEach((alert) => {
      const duration = alert.duration || 5000;
      const timer = setTimeout(() => {
        onDismiss(alert.id);
      }, duration);

      return () => clearTimeout(timer);
    });
  }, [alerts, onDismiss]);

  const getAlertStyles = (type: AlertType) => {
    switch (type) {
      case 'success':
        return {
          bg: 'bg-emerald-500/10 border-emerald-500/30',
          icon: '✓',
          iconBg: 'bg-emerald-500/20 text-emerald-400',
          text: 'text-emerald-400',
        };
      case 'error':
        return {
          bg: 'bg-rose-500/10 border-rose-500/30',
          icon: '✕',
          iconBg: 'bg-rose-500/20 text-rose-400',
          text: 'text-rose-400',
        };
      case 'warning':
        return {
          bg: 'bg-yellow-500/10 border-yellow-500/30',
          icon: '⚠',
          iconBg: 'bg-yellow-500/20 text-yellow-400',
          text: 'text-yellow-400',
        };
      case 'info':
        return {
          bg: 'bg-cyan-500/10 border-cyan-500/30',
          icon: 'ℹ',
          iconBg: 'bg-cyan-500/20 text-cyan-400',
          text: 'text-cyan-400',
        };
    }
  };

  if (visibleAlerts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-3 max-w-md">
      {visibleAlerts.map((alert) => {
        const styles = getAlertStyles(alert.type);
        return (
          <div
            key={alert.id}
            className={`${styles.bg} backdrop-blur-xl border rounded-xl p-4 shadow-2xl animate-slide-in-right`}
          >
            <div className="flex items-start gap-3">
              <div className={`${styles.iconBg} rounded-lg p-2 flex items-center justify-center w-8 h-8 flex-shrink-0`}>
                <span className="text-lg">{styles.icon}</span>
              </div>
              <div className="flex-1 min-w-0">
                {alert.title && (
                  <h4 className={`${styles.text} font-semibold text-sm mb-1`}>
                    {alert.title}
                  </h4>
                )}
                <p className="text-slate-300 text-sm">{alert.message}</p>
              </div>
              <button
                onClick={() => onDismiss(alert.id)}
                className="text-slate-400 hover:text-slate-200 transition-colors flex-shrink-0"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
