import { useState, useEffect, FormEvent } from 'react';
import { api } from '../services/api';
import NumericStepper from '../components/NumericStepper';
import type { Habit } from '../types';

const CATEGORIES = ['health', 'productivity', 'finance', 'learning', 'mindfulness', 'custom'];
const FREQUENCIES = ['daily', 'weekly', 'monthly'];
const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6'];

const CATEGORY_ICONS: Record<string, string> = {
  health: '💪', productivity: '⚡', finance: '💰',
  learning: '📚', mindfulness: '🧘', custom: '⭐',
};

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('custom');
  const [frequency, setFrequency] = useState('daily');
  const [targetValue, setTargetValue] = useState('1');
  const [unit, setUnit] = useState('times');
  const [color, setColor] = useState('#6366f1');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchHabits = async () => {
    try {
      const data = await api.get<Habit[]>('/habits?active_only=false');
      setHabits(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHabits(); }, []);

  // Listen for custom event from AI apply to refresh habits
  useEffect(() => {
    const handler = () => { fetchHabits(); };
    window.addEventListener('vela:habits-updated', handler);
    return () => window.removeEventListener('vela:habits-updated', handler);
  }, []);

  const resetForm = () => {
    setName(''); setDescription(''); setCategory('custom'); setFrequency('daily');
    setTargetValue('1'); setUnit('times'); setColor('#6366f1');
    setFormError(''); setEditingHabit(null); setShowForm(false);
  };

  const openEditForm = (habit: Habit) => {
    setEditingHabit(habit); setName(habit.name); setDescription(habit.description || '');
    setCategory(habit.category); setFrequency(habit.frequency);
    setTargetValue(String(habit.target_value)); setUnit(habit.unit);
    setColor(habit.color); setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); setFormError('');
    const parsedTarget = parseFloat(targetValue);
    if (name.trim().length < 2) {
      setFormError('Habit name must be at least 2 characters long.');
      return;
    }
    if (!Number.isFinite(parsedTarget) || parsedTarget < 0.1 || parsedTarget > 100000) {
      setFormError('Target must be between 0.1 and 100000.');
      return;
    }
    const payload = {
      name: name.trim(), description: description.trim() || null, category, frequency,
      target_value: parsedTarget, unit: unit.trim() || 'times', color,
    };
    try {
      setSaving(true);
      if (editingHabit) { await api.patch(`/habits/${editingHabit.id}`, payload); }
      else { await api.post('/habits', payload); }
      resetForm(); fetchHabits();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save habit');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (habit: Habit) => {
    await api.patch(`/habits/${habit.id}`, { is_active: !habit.is_active }); fetchHabits();
  };

  const deleteHabit = async (habit: Habit) => {
    if (!confirm(`Delete "${habit.name}"? This will also delete all logs.`)) return;
    await api.delete(`/habits/${habit.id}`); fetchHabits();
  };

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
          <h1 className="text-3xl font-semibold tracking-tight" style={{ color: 'var(--text-heading)' }}>Habits</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>
            Build a habit system that is easy to review, easy to update, and reliable to check in against every day.
          </p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn-primary">
          + New Habit
        </button>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in" style={{ background: 'var(--overlay)' }}>
          <div className="glass-card w-full max-w-lg p-6 space-y-4 animate-slide-up">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-heading)' }}>{editingHabit ? 'Edit Habit' : 'New Habit'}</h2>
            {formError && <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-sm rounded-lg p-3">{formError}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="input-field" placeholder="e.g. Exercise 30 min" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Description</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input-field" rows={2} placeholder="Optional details..." />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="select-field">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Frequency</label>
                  <select value={frequency} onChange={(e) => setFrequency(e.target.value)} className="select-field">
                    {FREQUENCIES.map((f) => <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Target</label>
                  <NumericStepper
                    value={targetValue}
                    onChange={setTargetValue}
                    min={0.1}
                    max={100000}
                    step={0.5}
                  />
                  <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>Use the controls or type directly. Target range: 0.1 to 100000.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Unit</label>
                  <input value={unit} onChange={(e) => setUnit(e.target.value)} className="input-field" placeholder="times, minutes, pages..." />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Color</label>
                <div className="flex gap-2">
                  {COLORS.map((c) => (
                    <button type="button" key={c} onClick={() => setColor(c)}
                      className={`w-8 h-8 rounded-full border-2 transition-all duration-200 ${color === c ? 'border-primary-500 scale-110 shadow-glow' : 'border-transparent opacity-60 hover:opacity-100'}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={resetForm} className="btn-ghost">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editingHabit ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Habit Cards */}
      {habits.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20" style={{ color: 'var(--text-muted)' }}>
          <span className="text-5xl mb-4">🎯</span>
          <p className="text-lg font-medium" style={{ color: 'var(--text-secondary)' }}>No habits yet</p>
          <p className="text-sm mt-1">Create your first habit to start tracking!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {habits.map((habit) => (
            <div key={habit.id} className={`glass-card rounded-[24px] p-6 transition-all duration-300 group ${!habit.is_active ? 'opacity-40' : ''}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-lg" style={{ backgroundColor: habit.color + '20' }}>
                    {CATEGORY_ICONS[habit.category] || '⭐'}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold" style={{ color: 'var(--text-heading)' }}>{habit.name}</h3>
                    <span className="text-xs capitalize" style={{ color: 'var(--text-muted)' }}>{habit.category}</span>
                  </div>
                </div>
                <div className="w-3 h-3 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: habit.color }} />
              </div>

              {habit.description && <p className="text-sm mt-3 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{habit.description}</p>}

              <div className="mt-5 flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                <span className="px-2 py-1 rounded-md" style={{ background: 'var(--bg-muted)', border: '1px solid var(--border-color)' }}>🎯 {habit.target_value} {habit.unit}</span>
                <span className="px-2 py-1 rounded-md" style={{ background: 'var(--bg-muted)', border: '1px solid var(--border-color)' }}>🔄 {habit.frequency}</span>
              </div>

              <div className="mt-5 pt-4 flex items-center gap-3" style={{ borderTop: '1px solid var(--border-strong)' }}>
                <button onClick={() => openEditForm(habit)} className="text-xs text-primary-500 hover:text-primary-400 font-medium">Edit</button>
                <span style={{ color: 'var(--border-color)' }}>·</span>
                <button onClick={() => toggleActive(habit)} className="text-xs text-amber-500 hover:text-amber-400 font-medium">
                  {habit.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <span style={{ color: 'var(--border-color)' }}>·</span>
                <button onClick={() => deleteHabit(habit)} className="text-xs text-red-500 hover:text-red-400 font-medium">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
