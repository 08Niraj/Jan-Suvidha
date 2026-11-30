import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Phone, Lock, Eye, EyeOff, AlertCircle, Zap } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import LanguageToggle from '../components/LanguageToggle';

export default function LoginPage() {
  const { user, login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'staff' ? '/staff/dashboard' : '/citizen/dashboard', {
        replace: true,
      });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!phone.trim() || !password) {
      setError('Please enter your phone number and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login(phone.trim(), password);
      navigate(
        loggedInUser.role === 'staff' ? '/staff/dashboard' : '/citizen/dashboard',
        { replace: true }
      );
    } catch (err) {
      setError(
        err.response?.data?.message || 'Login failed. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoPhone, demoPassword) => {
    setError('');
    setPhone(demoPhone);
    setPassword(demoPassword);
    setSubmitting(true);
    try {
      const loggedInUser = await login(demoPhone, demoPassword);
      navigate(
        loggedInUser.role === 'staff' ? '/staff/dashboard' : '/citizen/dashboard',
        { replace: true }
      );
    } catch (err) {
      setError(
        err.response?.data?.message || 'Demo login failed. Please ensure the database is seeded.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background-secondary flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md bg-background border border-border rounded-xl p-6 sm:p-8">
        <div className="flex justify-end mb-2">
          <LanguageToggle />
        </div>
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary-light border border-border mb-3">
            <span className="text-xl font-bold text-text-primary">JS</span>
          </div>
          <h1 className="text-2xl font-bold text-text-primary">JanSuno</h1>
          <p className="text-sm text-text-secondary mt-1">
            {t('tagline')}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-error-light border border-error text-red-800 text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="phone"
              className="block text-sm font-medium text-text-primary mb-1.5"
            >
              {t('phoneNumber')}
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t('phonePlaceholder')}
                className="w-full pl-10 pr-3 py-2.5 bg-background border border-border rounded-lg text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary"
                autoComplete="tel"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-text-primary mb-1.5"
            >
              {t('password')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('passwordPlaceholder')}
                className="w-full pl-10 pr-10 py-2.5 bg-background border border-border rounded-lg text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? t('loggingIn') : t('loginBtn')}
          </button>
        </form>

        <div className="mt-5 pt-5 border-t border-border-light space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary text-center">
            Quick Demo Access (For Judges &amp; Evaluators)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleDemoLogin('9999999999', 'citizen123')}
              disabled={submitting}
              className="w-full py-2.5 px-3 bg-primary-light hover:bg-primary text-text-primary font-semibold border border-border rounded-lg transition-colors disabled:opacity-60 cursor-pointer inline-flex items-center justify-center gap-1.5 text-sm"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>Demo Citizen</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('9000000001', 'staff123')}
              disabled={submitting}
              className="w-full py-2.5 px-3 bg-background-secondary hover:bg-primary-light text-text-primary font-semibold border border-border rounded-lg transition-colors disabled:opacity-60 cursor-pointer inline-flex items-center justify-center gap-1.5 text-sm"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>Demo Staff (Roads)</span>
            </button>
          </div>
          <p className="text-xs text-text-secondary text-center">
            One-click login &mdash; no need to type phone or password. Citizen: <span className="font-medium text-text-primary">9999999999</span> / <span className="font-medium text-text-primary">citizen123</span> &bull; Staff: <span className="font-medium text-text-primary">9000000001</span> / <span className="font-medium text-text-primary">staff123</span>.
          </p>
        </div>

        <p className="mt-5 text-center text-sm text-text-secondary">
          {t('newToJanSuno')}{' '}
          <Link
            to="/register"
            className="font-semibold text-text-primary underline decoration-primary decoration-2 underline-offset-2"
          >
            {t('createCitizenAccount')}
          </Link>
        </p>
      </div>
    </div>
  );
}
