import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import type {
  AIPlanResponse,
  AIPlanListItem,
  AIApplyResponse,
  AICoachingResponse,
} from '../types';

const PRESET_GOALS = [
  'I want to become a FAANG Software Engineer',
  'I want to improve my physical fitness and health',
  'I want to build discipline and consistency',
  'I want to learn machine learning and AI',
  'I want to improve my financial literacy and save more',
  'I want to become a better leader and communicator',
];

type Tab = 'generate' | 'history' | 'coach';

export default function AICoachPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('generate');

  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [currentPlan, setCurrentPlan] = useState<AIPlanResponse | null>(null);
  const [applyResult, setApplyResult] = useState<AIApplyResponse | null>(null);
  const [error, setError] = useState('');

  const [plans, setPlans] = useState<AIPlanListItem[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<AIPlanResponse | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [coachQuestion, setCoachQuestion] = useState('');
  const [coachResponse, setCoachResponse] = useState<AICoachingResponse | null>(null);
  const [coaching, setCoaching] = useState(false);

  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (activeTab === 'history') loadHistory();
  }, [activeTab]);

  async function loadHistory() {
    setLoadingHistory(true);
    try { const data = await api.ai.listPlans(); setPlans(data); } catch { /* ignore */ }
    setLoadingHistory(false);
  }

  async function handleGenerate() {
    if (!prompt.trim()) return;
    setGenerating(true); setError(''); setCurrentPlan(null); setApplyResult(null);
    try { const plan = await api.ai.generatePlan(prompt.trim()); setCurrentPlan(plan); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to generate plan'); }
    setGenerating(false);
  }

  async function handleApply(planId: string) {
    setApplying(true); setError('');
    try {
      const result = await api.ai.applyPlan(planId);
      setApplyResult(result);
      if (currentPlan) setCurrentPlan({ ...currentPlan, status: 'applied' });
      if (selectedPlan) setSelectedPlan({ ...selectedPlan, status: 'applied' });
      // Dispatch event so HabitsPage/CheckinPage can refresh
      window.dispatchEvent(new CustomEvent('vela:habits-updated'));
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to apply plan'); }
    setApplying(false);
  }

  async function handleReject(planId: string) {
    try {
      await api.ai.rejectPlan(planId);
      if (currentPlan) setCurrentPlan({ ...currentPlan, status: 'rejected' });
      if (selectedPlan) setSelectedPlan({ ...selectedPlan, status: 'rejected' });
    } catch { /* ignore */ }
  }

  async function handleViewPlan(id: string) {
    try { const plan = await api.ai.getPlan(id); setSelectedPlan(plan); } catch { /* ignore */ }
  }

  async function handleCoach() {
    if (!coachQuestion.trim()) return;
    setCoaching(true); setCoachResponse(null);
    try { const res = await api.ai.coach(coachQuestion.trim()); setCoachResponse(res); } catch { /* ignore */ }
    setCoaching(false);
  }

  const tabs: [Tab, string][] = [
    ['generate', '✨ Generate Plan'],
    ['history', '📋 Plan History'],
    ['coach', '💬 AI Coach'],
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-heading)' }}>AI Life Strategist</h1>
        <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
          Tell the AI your life goal — it will generate a complete execution plan with habits, OKRs, and milestones.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-lg w-fit" style={{ background: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}>
        {tabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === key
                ? 'bg-primary-600/20 text-primary-500 shadow-sm border border-primary-500/20'
                : ''
            }`}
            style={activeTab !== key ? { color: 'var(--text-secondary)' } : undefined}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Generate Tab */}
      {activeTab === 'generate' && (
        <div className="space-y-6">
          <div className="glass-card p-6">
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-label)' }}>What's your life goal?</label>
            <textarea
              value={prompt}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setPrompt(e.target.value)}
              placeholder="e.g. I want to become a FAANG Software Engineer in 12 months..."
              rows={3}
              maxLength={2000}
              className="input-field resize-none"
            />
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{prompt.length}/2000</span>
              <button onClick={handleGenerate} disabled={generating || !prompt.trim()} className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed">
                {generating ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Generating...
                  </span>
                ) : '🚀 Generate Plan'}
              </button>
            </div>
            <div className="mt-4">
              <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Quick start:</p>
              <div className="flex flex-wrap gap-2">
                {PRESET_GOALS.map((goal) => (
                  <button
                    key={goal}
                    onClick={() => setPrompt(goal)}
                    className="px-3 py-1.5 text-xs rounded-full transition-colors hover:bg-primary-600/10 hover:text-primary-500"
                    style={{ background: 'var(--bg-muted)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg p-4 text-sm">{error}</div>
          )}
          {applyResult && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-lg p-4 text-sm space-y-2">
              <p>✅ {applyResult.message} — {applyResult.habits_created} habits and {applyResult.objectives_created} objectives created.</p>
              <div className="flex gap-3 pt-1">
                <button onClick={() => navigate('/habits')} className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline">
                  View Habits →
                </button>
                <button onClick={() => navigate('/checkin')} className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline">
                  Start Check-in →
                </button>
              </div>
            </div>
          )}
          {currentPlan && <PlanPreview plan={currentPlan} onApply={handleApply} onReject={handleReject} applying={applying} />}
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {loadingHistory ? (
            <div className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500 mx-auto" />
            </div>
          ) : plans.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20" style={{ color: 'var(--text-muted)' }}>
              <span className="text-5xl mb-4">📋</span>
              <p className="text-lg font-medium" style={{ color: 'var(--text-secondary)' }}>No plans generated yet</p>
              <p className="text-sm mt-1">Go to "Generate Plan" to create your first one!</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {plans.map((p) => (
                <div
                  key={p.id}
                  className="glass-card p-4 flex items-center justify-between cursor-pointer hover:border-primary-500/30 transition-all"
                  onClick={() => handleViewPlan(p.id)}
                >
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text-heading)' }}>{p.parsed_goal}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>v{p.version} · {new Date(p.created_at).toLocaleDateString()}</p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
            </div>
          )}
          {selectedPlan && (
            <div className="mt-4">
              <button onClick={() => setSelectedPlan(null)} className="text-sm mb-3 transition-colors hover:text-primary-500" style={{ color: 'var(--text-secondary)' }}>← Back to list</button>
              <PlanPreview plan={selectedPlan} onApply={handleApply} onReject={handleReject} applying={applying} />
            </div>
          )}
        </div>
      )}

      {/* Coach Tab */}
      {activeTab === 'coach' && (
        <div className="space-y-6">
          <div className="glass-card p-6">
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-label)' }}>Ask your AI Coach anything</label>
            <textarea
              value={coachQuestion}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCoachQuestion(e.target.value)}
              placeholder="e.g. I've been struggling to maintain my morning routine. How can I improve?"
              rows={3}
              maxLength={2000}
              className="input-field resize-none"
            />
            <div className="flex justify-end mt-3">
              <button onClick={handleCoach} disabled={coaching || !coachQuestion.trim()} className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed">
                {coaching ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Thinking...
                  </span>
                ) : '💬 Get Advice'}
              </button>
            </div>
          </div>

          {coachResponse && (
            <div className="glass-card p-6 space-y-4">
              <h3 className="font-semibold" style={{ color: 'var(--text-heading)' }}>🧠 Coach Says</h3>
              <p className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--text-body)' }}>{coachResponse.response}</p>
              {coachResponse.suggestions.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2" style={{ color: 'var(--text-label)' }}>Suggested Next Steps:</h4>
                  <ul className="space-y-1">
                    {coachResponse.suggestions.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                        <span className="text-primary-500 mt-0.5">→</span>{s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PlanPreview({
  plan, onApply, onReject, applying,
}: {
  plan: AIPlanResponse; onApply: (id: string) => void; onReject: (id: string) => void; applying: boolean;
}) {
  const p = plan.plan;
  const isPending = plan.status === 'pending';
  const [expandedSection, setExpandedSection] = useState<string | null>('habits');

  const toggleSection = (s: string) => setExpandedSection(prev => prev === s ? null : s);

  return (
    <div className="glass-card divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
      {/* Header */}
      <div className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-heading)' }}>{p.goal_summary}</h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>v{plan.version} · {plan.status}</p>
          </div>
          <StatusBadge status={plan.status} />
        </div>
        <p className="text-sm mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{p.reasoning}</p>
      </div>

      {/* Habits */}
      <div>
        <button onClick={() => toggleSection('habits')} className="w-full p-4 px-6 flex items-center justify-between text-left hover:bg-primary-500/5 transition-colors">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-heading)' }}>🎯 Habits ({p.habits.length})</h3>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{expandedSection === 'habits' ? '▼' : '▶'}</span>
        </button>
        {expandedSection === 'habits' && (
          <div className="px-6 pb-6 grid gap-2 sm:grid-cols-2">
            {p.habits.map((h, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-lg" style={{ background: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}>
                <div className="w-3 h-3 rounded-full mt-1 shrink-0" style={{ backgroundColor: h.color }} />
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text-heading)' }}>{h.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{h.description}</p>
                  <div className="flex gap-2 mt-1.5">
                    <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>{h.frequency}</span>
                    <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>{h.target_value} {h.unit}</span>
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      h.priority === 'high' ? 'bg-red-500/10 text-red-500' :
                      h.priority === 'medium' ? 'bg-amber-500/10 text-amber-500' :
                      'bg-emerald-500/10 text-emerald-500'
                    }`}>{h.priority}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* OKRs */}
      <div>
        <button onClick={() => toggleSection('okrs')} className="w-full p-4 px-6 flex items-center justify-between text-left hover:bg-primary-500/5 transition-colors">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-heading)' }}>🏆 Objectives & Key Results ({p.objectives.length})</h3>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{expandedSection === 'okrs' ? '▼' : '▶'}</span>
        </button>
        {expandedSection === 'okrs' && (
          <div className="px-6 pb-6 space-y-4">
            {p.objectives.map((obj, i) => (
              <div key={i} className="rounded-lg p-4" style={{ background: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}>
                <p className="text-sm font-medium" style={{ color: 'var(--text-heading)' }}>{obj.title}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{obj.description}</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Period: {obj.period}</p>
                <div className="mt-2 space-y-1">
                  {obj.key_results.map((kr, j) => (
                    <div key={j} className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <span className="text-primary-500">◆</span>
                      {kr.title} — target: {kr.target_value} {kr.unit}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Milestones */}
      <div>
        <button onClick={() => toggleSection('milestones')} className="w-full p-4 px-6 flex items-center justify-between text-left hover:bg-primary-500/5 transition-colors">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-heading)' }}>🏁 Milestones ({p.milestones.length})</h3>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{expandedSection === 'milestones' ? '▼' : '▶'}</span>
        </button>
        {expandedSection === 'milestones' && (
          <div className="px-6 pb-6 space-y-2">
            {p.milestones.map((m, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-primary-600/20 text-primary-500 flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</div>
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text-heading)' }}>{m.title}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.target_date} — {m.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Schedule */}
      <div>
        <button onClick={() => toggleSection('schedule')} className="w-full p-4 px-6 flex items-center justify-between text-left hover:bg-primary-500/5 transition-colors">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-heading)' }}>📅 Weekly Schedule</h3>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{expandedSection === 'schedule' ? '▼' : '▶'}</span>
        </button>
        {expandedSection === 'schedule' && (
          <div className="px-6 pb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(p.weekly_schedule).map(([day, habits]) => (
              <div key={day} className="rounded-lg p-3" style={{ background: 'var(--bg-muted)', border: '1px solid var(--border-subtle)' }}>
                <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-label)' }}>{day}</p>
                <ul className="space-y-0.5">
                  {habits.map((h, i) => (<li key={i} className="text-xs" style={{ color: 'var(--text-secondary)' }}>• {h}</li>))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Coaching Notes */}
      <div className="p-6">
        <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-heading)' }}>💡 Coaching Notes</h3>
        <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>{p.coaching_notes}</p>
      </div>

      {/* Actions */}
      {isPending && (
        <div className="p-6 flex items-center gap-3" style={{ background: 'var(--bg-muted)' }}>
          <button onClick={() => onApply(plan.id)} disabled={applying} className="px-6 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors">
            {applying ? 'Applying...' : '✅ Apply This Plan'}
          </button>
          <button onClick={() => onReject(plan.id)} className="btn-ghost" style={{ border: '1px solid var(--border-color)' }}>❌ Reject</button>
          <p className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>Applying will create the habits and OKRs in your system.</p>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    applied: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    rejected: 'text-red-400 border-red-400/20 bg-red-500/5',
  };
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${styles[status] || styles.pending}`}>
      {status}
    </span>
  );
}
