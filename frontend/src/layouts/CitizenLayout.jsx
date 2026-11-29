import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import LanguageToggle from '../components/LanguageToggle';
import {
  Home,
  ClipboardList,
  LogOut,
  Menu,
  X,
  Megaphone,
  Bot,
} from 'lucide-react';

const navItems = [
  { to: '/citizen/dashboard', labelKey: 'home', icon: Home },
  { to: '/citizen/report', labelKey: 'report', icon: Megaphone },
  { to: '/citizen/complaints', labelKey: 'myComplaints', icon: ClipboardList },
  { to: '/citizen/assistant', labelKey: 'assistant', icon: Bot },
];

export default function CitizenLayout() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  return (
    <div className="min-h-screen bg-background-secondary flex flex-col">
      {/* Top Navbar */}
      <header className="bg-background border-b border-border-light sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/citizen/dashboard" className="flex items-center gap-2">
            <Megaphone className="h-7 w-7 text-primary" />
            <span className="text-xl font-bold text-text-primary">
              Jan<span className="text-primary">Suno</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map(({ to, labelKey, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${
                  isActive(to)
                    ? 'text-primary-dark'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t(labelKey)}
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-3">
            <LanguageToggle />
            <span className="hidden sm:inline text-sm text-text-secondary">
              {user?.name}
            </span>
            <button
              onClick={logout}
              className="hidden md:flex items-center gap-1.5 text-sm text-text-secondary hover:text-error transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              {t('logout')}
            </button>

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 rounded-lg hover:bg-background-secondary transition-colors cursor-pointer"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5 text-text-primary" />
              ) : (
                <Menu className="h-5 w-5 text-text-primary" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border-light bg-background">
            <nav className="flex flex-col px-4 py-3 gap-1">
              {navItems.map(({ to, labelKey, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive(to)
                      ? 'bg-primary-light text-primary-dark'
                      : 'text-text-secondary hover:bg-background-secondary'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t(labelKey)}
                </Link>
              ))}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-error hover:bg-error-light transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                {t('logout')}
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-background border-t border-border-light z-30">
        <div className="flex justify-around items-center h-16">
          {navItems.slice(0, 3).map(({ to, labelKey, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center gap-1 px-3 py-1 ${
                isActive(to) ? 'text-primary-dark' : 'text-text-secondary'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{t(labelKey)}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* Spacer for bottom nav on mobile */}
      <div className="md:hidden h-16" />
    </div>
  );
}
