'use client';

import { memo, useEffect, useState, useCallback, useMemo } from 'react';
import { IntelligentAIService, AIInsight } from '@/lib/services/intelligentAIService';

type TabType = 'all' | 'stock' | 'pricing' | 'sales';

const IntelligentAIPanel = memo(() => {
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const loadInsights = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await IntelligentAIService.getInsightsByCategory(activeTab);
      setInsights(data.filter(insight => !dismissedIds.has(insight.id)));
    } catch (error) {
      console.error('Error loading insights:', error);
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, dismissedIds]);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    try {
      await loadInsights();
    } finally {
      setIsGenerating(false);
    }
  }, [loadInsights]);

  const handleDismiss = useCallback((insightId: string) => {
    setDismissedIds(prev => new Set(prev).add(insightId));
    setInsights(prev => prev.filter(i => i.id !== insightId));
  }, []);

  const handleApply = useCallback(async (insight: AIInsight) => {
    await IntelligentAIService.applyInsight(insight);
    if (insight.actionData?.type === 'navigate' && insight.actionData.path) {
      window.location.href = insight.actionData.path;
    }
  }, []);

  const getPriorityColor = useCallback((priority: string) => {
    switch (priority) {
      case 'critical': return { bg: 'bg-rose-500/10', border: 'border-rose-500/30', text: 'text-rose-400', icon: '🚨' };
      case 'high': return { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-400', icon: '⚠️' };
      case 'medium': return { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', icon: 'ℹ️' };
      case 'low': return { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400', icon: '💡' };
      default: return { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400', icon: '💡' };
    }
  }, []);

  const getCategoryIcon = useCallback((category: string) => {
    switch (category) {
      case 'stock': return '📦';
      case 'pricing': return '💰';
      case 'sales': return '📈';
      case 'inventory': return '🏭';
      default: return '🔍';
    }
  }, []);

  const tabs = useMemo(() => [
    { id: 'all' as TabType, label: 'All', icon: '🎯' },
    { id: 'stock' as TabType, label: 'Stock', icon: '📦' },
    { id: 'pricing' as TabType, label: 'Pricing', icon: '💰' },
    { id: 'sales' as TabType, label: 'Sales', icon: '📈' },
  ], []);

  const filteredInsights = useMemo(() => {
    return insights.filter(insight => !dismissedIds.has(insight.id));
  }, [insights, dismissedIds]);

  const insightCounts = useMemo(() => ({
    all: filteredInsights.length,
    stock: filteredInsights.filter(i => i.category === 'stock').length,
    pricing: filteredInsights.filter(i => i.category === 'pricing').length,
    sales: filteredInsights.filter(i => i.category === 'sales').length,
  }), [filteredInsights]);

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <span className="text-2xl">🤖</span>
              AI Insights
            </h2>
            <p className="text-xs text-slate-400 mt-1">Intelligent recommendations</p>
          </div>
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-lg transition-all hover:shadow-lg hover:shadow-purple-500/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isGenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <span>⚡</span>
                <span>Refresh</span>
              </>
            )}
          </button>
        </div>

        <div className="flex gap-2 mb-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg transition-all ${
                activeTab === tab.id
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30 shadow-lg'
                  : 'bg-slate-800/50 text-slate-400 border border-slate-700/50 hover:bg-slate-700/50'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              {insightCounts[tab.id] > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${
                  activeTab === tab.id ? 'bg-purple-500 text-white' : 'bg-slate-700 text-slate-300'
                }`}>
                  {insightCounts[tab.id]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-slate-800/30 rounded-xl p-4 animate-pulse">
                <div className="h-4 bg-slate-700/50 rounded w-3/4 mb-3"></div>
                <div className="h-3 bg-slate-700/50 rounded w-full mb-2"></div>
                <div className="h-3 bg-slate-700/50 rounded w-5/6"></div>
              </div>
            ))}
          </div>
        ) : filteredInsights.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4 opacity-50">🤖</div>
            <p className="text-slate-400 text-sm mb-4">No insights available</p>
            <button
              onClick={handleGenerate}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-lg transition-all hover:shadow-lg hover:shadow-purple-500/30"
            >
              Generate Insights
            </button>
          </div>
        ) : (
          filteredInsights.map((insight) => {
            const priorityStyle = getPriorityColor(insight.priority);
            const categoryIcon = getCategoryIcon(insight.category);

            return (
              <div
                key={insight.id}
                className={`${priorityStyle.bg} ${priorityStyle.border} border rounded-xl p-4 hover:scale-[1.02] transition-all duration-300 group`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{categoryIcon}</span>
                    <span className={`text-xs font-bold uppercase tracking-wider ${priorityStyle.text}`}>
                      {insight.priority}
                    </span>
                  </div>
                  <span className="text-2xl">{priorityStyle.icon}</span>
                </div>

                <h3 className={`font-bold text-sm mb-2 ${priorityStyle.text}`}>
                  {insight.title}
                </h3>

                <p className="text-xs text-slate-300 mb-3 leading-relaxed">
                  {insight.description}
                </p>

                {insight.metrics && (
                  <div className="mb-3 p-3 bg-slate-900/50 rounded-lg border border-slate-800/50">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {insight.metrics.current !== undefined && (
                        <div>
                          <span className="text-slate-500">Current:</span>
                          <span className="ml-2 text-slate-200 font-semibold">{insight.metrics.current}</span>
                        </div>
                      )}
                      {insight.metrics.suggested !== undefined && (
                        <div>
                          <span className="text-slate-500">Suggested:</span>
                          <span className="ml-2 text-emerald-400 font-semibold">{insight.metrics.suggested}</span>
                        </div>
                      )}
                      {insight.metrics.impact && (
                        <div className="col-span-2">
                          <span className="text-slate-500">Impact:</span>
                          <span className="ml-2 text-slate-200">{insight.metrics.impact}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  {insight.actionable && (
                    <button
                      onClick={() => handleApply(insight)}
                      className={`flex-1 px-3 py-2 ${priorityStyle.bg} border ${priorityStyle.border} ${priorityStyle.text} text-xs font-medium rounded-lg hover:scale-105 transition-all`}
                    >
                      {insight.actionLabel || 'Apply'}
                    </button>
                  )}
                  <button
                    onClick={() => handleDismiss(insight.id)}
                    className="px-3 py-2 bg-slate-800/50 border border-slate-700/50 text-slate-400 text-xs font-medium rounded-lg hover:bg-slate-700/50 transition-all"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.3);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(148, 163, 184, 0.3);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(148, 163, 184, 0.5);
        }
      `}</style>
    </div>
  );
});

IntelligentAIPanel.displayName = 'IntelligentAIPanel';

export default IntelligentAIPanel;
