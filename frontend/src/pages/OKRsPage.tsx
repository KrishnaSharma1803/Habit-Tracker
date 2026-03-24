import { useState, useEffect, FormEvent } from 'react';
import { api } from '../services/api';
import NumericStepper from '../components/NumericStepper';
import type { Objective, KeyResult } from '../types';

export default function OKRsPage() {
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [period, setPeriod] = useState('quarterly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [krInputs, setKrInputs] = useState([{ title: '', target_value: '', unit: '' }]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingKR, setEditingKR] = useState<{ objectiveId: string; kr: KeyResult } | null>(null);
  const [editKRValue, setEditKRValue] = useState('');

  const fetchObjectives = async () => {
    try {
      const data = await api.get<Objective[]>('/okrs?active_only=false');
      setObjectives(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchObjectives(); }, []);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setPeriod('quarterly');
    setStartDate('');
    setEndDate('');
    setKrInputs([{ title: '', target_value: '', unit: '' }]);
    setFormError('');
    setShowForm(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (new Date(endDate) < new Date(startDate)) {
      setFormError('End date must be after the start date.');
      return;
    }
    const keyResults = krInputs
      .filter((kr) => kr.title && kr.target_value)
      .map((kr) => ({ title: kr.title, target_value: parseFloat(kr.target_value), unit: kr.unit || '' }));

    if (keyResults.some((kr) => !Number.isFinite(kr.target_value) || kr.target_value <= 0)) {
      setFormError('Each key result target must be greater than 0.');
      return;
    }

    try {
      setSaving(true);
      await api.post('/okrs', {
        title,
        description: description || null,
        period,
        start_date: startDate,
        end_date: endDate,
        key_results: keyResults,
      });
      resetForm();
      fetchObjectives();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create objective');
    } finally {
      setSaving(false);
    }
  };

  const deleteObjective = async (id: string) => {
    if (!confirm('Delete this objective and all its key results?')) return;
    await api.delete(`/okrs/${id}`);
    fetchObjectives();
  };

  const updateKRProgress = async () => {
    if (!editingKR) return;
    const val = parseFloat(editKRValue);
    if (isNaN(val)) return;
    await api.patch(`/okrs/${editingKR.objectiveId}/key-results/${editingKR.kr.id}`, { current_value: val });
    setEditingKR(null);
    setEditKRValue('');
    fetchObjectives();
  };

  const addKRInput = () => setKrInputs([...krInputs, { title: '', target_value: '', unit: '' }]);

  const updateKRInput = (index: number, field: string, value: string) => {
    const updated = [...krInputs];
    updated[index] = { ...updated[index], [field]: value };
    setKrInputs(updated);
  };

  const activeObjectives = objectives.filter((obj) => obj.is_active);
  const avgProgress = objectives.length > 0
    ? Math.round(objectives.reduce((sum, obj) => sum + obj.overall_progress, 0) / objectives.length)
    : 0;
  const krCount = objectives.reduce((sum, obj) => sum + obj.key_results.length, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <section
        className="relative overflow-hidden rounded-[30px] border p-6 sm:p-8"
        style={{
          background: 'var(--premium-hero-bg)',
          borderColor: 'var(--premium-hero-border)',
          boxShadow: 'var(--premium-hero-shadow)',
        }}
      >
        <div className="absolute -top-16 right-0 h-48 w-48 rounded-full blur-3xl" style={{ background: 'var(--premium-orb-primary)' }} />
        <div className="absolute -bottom-16 left-0 h-40 w-40 rounded-full blur-3xl" style={{ background: 'var(--premium-orb-secondary)' }} />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.32em]" style={{ color: 'var(--text-muted)' }}>Execution System</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight" style={{ color: 'var(--text-heading)' }}>Objectives that feel like a cockpit, not a checklist</h1>
            <p className="mt-3 text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>
              Keep long-term goals visible, measurable, and hard to ignore. Each objective below translates strategy into living progress.
            </p>
          </div>
          <button onClick={() => setShowForm(true)} className="btn-primary self-start lg:self-auto">+ New Objective</button>
        </div>

        <div className="relative mt-7 grid gap-3 sm:grid-cols-3">
          <MetricTile label="Active Objectives" value={`${activeObjectives.length}`} note="Currently in play" tone="indigo" />
          <MetricTile label="Average Progress" value={`${avgProgress}%`} note="Across all OKRs" tone="emerald" />
          <MetricTile label="Key Results" value={`${krCount}`} note="Metrics being tracked" tone="amber" />
        </div>
      </section>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md" style={{ background: 'var(--overlay)' }}>
          <div className="glass-card w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-7 space-y-5 animate-slide-up">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: 'var(--text-muted)' }}>New Objective</p>
                <h2 className="mt-2 text-xl font-semibold" style={{ color: 'var(--text-heading)' }}>Build a focused objective</h2>
              </div>
            </div>
            {formError && <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-sm rounded-lg p-3">{formError}</div>}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-[1.1fr_0.9fr]">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Objective *</label>
                    <input required value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" placeholder="Ship a stronger version of myself in the next quarter" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Description</label>
                    <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input-field min-h-[120px]" placeholder="Describe the transformation you want to drive..." />
                  </div>
                </div>

                <div className="rounded-2xl border p-4 space-y-4" style={{ background: 'var(--premium-muted-panel)', borderColor: 'var(--border-subtle)' }}>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Period</label>
                    <select value={period} onChange={(e) => setPeriod(e.target.value)} className="select-field">
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="annual">Annual</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Start Date</label>
                    <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>End Date</label>
                    <input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field" />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border p-4 sm:p-5" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--text-heading)' }}>Key Results</h3>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Attach measurable proof that the objective is moving.</p>
                  </div>
                  <button type="button" onClick={addKRInput} className="text-xs font-semibold text-primary-500 hover:text-primary-400">+ Add KR</button>
                </div>

                <div className="space-y-3">
                  {krInputs.map((kr, i) => (
                    <div key={i} className="grid gap-2 sm:grid-cols-[1fr_120px_120px]">
                      <input value={kr.title} onChange={(e) => updateKRInput(i, 'title', e.target.value)} className="input-field" placeholder="Key result title" />
                      <NumericStepper
                        value={kr.target_value}
                        onChange={(value) => updateKRInput(i, 'target_value', value)}
                        min={1}
                        max={100000}
                        step={1}
                        placeholder="Target"
                        size="sm"
                      />
                      <input value={kr.unit} onChange={(e) => updateKRInput(i, 'unit', e.target.value)} className="input-field" placeholder="Unit" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={resetForm} className="btn-ghost">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Creating...' : 'Create Objective'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingKR && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md" style={{ background: 'var(--overlay)' }}>
          <div className="glass-card w-full max-w-md p-6 space-y-4 animate-slide-up">
            <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: 'var(--text-muted)' }}>Update Progress</p>
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-heading)' }}>{editingKR.kr.title}</h2>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Target: {editingKR.kr.target_value} {editingKR.kr.unit}
            </p>
            <NumericStepper
              value={editKRValue}
              onChange={setEditKRValue}
              min={0}
              max={editingKR.kr.target_value * 10 || 100000}
              step={1}
              inputClassName="text-center"
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setEditingKR(null)} className="btn-ghost">Cancel</button>
              <button onClick={updateKRProgress} className="btn-primary">Update</button>
            </div>
          </div>
        </div>
      )}

      {objectives.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20" style={{ color: 'var(--text-muted)' }}>
          <span className="text-5xl mb-4">ðŸ†</span>
          <p className="text-lg font-medium" style={{ color: 'var(--text-secondary)' }}>No objectives yet</p>
          <p className="text-sm mt-1">Set your first OKR!</p>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {objectives.map((obj) => (
            <ObjectiveCard
              key={obj.id}
              objective={obj}
              onDelete={deleteObjective}
              onEditKR={(kr) => {
                setEditingKR({ objectiveId: obj.id, kr });
                setEditKRValue(String(kr.current_value));
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function MetricTile({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  tone: 'indigo' | 'emerald' | 'amber';
}) {
  const toneMap = {
    indigo: 'rgba(99,102,241,0.12)',
    emerald: 'rgba(16,185,129,0.12)',
    amber: 'rgba(245,158,11,0.12)',
  };

  return (
    <div className="rounded-2xl border px-4 py-4" style={{ background: toneMap[tone], borderColor: 'var(--premium-muted-border)' }}>
      <p className="text-[11px] uppercase tracking-[0.24em]" style={{ color: 'var(--text-muted)' }}>{label}</p>
      <p className="mt-2 text-3xl font-semibold" style={{ color: 'var(--text-heading)' }}>{value}</p>
      <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>{note}</p>
    </div>
  );
}

function ObjectiveCard({
  objective,
  onDelete,
  onEditKR,
}: {
  objective: Objective;
  onDelete: (id: string) => void;
  onEditKR: (kr: KeyResult) => void;
}) {
  const progressTone =
    objective.overall_progress >= 70 ? '#10b981' :
    objective.overall_progress >= 40 ? '#f59e0b' :
    '#6366f1';

  return (
    <article
      className={`relative overflow-hidden rounded-[28px] border p-6 transition-all duration-300 ${!objective.is_active ? 'opacity-50' : ''}`}
      style={{
        background: 'var(--premium-hero-bg)',
        borderColor: 'var(--premium-hero-border)',
        boxShadow: 'var(--premium-hero-shadow)',
      }}
    >
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full blur-3xl" style={{ background: `${progressTone}20` }} />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ background: `${progressTone}15`, color: progressTone }}>
                {objective.period}
              </span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{objective.start_date} to {objective.end_date}</span>
            </div>
            <h3 className="mt-3 text-xl font-semibold" style={{ color: 'var(--text-heading)' }}>{objective.title}</h3>
            {objective.description && (
              <p className="mt-2 text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>{objective.description}</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.24em]" style={{ color: 'var(--text-muted)' }}>Progress</p>
            <p className="mt-2 text-3xl font-bold" style={{ color: progressTone }}>{objective.overall_progress}%</p>
            <button onClick={() => onDelete(objective.id)} className="mt-3 text-xs text-red-500 hover:text-red-400 transition-colors">Delete</button>
          </div>
        </div>

        <div className="mt-5 h-3 overflow-hidden rounded-full" style={{ background: 'var(--bg-muted)' }}>
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(objective.overall_progress, 100)}%`, background: `linear-gradient(90deg, ${progressTone}, ${progressTone}aa)` }} />
        </div>

        <div className="mt-5 space-y-3">
          {objective.key_results.map((kr) => (
            <div key={kr.id} className="rounded-2xl border p-4" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-heading)' }}>{kr.title}</p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {kr.current_value} / {kr.target_value} {kr.unit}
                  </p>
                </div>
                <button onClick={() => onEditKR(kr)} className="text-xs font-semibold text-primary-500 hover:text-primary-400 transition-colors">Update</button>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full" style={{ background: 'var(--bg-muted)' }}>
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(kr.progress, 100)}%`, background: `linear-gradient(90deg, ${progressTone}, #818cf8)` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
