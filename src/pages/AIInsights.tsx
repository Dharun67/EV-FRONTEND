import React, { useState, useEffect } from 'react';
import PageHeader from '../components/shared/PageHeader';
import { AITopScore } from '../components/ai/AITopScore';
import { InsightCardsList } from '../components/ai/InsightCardsList';
import { CrossDomainCorrelation } from '../components/ai/CrossDomainCorrelation';
import { TopRecommendationsList, DecisionSimulator } from '../components/ai/DecisionSimulator';
import Toast from '../components/shared/Toast';
import { getApi } from '../utils/api';
import { BrainCircuit, Check } from 'lucide-react';
import { AIBadge } from '../components/shared/AIBadge';

const AIInsights: React.FC = () => {
  const [toast, setToast] = useState<string | null>(null);
  const [insights, setInsights] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [aiActivity, setAiActivity] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAI = async () => {
      try {
        const [insightsRes, recsRes, activityRes] = await Promise.all([
          getApi<any>('ai-insights').catch(() => []),
          getApi<any>('recommendations/top').catch(() => []),
          getApi<any>('predictions/history').catch(() => []),
        ]);

        const rawInsights = Array.isArray(insightsRes) ? insightsRes : insightsRes?.data || [];
        const mappedInsights = rawInsights.map((ins: any, i: number) => ({
          id: `ins-${i}`,
          category: ins.type === 'DEMAND' || ins.type === 'REVENUE' ? 'Predictive' : 'Anomaly',
          title: ins.message || 'AI Insight',
          description: ins.note || `Source: ${ins.source || 'ML_MODEL'}`,
          impactScore: ins.severity === 'CRITICAL' ? 95 : ins.severity === 'HIGH' ? 85 : 75,
          actionRequired: ins.severity === 'CRITICAL',
        }));

        const rawRecs = Array.isArray(recsRes) ? recsRes : recsRes?.data || [];
        const rawActivity = Array.isArray(activityRes) ? activityRes : activityRes?.data || [];

        setInsights(mappedInsights);
        setRecommendations(rawRecs);
        setAiActivity(
          rawActivity.slice(0, 8).map((a: any) => ({
            id: a.predictionId || a._id,
            description: `${a.type} prediction for ${a.targetId}: ${a.prediction}`,
            timestamp: a.timestamp ? new Date(a.timestamp).toLocaleString() : 'Recent',
          }))
        );
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAI();
  }, []);

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center font-semibold text-slate-500">Processing AI Insights...</div>;
  }

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader
        title="AI Decision Center"
        subtitle="Convert mobility, charging and infrastructure data into actionable decisions."
        badge={<AIBadge type="insight" />}
      />

      <div className="grid grid-cols-1 mb-8">
        <AITopScore />
      </div>

      <div className="mb-8">
        <h2 className="text-xl font-black text-slate-900 mb-4">Strategic Insights</h2>
        <InsightCardsList insights={insights} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
        <CrossDomainCorrelation />
        <DecisionSimulator />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2">
          <TopRecommendationsList recommendations={recommendations} />
        </div>
        <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Recent AI Activity</h2>
          <div className="space-y-4">
            {aiActivity.map((act) => (
              <div key={act.id} className="flex gap-3 border-l-2 border-purple-200 pl-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{act.description}</p>
                  <p className="text-xs font-bold text-slate-400 mt-0.5">{act.timestamp}</p>
                </div>
              </div>
            ))}
            {aiActivity.length === 0 && (
              <div className="text-slate-500 text-sm italic">No recent AI predictions logged yet.</div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-4">
          <BrainCircuit className="w-6 h-6 text-purple-400" />
          <h2 className="text-2xl font-bold">Executive Summary</h2>
        </div>
        <p className="text-xl font-medium text-slate-300 leading-relaxed mb-8">
          "GridWise AI recommends prioritizing infrastructure expansion in high-utilization Coimbatore corridors while improving predictive maintenance and shifting fleet charging away from peak hours."
        </p>
        <div className="flex flex-wrap gap-4">
          <button
            onClick={() => setToast('Recommendations approved and queued.')}
            className="flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl transition-colors shadow-lg shadow-emerald-500/20"
          >
            <Check className="w-5 h-5" />
            Approve All Recommendations
          </button>
          <button
            onClick={() => setToast('Saved to Planning Queue.')}
            className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-colors"
          >
            Save to Planning Queue
          </button>
        </div>
      </div>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};

export default AIInsights;
