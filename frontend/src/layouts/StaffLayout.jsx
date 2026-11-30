import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import LanguageToggle from '../components/LanguageToggle';
import {
  LayoutDashboard,
  ClipboardList,
  User,
  LogOut,
  Menu,
  Megaphone,
  ChevronLeft,
} from 'lucide-react';

const sidebarItems = [
  { to: '/staff/dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
  { to: '/staff/complaints', labelKey: 'complaints', icon: ClipboardList },
  { to: '/staff/profile', labelKey: 'profile', icon: User },
];

export default function StaffLayout() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  return (
    <div className="min-h-screen bg-background-secondary flex">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 left-0 z-50 w-64 bg-background border-r border-border-light flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Sidebar header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-border-light">
          <Link to="/staff/dashboard" className="flex items-center gap-2">
            <Megaphone className="h-7 w-7 text-primary" />
            <span className="text-xl font-bold text-text-primary">
              Jan<span className="text-primary">Suno</span>
            </span>
          </Link>
          <button
            className="lg:hidden p-1 rounded hover:bg-background-secondary transition-colors cursor-pointer"
            onClick={() => setSidebarOpen(false)}
          >
            <ChevronLeft className="h-5 w-5 text-text-secondary" />
          </button>
        </div>

        {/* Sidebar nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
          {sidebarItems.map(({ to, labelKey, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive(to)
                  ? 'bg-primary-light text-primary-dark'
                  : 'text-text-secondary hover:bg-background-secondary hover:text-text-primary'
              }`}
            >
              <Icon className="h-5 w-5" />
              {t(labelKey)}
            </Link>
          ))}
        </nav>

        {/* Sidebar footer */}
        <div className="p-4 border-t border-border-light">
          <button
            onClick={logout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-text-secondary hover:text-error hover:bg-error-light transition-colors cursor-pointer"
          >
            <LogOut className="h-5 w-5" />
            {t('logout')}
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="h-16 bg-background border-b border-border-light flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 rounded-lg hover:bg-background-secondary transition-colors cursor-pointer"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5 text-text-primary" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs text-text-secondary uppercase tracking-wide">
                {user?.department || 'Staff Panel'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LanguageToggle />
            <div className="text-right">
              <p className="text-sm font-medium text-text-primary">
                {user?.name}
              </p>
              <p className="text-xs text-text-secondary">
                {user?.department || 'Staff'}
              </p>
            </div>
            <div className="h-9 w-9 rounded-full bg-primary-light flex items-center justify-center">
              <span className="text-sm font-semibold text-primary-dark">
                {user?.name?.charAt(0)?.toUpperCase() || 'S'}
              </span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-text-secondary hover:text-error hover:bg-error-light border border-border-light transition-colors cursor-pointer"
              title={t('logout')}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{t('logout')}</span>
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
