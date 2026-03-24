interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: string;
  color?: string;
}

export default function StatCard({ title, value, subtitle, icon, color = 'primary' }: StatCardProps) {
  const colorMap: Record<string, string> = {
    primary: 'rgba(99,102,241,0.12)',
    green: 'rgba(16,185,129,0.12)',
    amber: 'rgba(245,158,11,0.12)',
    red: 'rgba(239,68,68,0.12)',
    blue: 'rgba(59,130,246,0.12)',
  };
  const textMap: Record<string, string> = {
    primary: '#6366f1',
    green: '#10b981',
    amber: '#f59e0b',
    red: '#ef4444',
    blue: '#3b82f6',
  };
  const cardTint = colorMap[color] || colorMap.primary;
  const iconTint = textMap[color] || textMap.primary;

  return (
    <div className="glass-card rounded-[24px] p-5">
      <div className="flex items-start gap-4">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-2xl text-lg"
          style={{ background: cardTint, color: iconTint }}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>{title}</p>
          <p className="mt-3 text-[28px] font-semibold leading-none" style={{ color: 'var(--text-heading)' }}>{value}</p>
          {subtitle && <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
