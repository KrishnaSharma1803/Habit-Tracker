import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend, AreaChart, Area,
} from 'recharts';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import type { DashboardStats, HabitStreak, DailySnapshot } from '../types';

const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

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
    itemStyle: { color: 'var(--chart-tooltip-text)' },
    labelStyle: { color: 'var(--chart-tooltip-label)' },
    grid: 'var(--chart-grid)',
    tick: 'var(--chart-tick)',
    stroke: 'var(--chart-grid)',
  };
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [streaks, setStreaks] = useState<HabitStreak[]>([]);
  const [snapshots, setSnapshots] = useState<DailySnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const chart = useChartStyles();

  useEffect(() => {
    Promise.all([
      api.get<DashboardStats>('/dashboard/stats'),
      api.get<HabitStreak[]>('/dashboard/streaks'),
      api.get<{ daily_snapshots: DailySnapshot[] }>('/dashboard/report'),
    ])
      .then(([statsData, streaksData, reportData]) => {
        setError('');
        setStats(statsData);
        setStreaks(streaksData);
        setSnapshots(reportData.daily_snapshots || []);
      })
      .catch((err) => {
        console.error(err);
        setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex flex-col items-center justify-center h-64" style={{ color: 'var(--text-muted)' }}>
        <span className="text-4xl mb-3">📊</span>
        <p>Failed to load dashboard data.</p>
      </div>
    );
  }

  const completionData = streaks.map((s) => ({
    name: s.habit_name.length > 12 ? s.habit_name.slice(0, 12) + '…' : s.habit_name,
    rate: s.completion_rate,
  }));

  const streakData = streaks.map((s) => ({
    name: s.habit_name.length > 12 ? s.habit_name.slice(0, 12) + '…' : s.habit_name,
    current: s.current_streak,
    best: s.best_streak,
  }));

  const trendData = snapshots.slice(-14).map((s) => ({
    date: s.date.slice(5),
    rate: s.completion_rate,
  }));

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
            <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: 'var(--text-muted)' }}>Overview</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight" style={{ color: 'var(--text-heading)' }}>A calmer dashboard for your daily operating rhythm</h1>
            <p className="mt-3 text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>
              See completion quality, streak health, and short-term trend lines without hunting through the product.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
            <MiniStat label="Completion" value={`${stats.today_completion_rate}%`} />
            <MiniStat label="Active" value={`${stats.active_habits}`} />
            <MiniStat label="Current streak" value={`${stats.current_streak}d`} />
            <MiniStat label="Monthly" value={`${stats.monthly_completion_rate}%`} />
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border px-4 py-3 text-sm" style={{ background: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.18)', color: '#ef4444' }}>
          {error}
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🎯" title="Active Habits" value={stats.active_habits} color="primary" />
        <StatCard
          icon="✅"
          title="Today's Completion"
          value={`${stats.today_completion_rate}%`}
          color={stats.today_completion_rate >= 80 ? 'green' : stats.today_completion_rate >= 50 ? 'amber' : 'red'}
        />
        <StatCard icon="🔥" title="Current Streak" value={`${stats.current_streak} days`} subtitle={`Best: ${stats.best_streak} days`} color="amber" />
        <StatCard icon="📅" title="Monthly Rate" value={`${stats.monthly_completion_rate}%`} color="blue" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Trend Area Chart */}
        <div className="glass-card rounded-[24px] p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-label)' }}>Daily Completion Trend (Last 14 Days)</h3>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: chart.tick }} stroke={chart.stroke} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: chart.tick }} stroke={chart.stroke} />
                <Tooltip contentStyle={chart.contentStyle} formatter={(v: number) => [`${v}%`, 'Completion']} />
                <Area type="monotone" dataKey="rate" stroke="#6366f1" fill="url(#trendGrad)" strokeWidth={2} dot={{ r: 3, fill: '#6366f1' }} activeDot={{ r: 5, fill: '#818cf8' }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChartState icon="📈" message="No data yet. Start checking in!" />
          )}
        </div>

        {/* Habit Completion Bar Chart */}
        <div className="glass-card rounded-[24px] p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-label)' }}>Habit Completion Rates</h3>
          {completionData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={completionData}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: chart.tick }} stroke={chart.stroke} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: chart.tick }} stroke={chart.stroke} />
                <Tooltip contentStyle={chart.contentStyle} formatter={(v: number) => [`${v}%`, 'Rate']} />
                <Bar dataKey="rate" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChartState icon="🎯" message="No habits yet." />
          )}
        </div>
      </div>

      {/* Streaks and Pie Chart */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="glass-card rounded-[24px] p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-label)' }}>Habit Streaks</h3>
          {streakData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={streakData}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: chart.tick }} stroke={chart.stroke} />
                <YAxis tick={{ fontSize: 12, fill: chart.tick }} stroke={chart.stroke} />
                <Tooltip contentStyle={chart.contentStyle} />
                <Legend wrapperStyle={{ color: 'var(--text-secondary)', fontSize: '12px' }} />
                <Bar dataKey="current" fill="#6366f1" name="Current" radius={[6, 6, 0, 0]} />
                <Bar dataKey="best" fill="#c7d2fe" name="Best" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChartState icon="🔥" message="No streak data." />
          )}
        </div>

        <div className="glass-card rounded-[24px] p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-label)' }}>Weekly Overview</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Completed', value: stats.weekly_completion_rate },
                  { name: 'Remaining', value: Math.max(0, 100 - stats.weekly_completion_rate) },
                ]}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={5}
                dataKey="value"
                strokeWidth={0}
              >
                <Cell fill="#6366f1" />
                <Cell fill="var(--bg-muted)" />
              </Pie>
              <Tooltip contentStyle={chart.contentStyle} formatter={(v: number) => [`${v.toFixed(1)}%`]} />
              <Legend wrapperStyle={{ color: 'var(--text-secondary)', fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function EmptyChartState({ icon, message }: { icon: string; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16" style={{ color: 'var(--text-muted)' }}>
      <span className="text-3xl mb-2">{icon}</span>
      <p className="text-sm">{message}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border px-4 py-3" style={{ background: 'var(--premium-muted-panel)', borderColor: 'var(--premium-muted-border)' }}>
      <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>{label}</p>
      <p className="mt-2 text-2xl font-semibold" style={{ color: 'var(--text-heading)' }}>{value}</p>
    </div>
  );
}
