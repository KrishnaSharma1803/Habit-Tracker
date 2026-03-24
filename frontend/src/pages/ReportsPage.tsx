import { useState, useEffect } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend,
} from 'recharts';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import type { MonthlyReport } from '../types';

function useChartStyles() {
  return {
    contentStyle: {
      backgroundColor: 'var(--chart-tooltip-bg)',
      border: '1px solid var(--chart-tooltip-border)',
      borderRadius: '8px',
      color: 'var(--chart-tooltip-text)',
      fontSize: '12px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    },
    grid: 'var(--chart-grid)',
    tick: 'var(--chart-tick)',
    stroke: 'var(--chart-grid)',
  };
}

export default function ReportsPage() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const chart = useChartStyles();

  useEffect(() => {
    setLoading(true);
    api.get<MonthlyReport>(`/dashboard/report?year=${year}&month=${month}`)
      .then((data) => {
        setError('');
        setReport(data);
      })
      .catch((err) => {
        console.error(err);
        setError(err instanceof Error ? err.message : 'Failed to load report data.');
      })
      .finally(() => setLoading(false));
  }, [year, month]);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex flex-col items-center justify-center h-64" style={{ color: 'var(--text-muted)' }}>
        <span className="text-4xl mb-3">📊</span>
        <p>Failed to load report data.</p>
      </div>
    );
  }

  const trendData = report.daily_snapshots.map((s) => ({
    date: s.date.slice(8),
    rate: s.completion_rate,
    completed: s.completed,
    total: s.total_habits,
  }));

  const streakData = report.habit_streaks.map((s) => ({
    name: s.habit_name.length > 15 ? s.habit_name.slice(0, 15) + '…' : s.habit_name,
    current: s.current_streak,
    best: s.best_streak,
    rate: s.completion_rate,
  }));

  return (
    <div className="space-y-6 animate-fade-in">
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
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: 'var(--text-muted)' }}>Performance Review</p>
            <h1 className="mt-3 text-3xl font-semibold" style={{ color: 'var(--text-heading)' }}>Monthly report with trend-level context</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>
              Review completion quality, streak strength, and monthly momentum in one place.
            </p>
          </div>
          <div className="flex gap-3">
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="select-field w-auto">
              {months.map((m, i) => (<option key={i + 1} value={i + 1}>{m}</option>))}
            </select>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="select-field w-auto">
              {[2024, 2025, 2026, 2027].map((y) => (<option key={y} value={y}>{y}</option>))}
            </select>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border px-4 py-3 text-sm" style={{ background: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.18)', color: '#ef4444' }}>
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="📊" title="Avg Daily Rate" value={`${report.avg_daily_completion_rate}%`} color={report.avg_daily_completion_rate >= 70 ? 'green' : 'amber'} />
        <StatCard icon="🎯" title="Active Habits" value={report.total_habits} color="primary" />
        <StatCard icon="🏆" title="Best Day" value={report.best_day.slice(5) || 'N/A'} color="green" />
        <StatCard
          icon={report.improvement_vs_last_month !== null && report.improvement_vs_last_month >= 0 ? '📈' : '📉'}
          title="vs Last Month"
          value={report.improvement_vs_last_month !== null ? `${report.improvement_vs_last_month > 0 ? '+' : ''}${report.improvement_vs_last_month}%` : 'N/A'}
          color={report.improvement_vs_last_month !== null && report.improvement_vs_last_month >= 0 ? 'green' : 'red'}
        />
      </div>

      {/* Completion Trend Area Chart */}
      <div className="glass-card rounded-[24px] p-6">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-label)' }}>
          Daily Completion Rate — {months[month - 1]} {year}
        </h3>
        {trendData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: chart.tick }} stroke={chart.stroke} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: chart.tick }} stroke={chart.stroke} />
              <Tooltip
                contentStyle={chart.contentStyle}
                formatter={(value: number, name: string) => {
                  if (name === 'rate') return [`${value}%`, 'Completion Rate'];
                  return [value, name];
                }}
              />
              <Area type="monotone" dataKey="rate" stroke="#818cf8" fill="url(#colorRate)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex flex-col items-center justify-center py-16" style={{ color: 'var(--text-muted)' }}>
            <span className="text-3xl mb-2">📈</span>
            <p className="text-sm">No data for this month.</p>
          </div>
        )}
      </div>

      {/* Habit Performance Table */}
      <div className="glass-card rounded-[24px] p-6">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-label)' }}>Habit Performance Breakdown</h3>
        {report.habit_streaks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)' }}>
                  <th className="pb-3 font-medium">Habit</th>
                  <th className="pb-3 font-medium text-center">Completions</th>
                  <th className="pb-3 font-medium text-center">Current Streak</th>
                  <th className="pb-3 font-medium text-center">Best Streak</th>
                  <th className="pb-3 font-medium text-center">Completion Rate</th>
                </tr>
              </thead>
              <tbody>
                {report.habit_streaks.map((s) => (
                  <tr key={s.habit_id} className="transition-colors" style={{ borderBottom: '1px solid var(--border-subtle)' }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-muted)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <td className="py-3 font-medium" style={{ color: 'var(--text-heading)' }}>{s.habit_name}</td>
                    <td className="py-3 text-center" style={{ color: 'var(--text-secondary)' }}>{s.total_completions}</td>
                    <td className="py-3 text-center">
                      <span className="text-primary-500 font-semibold">{s.current_streak} days</span>
                    </td>
                    <td className="py-3 text-center" style={{ color: 'var(--text-secondary)' }}>{s.best_streak} days</td>
                    <td className="py-3 text-center">
                      <span className={`badge ${
                        s.completion_rate >= 80 ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                        s.completion_rate >= 50 ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' :
                        'bg-red-500/10 text-red-500 border border-red-500/20'
                      }`}>
                        {s.completion_rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8" style={{ color: 'var(--text-muted)' }}>
            <span className="text-3xl mb-2">🎯</span>
            <p className="text-sm">No habit data available.</p>
          </div>
        )}
      </div>

      {/* Streaks Comparison Chart */}
      {streakData.length > 0 && (
        <div className="glass-card rounded-[24px] p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-label)' }}>Streak Comparison</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={streakData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: chart.tick }} stroke={chart.stroke} />
              <YAxis tick={{ fontSize: 12, fill: chart.tick }} stroke={chart.stroke} />
              <Tooltip contentStyle={chart.contentStyle} />
              <Legend wrapperStyle={{ color: 'var(--text-secondary)' }} />
              <Bar dataKey="current" fill="#818cf8" name="Current Streak" radius={[6, 6, 0, 0]} />
              <Bar dataKey="best" fill="#c7d2fe" name="Best Streak" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
