import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import VelaLogo from './VelaLogo';
import { Sun, Moon, LayoutDashboard, Sparkles, Target, CheckCircle2, Trophy, BarChart3, LogOut, X } from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/ai', label: 'AI Strategist', icon: Sparkles },
  { path: '/habits', label: 'Habits', icon: Target },
  { path: '/checkin', label: 'Check-in', icon: CheckCircle2 },
  { path: '/okrs', label: 'OKRs', icon: Trophy },
  { path: '/reports', label: 'Reports', icon: BarChart3 },
];

interface SidebarProps {
  onNavigate?: () => void;
}

export default function Sidebar({ onNavigate }: SidebarProps) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const handleNav = () => onNavigate?.();

  return (
    <aside
      className="w-72 flex flex-col min-h-screen border-r shrink-0 backdrop-blur-xl"
      style={{ background: 'var(--sidebar-panel-bg)', borderColor: 'var(--border-strong)' }}
    >
      {/* Brand */}
      <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-strong)' }}>
        <div>
          <VelaLogo size={28} className="scale-[0.9] origin-left" />
          <p className="mt-1 pl-1 text-[11px] font-medium tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>AI Life OS</p>
        </div>
        {onNavigate && (
          <button onClick={onNavigate} className="lg:hidden p-1.5 rounded-lg transition-colors" style={{ color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={handleNav}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'text-primary-600 shadow-sm'
                  : ''
              }`}
              style={isActive ? { background: 'var(--sidebar-active-bg)', border: '1px solid var(--sidebar-active-border)' } : { color: 'var(--text-secondary)' }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'var(--sidebar-hover-bg)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }
              }}
            >
              <Icon size={18} />
              {item.label}
              {isActive && (
                <div className="ml-auto h-2 w-2 rounded-full bg-primary-500 shadow-[0_0_18px_rgba(99,102,241,0.8)]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Theme toggle + User */}
      <div className="p-4 space-y-3 border-t" style={{ borderColor: 'var(--border-strong)' }}>
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-200"
          style={{ color: 'var(--text-secondary)' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--sidebar-hover-bg)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        </button>

        <div className="rounded-2xl border p-3" style={{ background: 'var(--sidebar-user-bg)', borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-glow-primary flex items-center justify-center text-white font-semibold text-sm shadow-glow shrink-0">
              {user?.full_name?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{user?.full_name}</p>
              <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 text-red-500 hover:bg-red-500/10"
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
