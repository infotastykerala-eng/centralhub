'use client';

import { useEffect, useState, useMemo } from 'react';
import { AIInsightsService } from '@/lib/services/aiInsightsService';
import { AIInsight, AIAction, InsightSeverity, ActionType, InsightType } from '@/lib/types';

interface InsightCategory {
  id: string;
  title: string;
  icon: string;
  color: string;
  bgColor: string;
  borderColor: string;
  insights: AIInsight[];
  priority: number;
}

interface FixPlanItem {
  product_id: string;
  product_name: string;
  current_values: Record<string, any>;
  suggested_actions: {
    type: ActionType;
    value: any;
    description: string;
  }[];
  reason: string;
  approved: boolean;
}

type TabType = 'all' | 'stock' | 'pricing' | 'sales';

const ITEMS_PER_PAGE = 15;

export default function AIInsightsPanel() {
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [actions, setActions] = useState<AIAction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<InsightCategory | null>(null);
  const [fixPlan, setFixPlan] = useState<FixPlanItem[] | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [visibleCounts, setVisibleCounts] = useState<Record<string, number>>({});
  const [showUrgentOnly, setShowUrgentOnly] = useState(false);

  useEffect(() => {
    loadInsights();
  }, []);

  const loadInsights = async () => {
    setIsLoading(true);
    const insightsData = await AIInsightsService.getRecentInsights(1000);
    const actionsData = await AIInsightsService.getPendingActions();
    setInsights(insightsData);
    setActions(actionsData);
    setIsLoading(false);
  };

  const handleGenerateInsights = async () => {
    setIsGenerating(true);
    await AIInsightsService.generateInsights();
    await loadInsights();
    setIsGenerating(false);
  };

  const handleDismiss = async (insightId: string) => {
    await AIInsightsService.dismissInsight(insightId);
    await loadInsights();
  };

  const handleExecuteAction = async (actionId: string) => {
    const confirmed = confirm('Execute this AI-suggested action? This will modify your data.');
    if (!confirmed) return;

    const { success, message } = await AIInsightsService.executeAction(actionId);

    if (success) {
      alert('Action executed successfully!');
      await loadInsights();
    } else {
      alert(`Failed: ${message}`);
    }
  };

  const handleRejectAction = async (actionId: string) => {
    await AIInsightsService.rejectAction(actionId);
    await loadInsights();
  };

  const handleGenerateFixPlan = async (category: InsightCategory) => {
    setIsGeneratingPlan(true);
    const plan = await AIInsightsService.generateFixPlan(category.insights);
    setFixPlan(plan.map(item => ({ ...item, approved: true })));
    setIsGeneratingPlan(false);
  };

  const toggleApproval = (productId: string) => {
    if (!fixPlan) return;
    setFixPlan(fixPlan.map(item =>
      item.product_id === productId ? { ...item, approved: !item.approved } : item
    ));
  };

  const handleApproveAll = () => {
    if (!fixPlan) return;
    setFixPlan(fixPlan.map(item => ({ ...item, approved: true })));
  };

  const handleRejectAll = () => {
    if (!fixPlan) return;
    setFixPlan(fixPlan.map(item => ({ ...item, approved: false })));
  };

  const handleExecuteFixPlan = async () => {
    if (!fixPlan) return;

    const approvedItems = fixPlan
      .filter(item => item.approved)
      .map(item => ({
        product_id: item.product_id,
        product_name: item.product_name,
        actions: item.suggested_actions,
      }));

    if (approvedItems.length === 0) {
      alert('Please approve at least one action to execute');
      return;
    }

    const confirmed = confirm(
      `Execute ${approvedItems.length} approved actions? This will modify your inventory and pricing data.`
    );
    if (!confirmed) return;

    setIsExecuting(true);
    const result = await AIInsightsService.executeBulkActions(approvedItems);
    setIsExecuting(false);

    alert(`Execution complete!\n${result.success} actions succeeded, ${result.failed} failed.`);

    setFixPlan(null);
    await loadInsights();
  };

  const getSeverityIcon = (severity: InsightSeverity) => {
    const icons = {
      critical: '🚨',
      high: '⚠️',
      medium: '📊',
      low: 'ℹ️',
    };
    return icons[severity];
  };

  const getSeverityColor = (severity: InsightSeverity) => {
    const colors = {
      critical: 'bg-red-50 border-red-200 text-red-900',
      high: 'bg-orange-50 border-orange-200 text-orange-900',
      medium: 'bg-blue-50 border-blue-200 text-blue-900',
      low: 'bg-gray-50 border-gray-200 text-gray-900',
    };
    return colors[severity];
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      stock: '📦',
      sales: '📈',
      pricing: '💰',
      anomaly: '🔍',
      trend: '📉',
    };
    return icons[type] || '📋';
  };

  const getActionIcon = (actionType: string) => {
    const icons: Record<string, string> = {
      price_increase: '📈',
      price_decrease: '📉',
      restock: '📦',
      discontinue: '❌',
      promote: '⭐',
    };
    return icons[actionType] || '⚡';
  };

  const filteredInsights = useMemo(() => {
    if (activeTab === 'all') return insights;
    if (activeTab === 'stock') return insights.filter(i => i.type === 'stock');
    if (activeTab === 'pricing') return insights.filter(i => i.type === 'pricing');
    if (activeTab === 'sales') return insights.filter(i => i.type === 'sales' || i.type === 'anomaly' || i.type === 'trend');
    return insights;
  }, [insights, activeTab]);

  const groupedInsights = useMemo(() => {
    const outOfStock = filteredInsights.filter(
      (i) => i.type === 'stock' && i.data?.available === 0
    );
    const lowStock = filteredInsights.filter(
      (i) => i.type === 'stock' && i.data?.available !== undefined && i.data?.available > 0
    );
    const pricing = filteredInsights.filter((i) => i.type === 'pricing');
    const sales = filteredInsights.filter((i) => i.type === 'sales' || i.type === 'anomaly' || i.type === 'trend');

    const categories: InsightCategory[] = [];

    if (outOfStock.length > 0) {
      categories.push({
        id: 'out_of_stock',
        title: 'Out of Stock',
        icon: '🚨',
        color: 'text-red-700',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        insights: outOfStock,
        priority: 1,
      });
    }

    if (lowStock.length > 0) {
      categories.push({
        id: 'low_stock',
        title: 'Low Stock',
        icon: '⚠️',
        color: 'text-orange-700',
        bgColor: 'bg-orange-50',
        borderColor: 'border-orange-200',
        insights: lowStock,
        priority: 2,
      });
    }

    if (pricing.length > 0) {
      categories.push({
        id: 'pricing',
        title: 'Pricing Issues',
        icon: '💰',
        color: 'text-blue-700',
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
        insights: pricing,
        priority: 3,
      });
    }

    if (sales.length > 0) {
      categories.push({
        id: 'sales',
        title: 'Sales Insights',
        icon: '📈',
        color: 'text-green-700',
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200',
        insights: sales,
        priority: 4,
      });
    }

    return categories.sort((a, b) => a.priority - b.priority);
  }, [filteredInsights]);

  const summary = useMemo(() => ({
    critical: insights.filter((i) => i.severity === 'critical').length,
    high: insights.filter((i) => i.severity === 'high').length,
    medium: insights.filter((i) => i.severity === 'medium').length,
    low: insights.filter((i) => i.severity === 'low').length,
    stockCount: insights.filter((i) => i.type === 'stock').length,
    pricingCount: insights.filter((i) => i.type === 'pricing').length,
    salesCount: insights.filter((i) => i.type === 'sales' || i.type === 'anomaly' || i.type === 'trend').length,
  }), [insights]);

  const handleLoadMore = (categoryId: string) => {
    setVisibleCounts(prev => ({
      ...prev,
      [categoryId]: (prev[categoryId] || ITEMS_PER_PAGE) + ITEMS_PER_PAGE,
    }));
  };

  const handleGenerateBulkFixPlan = async (topN?: number) => {
    setIsGeneratingPlan(true);
    const insightsToFix = topN ? filteredInsights.slice(0, topN) : filteredInsights;
    const plan = await AIInsightsService.generateFixPlan(insightsToFix);
    setFixPlan(plan.map(item => ({ ...item, approved: true })));
    setIsGeneratingPlan(false);
  };

  const getPriorityLevel = (score: number): 'urgent' | 'important' | 'low' => {
    if (score >= 90) return 'urgent';
    if (score >= 70) return 'important';
    return 'low';
  };

  const getPriorityBadge = (score: number) => {
    const level = getPriorityLevel(score);
    const badges = {
      urgent: { bg: 'bg-red-100', text: 'text-red-700', label: 'Urgent', icon: '🚨' },
      important: { bg: 'bg-orange-100', text: 'text-orange-700', label: 'Important', icon: '⚠️' },
      low: { bg: 'bg-gray-100', text: 'text-gray-700', label: 'Low', icon: 'ℹ️' },
    };
    return badges[level];
  };

  const filteredActions = useMemo(() => {
    if (!showUrgentOnly) return actions;
    return actions.filter(a => a.priority_score >= 90);
  }, [actions, showUrgentOnly]);

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <img src="/image.png" alt="Kuttanzz" className="w-16 h-16 rounded-full object-cover mx-auto mb-3 animate-pulse" />
            <p className="text-gray-500 mt-4">Loading Kuttanzz insights...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      <div className="p-4 md:p-6 border-b border-gray-200">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <img src="/image.png" alt="Kuttanzz" className="w-10 h-10 rounded-full object-cover" />
            <div>
              <h2 className="text-xl font-bold text-gray-900">Kuttanzz Insights</h2>
              <p className="text-sm text-gray-500 mt-1">
                {insights.length} insights • {actions.length} actions
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {filteredInsights.length > 0 && (
              <>
                <button
                  onClick={() => handleGenerateBulkFixPlan(10)}
                  disabled={isGeneratingPlan}
                  className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium disabled:opacity-50"
                >
                  Fix Top 10
                </button>
                <button
                  onClick={() => handleGenerateBulkFixPlan()}
                  disabled={isGeneratingPlan}
                  className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50"
                >
                  Fix All
                </button>
              </>
            )}
            <button
              onClick={handleGenerateInsights}
              disabled={isGenerating}
              className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm font-medium"
            >
              {isGenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Analyzing...
                </>
              ) : (
                <>Ask Kuttanzz</>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="text-2xl font-bold text-red-700">{summary.critical}</div>
            <div className="text-xs text-red-600 font-medium">Critical</div>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
            <div className="text-2xl font-bold text-orange-700">{summary.high}</div>
            <div className="text-xs text-orange-600 font-medium">High Priority</div>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="text-2xl font-bold text-blue-700">{summary.medium}</div>
            <div className="text-xs text-blue-600 font-medium">Medium</div>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="text-2xl font-bold text-gray-700">{summary.low}</div>
            <div className="text-xs text-gray-600 font-medium">Low Priority</div>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All ({insights.length})
          </button>
          <button
            onClick={() => setActiveTab('stock')}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === 'stock'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Stock ({summary.stockCount})
          </button>
          <button
            onClick={() => setActiveTab('pricing')}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === 'pricing'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Pricing ({summary.pricingCount})
          </button>
          <button
            onClick={() => setActiveTab('sales')}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === 'sales'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Sales ({summary.salesCount})
          </button>
        </div>
      </div>

      <div className="p-4 md:p-6">
        {groupedInsights.length === 0 ? (
          <div className="text-center py-12">
            <img src="/image.png" alt="Kuttanzz" className="w-16 h-16 rounded-full object-cover mx-auto mb-4 opacity-50" />
            <p className="text-gray-500">No insights to display</p>
            <p className="text-sm text-gray-400 mt-1">Click Ask Kuttanzz to generate new insights</p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedInsights.map((category) => {
              const visibleCount = visibleCounts[category.id] || ITEMS_PER_PAGE;
              const visibleInsights = category.insights.slice(0, visibleCount);
              const hasMore = category.insights.length > visibleCount;

              return (
                <div
                  key={category.id}
                  className={`border-2 rounded-lg p-4 ${category.bgColor} ${category.borderColor}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{category.icon}</span>
                      <div>
                        <h3 className={`text-lg font-bold ${category.color}`}>{category.title}</h3>
                        <p className="text-sm text-gray-600">
                          Showing {visibleInsights.length} of {category.insights.length} items
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleGenerateFixPlan(category)}
                      disabled={isGeneratingPlan}
                      className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50"
                    >
                      Generate Fix
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {visibleInsights.map((insight) => (
                      <div key={insight.id} className="bg-white rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1">
                            <span className="text-sm">{getSeverityIcon(insight.severity)}</span>
                            {insight.severity === 'critical' && (
                              <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-semibold">
                                Critical
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => handleDismiss(insight.id)}
                            className="text-gray-400 hover:text-gray-600 text-xs"
                          >
                            ✕
                          </button>
                        </div>
                        <p className="font-medium text-gray-900 text-sm mb-1 line-clamp-2">
                          {insight.data?.product_name || insight.title}
                        </p>
                        <div className="text-xs text-gray-600 space-y-0.5">
                          {insight.data?.available !== undefined && (
                            <div>Stock: <span className="font-semibold">{insight.data.available} units</span></div>
                          )}
                          {insight.data?.variance_percentage !== undefined && (
                            <div>Variance: <span className="font-semibold">{insight.data.variance_percentage.toFixed(1)}%</span></div>
                          )}
                          {insight.data?.days_without_sales !== undefined && (
                            <div>No sales: <span className="font-semibold">{insight.data.days_without_sales} days</span></div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {hasMore && (
                    <div className="mt-4 text-center">
                      <button
                        onClick={() => handleLoadMore(category.id)}
                        className="px-6 py-2 bg-white border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                      >
                        Load More ({category.insights.length - visibleCount} remaining)
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {actions.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <img src="/image.png" alt="Kuttanzz" className="w-6 h-6 rounded-full object-cover" />
                Kuttanzz Suggestions ({filteredActions.length})
              </h3>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showUrgentOnly}
                  onChange={(e) => setShowUrgentOnly(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300"
                />
                <span className="text-sm text-gray-700">Show urgent only</span>
              </label>
            </div>
            <div className="space-y-2">
              {filteredActions.map((action) => {
                const priorityBadge = getPriorityBadge(action.priority_score);
                return (
                  <div
                    key={action.id}
                    className={`border-2 rounded-lg p-3 md:p-4 transition-all ${
                      action.priority_score >= 90
                        ? 'border-red-300 bg-gradient-to-r from-red-50 to-orange-50'
                        : action.priority_score >= 70
                        ? 'border-orange-300 bg-gradient-to-r from-orange-50 to-yellow-50'
                        : 'border-gray-200 bg-gradient-to-r from-blue-50 to-white'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 md:gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className="text-lg">{getActionIcon(action.action_type)}</span>
                          <h4 className="font-medium text-gray-900 text-sm md:text-base">{action.title}</h4>
                          <span className={`text-xs px-2 py-1 rounded-full font-semibold ${priorityBadge.bg} ${priorityBadge.text} flex items-center gap-1`}>
                            <span>{priorityBadge.icon}</span>
                            <span>{priorityBadge.label}</span>
                          </span>
                          <span className="text-xs font-bold text-gray-700 bg-white px-2 py-1 rounded border border-gray-300">
                            Score: {action.priority_score}
                          </span>
                        </div>
                        <p className="text-xs md:text-sm text-gray-600 mb-2">{action.description}</p>
                        {action.action_data && (
                          <div className="text-xs text-gray-500 mb-2">
                            {action.action_data.current_price && action.action_data.suggested_price && (
                              <span className="mr-4">
                                £{Number(action.action_data.current_price).toFixed(2)} → £
                                {Number(action.action_data.suggested_price).toFixed(2)}
                              </span>
                            )}
                            {action.action_data.suggested_quantity && (
                              <span>Quantity: {action.action_data.suggested_quantity}</span>
                            )}
                          </div>
                        )}
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                          <div className="bg-white bg-opacity-60 rounded px-2 py-1">
                            <span className="text-gray-600">Stock:</span>{' '}
                            <span className="font-semibold">{action.stock_urgency}</span>
                          </div>
                          <div className="bg-white bg-opacity-60 rounded px-2 py-1">
                            <span className="text-gray-600">Sales:</span>{' '}
                            <span className="font-semibold">{action.sales_velocity}</span>
                          </div>
                          <div className="bg-white bg-opacity-60 rounded px-2 py-1">
                            <span className="text-gray-600">Revenue:</span>{' '}
                            <span className="font-semibold">{action.revenue_impact}</span>
                          </div>
                          <div className="bg-white bg-opacity-60 rounded px-2 py-1">
                            <span className="text-gray-600">Trend:</span>{' '}
                            <span className="font-semibold">{action.trend_factor}</span>
                          </div>
                          <div className="bg-white bg-opacity-60 rounded px-2 py-1">
                            <span className="text-gray-600">Boost:</span>{' '}
                            <span className="font-semibold">{action.manual_boost}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleExecuteAction(action.id)}
                          className="flex-1 md:flex-initial px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                        >
                          Apply
                        </button>
                        <button
                          onClick={() => handleRejectAction(action.id)}
                          className="flex-1 md:flex-initial px-3 py-1.5 bg-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-400 transition-colors"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Category Details Modal */}
      {selectedCategory && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedCategory(null)}>
          <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className={`${selectedCategory.bgColor} ${selectedCategory.borderColor} border-b p-4 md:p-6 rounded-t-lg`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{selectedCategory.icon}</span>
                  <div>
                    <h2 className={`text-xl md:text-2xl font-bold ${selectedCategory.color}`}>
                      {selectedCategory.title}
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                      {selectedCategory.insights.length} {selectedCategory.insights.length === 1 ? 'item' : 'items'} requiring attention
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCategory(null)}
                  className="text-gray-500 hover:text-gray-700 transition-colors p-2"
                >
                  <span className="text-2xl">✕</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              <div className="space-y-3">
                {selectedCategory.insights.map((insight) => (
                  <div key={insight.id} className="border border-gray-200 rounded-lg p-4 bg-white hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xl">{getSeverityIcon(insight.severity)}</span>
                          <h3 className="font-semibold text-gray-900">{insight.title}</h3>
                          {insight.severity === 'critical' && (
                            <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded font-semibold">
                              Critical
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-700 mb-2">{insight.message}</p>
                        {insight.data && (
                          <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                            {Object.entries(insight.data).map(([key, value]) => (
                              <div key={key} className="bg-gray-50 rounded px-2 py-1">
                                <span className="font-medium capitalize">{key.replace(/_/g, ' ')}:</span>{' '}
                                <span className="font-semibold">{String(value)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => handleDismiss(insight.id)}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                        title="Dismiss"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-200 p-4 bg-gray-50 rounded-b-lg">
              <button
                onClick={() => setSelectedCategory(null)}
                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fix Plan Preview Modal */}
      {fixPlan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setFixPlan(null)}>
          <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-200 p-4 md:p-6 rounded-t-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src="/image.png" alt="Kuttanzz" className="w-10 h-10 rounded-full object-cover" />
                  <div>
                    <h2 className="text-xl md:text-2xl font-bold text-gray-900">
                      Kuttanzz Auto-Fix Plan
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                      {fixPlan.length} products with suggested actions - Review and approve before execution
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setFixPlan(null)}
                  className="text-gray-500 hover:text-gray-700 transition-colors p-2"
                >
                  <span className="text-2xl">✕</span>
                </button>
              </div>
            </div>

            <div className="p-4 md:p-6 border-b border-gray-200 bg-gray-50">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleApproveAll}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  Approve All
                </button>
                <button
                  onClick={handleRejectAll}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors text-sm font-medium"
                >
                  Reject All
                </button>
                <div className="flex-1"></div>
                <div className="text-sm text-gray-600">
                  {fixPlan.filter(item => item.approved).length} of {fixPlan.length} approved
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              <div className="space-y-4">
                {fixPlan.map((item) => (
                  <div
                    key={item.product_id}
                    className={`border-2 rounded-lg p-4 transition-all ${
                      item.approved
                        ? 'border-green-300 bg-green-50'
                        : 'border-gray-200 bg-gray-50 opacity-60'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <input
                        type="checkbox"
                        checked={item.approved}
                        onChange={() => toggleApproval(item.product_id)}
                        className="w-5 h-5 mt-1 cursor-pointer"
                      />
                      <div className="flex-1">
                        <h3 className="font-bold text-gray-900 mb-1">{item.product_name}</h3>
                        <p className="text-sm text-gray-600 mb-3">{item.reason}</p>

                        <div className="bg-white rounded-lg p-3 mb-3">
                          <p className="text-xs font-semibold text-gray-500 mb-2">Current Values:</p>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                            <div>
                              <span className="text-gray-600">Price:</span>{' '}
                              <span className="font-semibold">£{Number(item.current_values.price).toFixed(2)}</span>
                            </div>
                            <div>
                              <span className="text-gray-600">Stock:</span>{' '}
                              <span className="font-semibold">{item.current_values.stock}</span>
                            </div>
                            <div>
                              <span className="text-gray-600">Reserved:</span>{' '}
                              <span className="font-semibold">{item.current_values.reserved}</span>
                            </div>
                            <div>
                              <span className="text-gray-600">Available:</span>{' '}
                              <span className="font-semibold">{item.current_values.available}</span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-gray-500">Suggested Actions:</p>
                          {item.suggested_actions.map((action, idx) => (
                            <div
                              key={idx}
                              className={`flex items-center gap-2 p-2 rounded ${
                                action.type === 'restock'
                                  ? 'bg-blue-100 text-blue-900'
                                  : action.type === 'price_increase'
                                  ? 'bg-green-100 text-green-900'
                                  : 'bg-orange-100 text-orange-900'
                              }`}
                            >
                              <span className="text-lg">
                                {action.type === 'restock' ? '📦' : action.type === 'price_increase' ? '📈' : '📉'}
                              </span>
                              <span className="text-sm font-medium">{action.description}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-200 p-4 md:p-6 bg-gray-50 rounded-b-lg">
              <div className="flex flex-col md:flex-row gap-3">
                <button
                  onClick={() => setFixPlan(null)}
                  className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExecuteFixPlan}
                  disabled={isExecuting || fixPlan.filter(item => item.approved).length === 0}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isExecuting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Executing...
                    </>
                  ) : (
                    <>Execute {fixPlan.filter(item => item.approved).length} Approved Actions</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
