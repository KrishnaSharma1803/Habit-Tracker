import { useState, useEffect } from 'react';
import { api } from '../services/api';
import NumericStepper from '../components/NumericStepper';
import type { Habit, HabitLog } from '../types';

export default function CheckinPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<Record<string, HabitLog>>({});
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => { loadData(); }, [selectedDate]);

  useEffect(() => {
    const handler = () => { loadData(); };
    window.addEventListener('vela:habits-updated', handler);
    return () => window.removeEventListener('vela:habits-updated', handler);
  }, [selectedDate]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [habitsData, allLogs] = await Promise.all([
        api.get<Habit[]>('/habits?active_only=true'),
        api.get<HabitLog[]>(`/habits/logs-by-date?date=${selectedDate}`),
      ]);
      setHabits(habitsData);
      const logsMap: Record<string, HabitLog> = {};
      for (const log of allLogs) {
        logsMap[log.habit_id] = log;
      }
      setLogs(logsMap);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to load check-in data.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheck = async (habit: Habit, value: number) => {
    setSaving(habit.id);
    setError('');
    try {
      const log = await api.post<HabitLog>(`/habits/${habit.id}/logs`, { date: selectedDate, value });
      setLogs((prev) => ({ ...prev, [habit.id]: log }));
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Unable to save check-in right now.');
    } finally {
      setSaving(null);
    }
  };

  const isCompleted = (habit: Habit) => {
    const log = logs[habit.id];
    return !!log && log.value >= habit.target_value;
  };

  const totalHabits = habits.length;
  const completedCount = habits.filter(isCompleted).length;
  const completionRate = totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0;
  const totalTarget = habits.reduce((sum, habit) => sum + habit.target_value, 0);
  const totalLogged = habits.reduce((sum, habit) => sum + (logs[habit.id]?.value ?? 0), 0);

  const momentumLabel =
    completionRate >= 100 ? 'Locked In' :
    completionRate >= 75 ? 'Strong Pace' :
    completionRate >= 40 ? 'Building Momentum' :
    'Just Getting Started';

  const accentClass =
    completionRate >= 80 ? 'from-emerald-500 to-teal-400' :
    completionRate >= 50 ? 'from-amber-500 to-orange-400' :
    'from-rose-500 to-fuchsia-500';

  const heroGlow =
    completionRate >= 80 ? 'rgba(16,185,129,0.18)' :
    completionRate >= 50 ? 'rgba(245,158,11,0.18)' :
    'rgba(244,63,94,0.16)';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight" style={{ color: 'var(--text-heading)' }}>Daily Check-in</h1>
          <p className="mt-2 text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>Log progress with inputs that behave predictably, then watch your day update in real time.</p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="input-field w-auto"
        />
      </div>

      {error && (
        <div className="rounded-2xl border px-4 py-3 text-sm" style={{ background: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.18)', color: '#ef4444' }}>
          {error}
        </div>
      )}

      <div
        className="relative overflow-hidden rounded-[28px] border p-6 sm:p-7"
        style={{
          background: 'var(--checkin-hero-bg)',
          borderColor: 'var(--checkin-hero-border)',
          boxShadow: `0 24px 70px ${heroGlow}`,
        }}
      >
        <div className="absolute -top-14 right-0 h-40 w-40 rounded-full blur-3xl" style={{ background: heroGlow }} />
        <div className="absolute left-0 top-0 h-full w-full bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.12),transparent_36%)]" />

        <div className="relative grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: 'var(--checkin-hero-label)' }}>Daily Momentum</p>
                <h2 className="mt-2 text-3xl font-semibold" style={{ color: 'var(--checkin-hero-title)' }}>{momentumLabel}</h2>
                <p className="mt-2 max-w-xl text-sm leading-6" style={{ color: 'var(--checkin-hero-body)' }}>
                  Turn today into a visible win. Each check-in updates your dashboard and helps the AI understand your real momentum.
                </p>
              </div>
              <div className="rounded-2xl border px-4 py-3 text-right backdrop-blur-sm" style={{ background: 'var(--checkin-card-bg)', borderColor: 'var(--checkin-card-border)' }}>
                <p className="text-[11px] uppercase tracking-[0.24em]" style={{ color: 'var(--checkin-hero-label)' }}>Completion</p>
                <p className="mt-2 text-3xl font-bold" style={{ color: 'var(--checkin-hero-title)' }}>{completionRate}%</p>
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between gap-4 text-sm">
                <span className="font-medium" style={{ color: 'var(--checkin-hero-title)' }}>{completedCount} of {totalHabits} habits complete</span>
                <span style={{ color: 'var(--checkin-hero-label)' }}>{formatMetric(totalLogged)} / {formatMetric(totalTarget)} total units</span>
              </div>
              <div className="h-4 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${accentClass} transition-all duration-700 ease-out`}
                  style={{ width: `${completionRate}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
            <SummaryCard label="Done" value={`${completedCount}`} note="Habits finished" />
            <SummaryCard label="Open" value={`${Math.max(totalHabits - completedCount, 0)}`} note="Still pending" />
            <SummaryCard label="Logged" value={formatMetric(totalLogged)} note="Units tracked" />
            <SummaryCard label="Target" value={formatMetric(totalTarget)} note="Units planned" />
          </div>
        </div>
      </div>

      {habits.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20" style={{ color: 'var(--text-muted)' }}>
          <span className="text-5xl mb-4">âœ…</span>
          <p className="text-lg font-medium" style={{ color: 'var(--text-secondary)' }}>No active habits</p>
          <p className="text-sm mt-1">Create some habits first!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {habits.map((habit) => {
            const log = logs[habit.id];
            const completed = isCompleted(habit);
            const currentValue = log?.value ?? 0;
            const isSaving = saving === habit.id;
            const progress = habit.target_value > 0 ? Math.min((currentValue / habit.target_value) * 100, 100) : 0;
            const remaining = Math.max(habit.target_value - currentValue, 0);

            return (
              <div
                key={habit.id}
                className="relative overflow-hidden rounded-3xl border p-5 transition-all duration-300"
                style={{
                  background: completed
                    ? `linear-gradient(135deg, ${habit.color}15, rgba(16,185,129,0.07))`
                    : 'linear-gradient(135deg, rgba(255,255,255,0.02), rgba(148,163,184,0.04))',
                  borderColor: completed ? `${habit.color}55` : 'var(--border-subtle)',
                  boxShadow: completed ? `0 18px 36px ${habit.color}18` : 'var(--shadow-card)',
                }}
              >
                <div className="absolute right-0 top-0 h-24 w-24 rounded-full blur-3xl" style={{ backgroundColor: `${habit.color}20` }} />

                <div className="relative flex items-center gap-4">
                  {habit.target_value === 1 ? (
                    <button
                      onClick={() => handleCheck(habit, completed ? 0 : 1)}
                      disabled={isSaving}
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 text-lg transition-all duration-200 ${
                        completed
                          ? 'border-emerald-400 text-white shadow-lg shadow-emerald-500/20'
                          : 'text-transparent hover:border-primary-400 hover:bg-primary-500/5'
                      } ${isSaving ? 'opacity-60 animate-pulse' : ''}`}
                      style={completed ? { background: `linear-gradient(135deg, ${habit.color}, #10b981)` } : { borderColor: 'var(--border-color)' }}
                    >
                      âœ“
                    </button>
                  ) : (
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border"
                      style={{ backgroundColor: `${habit.color}14`, borderColor: `${habit.color}40` }}
                    >
                      <div className="h-4 w-4 rounded-full" style={{ backgroundColor: habit.color }} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className={`truncate text-sm font-semibold ${completed ? 'text-emerald-500 line-through' : ''}`} style={!completed ? { color: 'var(--text-heading)' } : undefined}>
                          {habit.name}
                        </h3>
                        <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                          {completed ? 'Target hit for this day' : `${formatMetric(remaining)} ${habit.unit} remaining`}
                        </p>
                      </div>
                      <span
                        className={`badge shrink-0 ${completed ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : ''}`}
                        style={!completed ? { background: 'var(--bg-muted)', color: 'var(--text-muted)', border: '1px solid var(--border-color)' } : undefined}
                      >
                        {completed ? 'âœ“ Done' : 'Pending'}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: 'var(--bg-muted)' }}>
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${progress}%`, background: completed ? `linear-gradient(90deg, ${habit.color}, #10b981)` : habit.color }}
                        />
                      </div>
                      <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{Math.round(progress)}%</span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full px-2.5 py-1" style={{ background: 'var(--bg-muted)', color: 'var(--text-secondary)' }}>
                        {formatMetric(currentValue)}/{formatMetric(habit.target_value)} {habit.unit}
                      </span>
                      <span className="rounded-full px-2.5 py-1 capitalize" style={{ background: 'var(--bg-muted)', color: 'var(--text-secondary)' }}>
                        {habit.frequency}
                      </span>
                    </div>
                  </div>

                  {habit.target_value !== 1 && (
                    <div className="w-28">
                      <NumericStepper
                        value={currentValue}
                        min={0}
                        max={habit.target_value * 10 || 1000}
                        step={habit.target_value >= 10 ? 5 : 1}
                        disabled={isSaving}
                        size="sm"
                        inputClassName="text-center"
                        onCommit={(nextValue) => handleCheck(habit, nextValue)}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border px-4 py-3 backdrop-blur-sm" style={{ background: 'var(--checkin-card-bg)', borderColor: 'var(--checkin-card-border)' }}>
      <p className="text-[11px] uppercase tracking-[0.24em]" style={{ color: 'var(--checkin-hero-label)' }}>{label}</p>
      <p className="mt-2 text-2xl font-semibold" style={{ color: 'var(--checkin-hero-title)' }}>{value}</p>
      <p className="mt-1 text-xs" style={{ color: 'var(--checkin-hero-label)' }}>{note}</p>
    </div>
  );
}

function formatMetric(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
