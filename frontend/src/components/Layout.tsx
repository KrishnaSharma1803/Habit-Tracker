import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import VelaLogo from './VelaLogo';
import { Menu } from 'lucide-react';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen relative overflow-hidden" style={{ background: 'var(--bg-base)' }}>
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 left-[18%] h-72 w-72 rounded-full blur-3xl opacity-70" style={{ background: 'var(--shell-orb-primary)' }} />
        <div className="absolute top-[28%] right-[8%] h-80 w-80 rounded-full blur-3xl opacity-60" style={{ background: 'var(--shell-orb-secondary)' }} />
        <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(var(--shell-grid-color) 1px, transparent 1px), linear-gradient(90deg, var(--shell-grid-color) 1px, transparent 1px)', backgroundSize: '32px 32px', maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.45), transparent 82%)' }} />
      </div>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: 'var(--overlay)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — desktop: always visible; mobile: slide-in */}
      <div className={`
        fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <Sidebar onNavigate={() => setSidebarOpen(false)} />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 relative lg:pl-72">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 border-b sticky top-0 z-30 backdrop-blur-md" style={{ background: 'var(--mobile-header-bg)', borderColor: 'var(--border-color)' }}>
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg transition-colors"
            style={{ color: 'var(--text-secondary)' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-muted)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
          >
            <Menu size={20} />
          </button>
          <VelaLogo size={22} className="scale-[0.72] origin-left" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto relative">
          <div className="max-w-7xl mx-auto animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
