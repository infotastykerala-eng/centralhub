'use client';

import { useState, useEffect } from 'react';
import { CashflowPredictionService } from '@/lib/services/banking/cashflowPredictionService';
import { designTokens } from '@/lib/design-system';
import { formatCurrency } from '@/lib/utils/currency';

interface CashflowPredictionWidgetProps {
  storeId: string;
  days?: number;
}

export default function CashflowPredictionWidget({ storeId, days = 30 }: CashflowPredictionWidgetProps) {
  const [predictions, setPredictions] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);
  const [riskLevel, setRiskLevel] = useState<'safe' | 'watch' | 'risk'>('safe');
  const [isLoading, setIsLoading] = useState(true);
  const [viewDays, setViewDays] = useState(7);

  useEffect(() => {
    if (storeId) {
      loadData();
    }
  }, [storeId]);

  const loadData = async () => {
    setIsLoading(true);
    const [predictionsData, insightsData] = await Promise.all([
      CashflowPredictionService.getPredictions(storeId, days),
      CashflowPredictionService.getInsights(storeId),
    ]);

    setPredictions(predictionsData);
    setInsights(insightsData);

    if (predictionsData.length > 0) {
      const risk = CashflowPredictionService.getRiskLevel(predictionsData);
      setRiskLevel(risk);
    }

    setIsLoading(false);
  };

  const getRiskIndicator = () => {
    const colors = {
      safe: { bg: 'bg-emerald-500/20', text: 'text-emerald-400', icon: '🟢' },
      watch: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', icon: '🟡' },
      risk: { bg: 'bg-red-500/20', text: 'text-red-400', icon: '🔴' },
    };
    const config = colors[riskLevel];
    return (
      <div className={`${config.bg} rounded-xl p-4 text-center`}>
        <div className="text-3xl mb-2">{config.icon}</div>
        <div className={`${config.text} font-semibold uppercase text-sm`}>
          {riskLevel}
        </div>
      </div>
    );
  };

  const getInsightIcon = (type: string) => {
    return type === 'warning' ? '⚠️' : type === 'success' ? '✅' : 'ℹ️';
  };

  const getInsightColor = (type: string) => {
    return type === 'warning'
      ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300'
      : type === 'success'
      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
      : 'bg-blue-500/10 border-blue-500/30 text-blue-300';
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  if (isLoading) {
    return (
      <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-slate-700 rounded w-1/2"></div>
          <div className="h-32 bg-slate-700 rounded"></div>
        </div>
      </div>
    );
  }

  const displayPredictions = predictions.slice(0, viewDays);

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/20 backdrop-blur-xl rounded-2xl border border-blue-800/50 p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">📊</span>
              <h3 className={designTokens.typography.cardTitle}>Cashflow Forecast</h3>
            </div>
            <p className={designTokens.typography.body}>
              AI-powered prediction based on historical trends
            </p>
          </div>
          {getRiskIndicator()}
        </div>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setViewDays(7)}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              viewDays === 7
                ? 'bg-blue-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            7 Days
          </button>
          <button
            onClick={() => setViewDays(14)}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              viewDays === 14
                ? 'bg-blue-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            14 Days
          </button>
          <button
            onClick={() => setViewDays(30)}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
              viewDays === 30
                ? 'bg-blue-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            30 Days
          </button>
        </div>

        <div className="space-y-2">
          {displayPredictions.map((prediction, idx) => {
            const isLowBalance = prediction.predicted_balance < 1000;
            return (
              <div
                key={idx}
                className={`p-3 rounded-xl ${
                  isLowBalance
                    ? 'bg-red-500/10 border border-red-500/30'
                    : 'bg-slate-800/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className="text-slate-400 text-sm font-medium">
                        {formatDate(prediction.prediction_date)}
                      </span>
                      <span className="text-xs text-slate-500">
                        {(prediction.confidence_score * 100).toFixed(0)}% confidence
                      </span>
                    </div>
                    <div className="flex gap-4 mt-1">
                      <span className="text-xs text-emerald-400">
                        +{formatCurrency(prediction.predicted_inflow, 'GBP')} in
                      </span>
                      <span className="text-xs text-red-400">
                        -{formatCurrency(prediction.predicted_outflow, 'GBP')} out
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-semibold ${
                      isLowBalance ? 'text-red-400' : 'text-slate-200'
                    }`}>
                      {formatCurrency(prediction.predicted_balance, 'GBP')}
                    </div>
                    {isLowBalance && (
                      <span className="text-xs text-red-400 font-medium">Low Balance</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {insights.length > 0 && (
        <div className="bg-gradient-to-br from-slate-900/50 to-slate-800/30 backdrop-blur-xl rounded-2xl border border-slate-800/50 p-6">
          <h4 className={`${designTokens.typography.cardTitle} mb-4`}>
            AI Insights
          </h4>
          <div className="space-y-2">
            {insights.map((insight, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border ${getInsightColor(insight.type)}`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-xl">{getInsightIcon(insight.type)}</span>
                  <div className="flex-1">
                    <p className="font-medium">{insight.message}</p>
                    {insight.severity === 'high' && (
                      <span className="text-xs font-medium mt-1 inline-block px-2 py-1 bg-red-500/20 text-red-400 rounded">
                        High Priority
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
