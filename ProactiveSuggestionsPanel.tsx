'use client';

import { useEffect, useState } from 'react';
import { ProactiveAIService, ProactiveSuggestion, ProactiveAnalysisResult } from '@/lib/services/proactiveAIService';

export default function ProactiveSuggestionsPanel() {
  const [analysis, setAnalysis] = useState<ProactiveAnalysisResult | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [hasAlerted, setHasAlerted] = useState(false);

  useEffect(() => {
    ProactiveAIService.startAutoAnalysis(20);

    const unsubscribe = ProactiveAIService.subscribe((result) => {
      setAnalysis(result);

      if (result.shouldAlert && !hasAlerted && result.alertMessage) {
        ProactiveAIService.speakAlert(result.alertMessage);
        setHasAlerted(true);
        setIsExpanded(true);

        setTimeout(() => setHasAlerted(false), 60000);
      }
    });

    return () => {
      unsubscribe();
      ProactiveAIService.stopAutoAnalysis();
    };
  }, [hasAlerted]);

  if (!analysis || analysis.suggestions.length === 0) {
    return null;
  }

  const visibleSuggestions = showAll ? analysis.suggestions : analysis.suggestions.slice(0, 5);
  const remainingCount = Math.max(0, analysis.suggestions.length - 5);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-100 border-red-300 text-red-800';
      case 'high': return 'bg-orange-100 border-orange-300 text-orange-800';
      case 'medium': return 'bg-yellow-100 border-yellow-300 text-yellow-800';
      case 'low': return 'bg-blue-100 border-blue-300 text-blue-800';
      default: return 'bg-gray-100 border-gray-300 text-gray-800';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'critical': return '🔴';
      case 'high': return '🟡';
      case 'medium': return '🟢';
      case 'low': return '🔵';
      default: return '⚪';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'out_of_stock': return '📦';
      case 'restock': return '📦';
      case 'price_increase': return '📈';
      case 'price_decrease': return '💰';
      case 'high_demand': return '🔥';
      case 'no_sales': return '📉';
      default: return '💡';
    }
  };

  const handleSuggestionClick = (suggestion: ProactiveSuggestion) => {
    console.log('Suggestion clicked:', suggestion);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div
        className="px-4 py-3 bg-gradient-to-r from-purple-50 to-blue-50 border-b border-gray-200 cursor-pointer flex items-center justify-between"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
            <span className="text-white text-xl">🤖</span>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              Kuttanzz AI Suggestions
              {analysis.criticalCount > 0 && (
                <span className="px-2 py-0.5 bg-red-500 text-white text-xs rounded-full animate-pulse">
                  {analysis.criticalCount} Critical
                </span>
              )}
            </h3>
            <p className="text-xs text-gray-600">
              {analysis.suggestions.length} suggestions • Last updated: {new Date().toLocaleTimeString()}
            </p>
          </div>
        </div>
        <button className="text-gray-400 hover:text-gray-600 transition-colors">
          {isExpanded ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          )}
        </button>
      </div>

      {isExpanded && (
        <div className="p-4 space-y-3 max-h-[500px] overflow-y-auto">
          {visibleSuggestions.map((suggestion) => (
            <div
              key={suggestion.id}
              className={`p-3 rounded-lg border-l-4 cursor-pointer hover:shadow-md transition-all ${getPriorityColor(suggestion.priority)}`}
              onClick={() => handleSuggestionClick(suggestion)}
            >
              <div className="flex items-start gap-3">
                {suggestion.product_image && (
                  <img
                    src={suggestion.product_image}
                    alt={suggestion.product_name}
                    className="w-12 h-12 rounded object-cover flex-shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">{getTypeIcon(suggestion.type)}</span>
                    <span className="text-xs font-semibold">
                      {getPriorityIcon(suggestion.priority)} {suggestion.priority.toUpperCase()}
                    </span>
                  </div>
                  <h4 className="font-semibold text-sm mb-1">{suggestion.product_name}</h4>
                  <p className="text-sm opacity-90">
                    {ProactiveAIService.formatSuggestionMessage(suggestion, 'mixed')}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button className="px-3 py-1 bg-white bg-opacity-50 hover:bg-opacity-70 rounded text-xs font-medium transition-colors">
                      Apply
                    </button>
                    <button className="px-3 py-1 bg-white bg-opacity-30 hover:bg-opacity-50 rounded text-xs font-medium transition-colors">
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {remainingCount > 0 && !showAll && (
            <button
              onClick={() => setShowAll(true)}
              className="w-full py-2 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors"
            >
              View {remainingCount} More Suggestions
            </button>
          )}

          {showAll && analysis.suggestions.length > 5 && (
            <button
              onClick={() => setShowAll(false)}
              className="w-full py-2 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors"
            >
              Show Less
            </button>
          )}
        </div>
      )}

      {isExpanded && analysis.suggestions.length === 0 && (
        <div className="p-8 text-center text-gray-500">
          <span className="text-4xl mb-2 block">✅</span>
          <p className="font-medium">All good, Tinu chetta!</p>
          <p className="text-sm mt-1">No urgent suggestions right now</p>
        </div>
      )}
    </div>
  );
}
