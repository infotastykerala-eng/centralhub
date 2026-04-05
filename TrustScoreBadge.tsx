'use client';

import { useState } from 'react';
import { TrustScoreService } from '@/lib/services/integrity/trustScoreService';

interface TrustScoreBadgeProps {
  score: number;
  status: 'reliable' | 'warning' | 'unreliable';
  metricName: string;
  issues?: string[];
  showDetails?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export default function TrustScoreBadge({
  score,
  status,
  metricName,
  issues = [],
  showDetails = false,
  size = 'md',
}: TrustScoreBadgeProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  const getStatusColor = () => {
    switch (status) {
      case 'reliable':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'unreliable':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'reliable':
        return '🟢';
      case 'warning':
        return '🟡';
      case 'unreliable':
        return '🔴';
      default:
        return '⚪';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'reliable':
        return 'Reliable';
      case 'warning':
        return 'Warning';
      case 'unreliable':
        return 'Unreliable';
      default:
        return 'Unknown';
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'text-xs px-2 py-1';
      case 'lg':
        return 'text-base px-4 py-2';
      default:
        return 'text-sm px-3 py-1.5';
    }
  };

  const shouldBlur = score < 70;

  return (
    <div className="relative inline-block">
      <div
        className={`inline-flex items-center gap-2 rounded-lg border font-medium ${getStatusColor()} ${getSizeClasses()}`}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <span>{getStatusIcon()}</span>
        <span>{score.toFixed(0)}%</span>
        {showDetails && (
          <>
            <span className="opacity-50">|</span>
            <span>{getStatusText()}</span>
          </>
        )}
      </div>

      {showTooltip && (
        <div className="absolute z-50 bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 p-4 bg-slate-800 border border-slate-700 rounded-lg shadow-xl">
          <div className="text-white font-semibold mb-2">{metricName}</div>

          <div className="mb-3">
            <div className="text-xs text-slate-400 mb-1">Trust Score</div>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-slate-700 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${
                    status === 'reliable'
                      ? 'bg-green-500'
                      : status === 'warning'
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${score}%` }}
                />
              </div>
              <span className="text-white font-bold text-sm">{score.toFixed(1)}%</span>
            </div>
          </div>

          {issues.length > 0 && (
            <div className="border-t border-slate-700 pt-3">
              <div className="text-xs font-semibold text-slate-300 mb-2">Issues Detected:</div>
              <ul className="space-y-1">
                {issues.slice(0, 3).map((issue, index) => (
                  <li key={index} className="text-xs text-slate-400 flex items-start gap-1">
                    <span className="text-red-400 mt-0.5">•</span>
                    <span>{issue}</span>
                  </li>
                ))}
              </ul>
              {issues.length > 3 && (
                <div className="text-xs text-slate-500 mt-1">
                  +{issues.length - 3} more issues
                </div>
              )}
            </div>
          )}

          {shouldBlur && (
            <div className="border-t border-slate-700 pt-3 mt-3">
              <div className="text-xs text-yellow-400 font-medium">
                ⚠️ Low Reliability - Data may not be accurate
              </div>
            </div>
          )}

          <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-slate-800 border-r border-b border-slate-700"></div>
        </div>
      )}
    </div>
  );
}

export function TrustScoreInline({
  score,
  metricName,
}: {
  score: number;
  metricName: string;
}) {
  const badge = TrustScoreService.getTrustStatusBadge(score);
  const shouldDisplay = TrustScoreService.shouldDisplayMetric(score);

  if (!shouldDisplay) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg text-sm font-medium">
        <span>🔴</span>
        <span>⚠️ Not Connected</span>
      </div>
    );
  }

  return (
    <TrustScoreBadge
      score={score}
      status={score >= 90 ? 'reliable' : score >= 70 ? 'warning' : 'unreliable'}
      metricName={metricName}
      showDetails={false}
      size="sm"
    />
  );
}

export function DataWithTrustScore({
  value,
  score,
  metricName,
  unit = '',
  blurIfUnreliable = true,
}: {
  value: string | number;
  score: number;
  metricName: string;
  unit?: string;
  blurIfUnreliable?: boolean;
}) {
  const shouldBlur = blurIfUnreliable && score < 70;

  return (
    <div className="inline-flex items-center gap-2">
      <span className={shouldBlur ? 'blur-sm select-none' : ''}>
        {value}{unit}
      </span>
      <TrustScoreBadge
        score={score}
        status={score >= 90 ? 'reliable' : score >= 70 ? 'warning' : 'unreliable'}
        metricName={metricName}
        size="sm"
      />
    </div>
  );
}
