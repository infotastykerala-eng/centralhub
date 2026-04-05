'use client';

import { useState, useEffect } from 'react';
import { DataIntegrityScanService, ScanResult } from '@/lib/services/integrity/dataIntegrityScanService';
import { supabase } from '@/lib/supabase';

export default function DataHealthDashboard() {
  const [scanning, setScanning] = useState(false);
  const [healthMetrics, setHealthMetrics] = useState<any>(null);
  const [latestScan, setLatestScan] = useState<any>(null);
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHealthData();
  }, []);

  const loadHealthData = async () => {
    setLoading(true);

    const { data: health } = await supabase.rpc('calculate_data_health');
    if (health && health.length > 0) {
      setHealthMetrics(health[0]);
    }

    const scanData = await DataIntegrityScanService.getLatestScanResults();
    if (scanData) {
      setLatestScan(scanData.scan);
      setIssues(scanData.issues || []);
    }

    setLoading(false);
  };

  const handleRunFullScan = async () => {
    setScanning(true);
    const result = await DataIntegrityScanService.runFullScan();
    setScanning(false);

    if (result.success) {
      alert(`Scan completed!\n\nTotal issues: ${result.total_issues}\nCritical: ${result.critical_issues}\nHigh: ${result.high_issues}\nMedium: ${result.medium_issues}\nLow: ${result.low_issues}\n\nDuration: ${result.duration_seconds.toFixed(1)}s`);
      loadHealthData();
    } else {
      alert(`Scan failed: ${result.error}`);
    }
  };

  const handleRunLightScan = async () => {
    setScanning(true);
    const result = await DataIntegrityScanService.runLightScan();
    setScanning(false);

    if (result.success) {
      alert(`Light scan completed!\n\nIssues found: ${result.total_issues}\nCritical: ${result.critical_issues}\nHigh: ${result.high_issues}`);
      loadHealthData();
    } else {
      alert(`Scan failed: ${result.error}`);
    }
  };

  const getHealthColor = (score: number) => {
    if (score >= 90) return 'text-green-400 bg-green-500/20 border-green-500/30';
    if (score >= 70) return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
    return 'text-red-400 bg-red-500/20 border-red-500/30';
  };

  const getHealthIcon = (score: number) => {
    if (score >= 90) return '🟢';
    if (score >= 70) return '🟡';
    return '🔴';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">System Integrity Dashboard</h1>
          <p className="text-slate-400 mt-1">Real-time data health monitoring and validation</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleRunLightScan}
            disabled={scanning}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:opacity-50"
          >
            {scanning ? 'Scanning...' : 'Quick Scan'}
          </button>
          <button
            onClick={handleRunFullScan}
            disabled={scanning}
            className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 disabled:opacity-50"
          >
            {scanning ? 'Scanning...' : 'Run Full Scan'}
          </button>
        </div>
      </div>

      {healthMetrics && (
        <div className="grid grid-cols-4 gap-4">
          <div className={`p-6 rounded-xl border ${getHealthColor(healthMetrics.overall_health)}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium opacity-80">Overall Health</span>
              <span className="text-2xl">{getHealthIcon(healthMetrics.overall_health)}</span>
            </div>
            <div className="text-4xl font-bold mb-1">{healthMetrics.overall_health.toFixed(1)}%</div>
            <div className="text-xs opacity-70">System-wide score</div>
          </div>

          <div className={`p-6 rounded-xl border ${getHealthColor(healthMetrics.products_health)}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium opacity-80">Products Health</span>
              <span className="text-2xl">{getHealthIcon(healthMetrics.products_health)}</span>
            </div>
            <div className="text-4xl font-bold mb-1">{healthMetrics.products_health.toFixed(1)}%</div>
            <div className="text-xs opacity-70">Product data integrity</div>
          </div>

          <div className={`p-6 rounded-xl border ${getHealthColor(healthMetrics.orders_health)}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium opacity-80">Orders Health</span>
              <span className="text-2xl">{getHealthIcon(healthMetrics.orders_health)}</span>
            </div>
            <div className="text-4xl font-bold mb-1">{healthMetrics.orders_health.toFixed(1)}%</div>
            <div className="text-xs opacity-70">Order data integrity</div>
          </div>

          <div className="p-6 rounded-xl border border-slate-700 bg-slate-800/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-300">Open Issues</span>
              <span className="text-2xl">⚠️</span>
            </div>
            <div className="text-4xl font-bold text-white mb-1">{healthMetrics.total_issues}</div>
            <div className="text-xs text-slate-400">Requiring attention</div>
          </div>
        </div>
      )}

      {latestScan && (
        <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
          <h2 className="text-xl font-bold text-white mb-4">Latest Scan Results</h2>

          <div className="grid grid-cols-6 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{latestScan.total_issues_found || 0}</div>
              <div className="text-xs text-slate-400 mt-1">Total Issues</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">{latestScan.critical_issues || 0}</div>
              <div className="text-xs text-slate-400 mt-1">Critical</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-400">{latestScan.high_issues || 0}</div>
              <div className="text-xs text-slate-400 mt-1">High</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-400">{latestScan.medium_issues || 0}</div>
              <div className="text-xs text-slate-400 mt-1">Medium</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">{latestScan.low_issues || 0}</div>
              <div className="text-xs text-slate-400 mt-1">Low</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">{latestScan.issues_auto_fixed || 0}</div>
              <div className="text-xs text-slate-400 mt-1">Auto-Fixed</div>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <div className="text-slate-400">
              Scan Type: <span className="text-white font-medium">{latestScan.scan_type}</span>
            </div>
            <div className="text-slate-400">
              Duration: <span className="text-white font-medium">{latestScan.duration_seconds?.toFixed(1)}s</span>
            </div>
            <div className="text-slate-400">
              Completed: <span className="text-white font-medium">
                {new Date(latestScan.completed_at).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {issues.length > 0 && (
        <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
          <h2 className="text-xl font-bold text-white mb-4">Open Issues ({issues.length})</h2>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {issues.slice(0, 20).map((issue) => (
              <div
                key={issue.id}
                className="p-4 rounded-lg border border-slate-700 bg-slate-800/50 hover:bg-slate-700/50 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        issue.severity === 'CRITICAL'
                          ? 'bg-red-500/20 text-red-400'
                          : issue.severity === 'HIGH'
                          ? 'bg-orange-500/20 text-orange-400'
                          : issue.severity === 'MEDIUM'
                          ? 'bg-yellow-500/20 text-yellow-400'
                          : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {issue.severity}
                      </span>
                      <span className="px-2 py-1 bg-slate-700 text-slate-300 rounded text-xs font-medium">
                        {issue.module}
                      </span>
                    </div>
                    <div className="text-white font-medium mb-1">{issue.title}</div>
                    <div className="text-sm text-slate-400">{issue.description}</div>
                  </div>
                  {issue.can_auto_fix && (
                    <button className="ml-4 px-3 py-1 bg-blue-500 text-white rounded text-sm font-medium hover:bg-blue-600">
                      Auto Fix
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {issues.length > 20 && (
            <div className="mt-4 text-center text-sm text-slate-400">
              Showing 20 of {issues.length} issues
            </div>
          )}
        </div>
      )}

      {issues.length === 0 && latestScan && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-8 text-center">
          <div className="text-6xl mb-4">✨</div>
          <div className="text-2xl font-bold text-green-400 mb-2">All Clear!</div>
          <div className="text-slate-300">No data integrity issues detected</div>
        </div>
      )}
    </div>
  );
}
