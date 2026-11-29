import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  FileText,
  Clock,
  Loader2,
  CheckCircle2,
  MessageCircle,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  formatDate,
  getCategoryLabel,
  getStatusColor,
  getStatusLabel,
  truncateText,
} from '../../utils/helpers';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const res = await api.get('/complaints/my');
        setComplaints(res.data.complaints || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load your complaints.');
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, []);

  const stats = {
    total: complaints.length,
    pending: complaints.filter(
      (c) => c.status === 'PENDING_VERIFICATION' || c.status === 'PENDING'
    ).length,
    inProcess: complaints.filter((c) => c.status === 'IN_PROCESS').length,
    resolved: complaints.filter((c) => c.status === 'RESOLVED').length,
  };

  const recentComplaints = complaints.slice(0, 5);

  if (loading) {
    return <LoadingSpinner text="Loading your dashboard..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Greeting & Primary CTA */}
      <div className="bg-background border border-border rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            {t('helloUser', { name: user?.name?.split(' ')[0] || 'Citizen' })}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            {t('dashboardSubtitle')}
          </p>
        </div>

        <Link
          to="/citizen/report"
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-xl transition-colors shrink-0"
        >
          <Plus className="w-5 h-5" />
          <span>{t('reportAnIssue')}</span>
        </Link>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-error-light border border-error text-red-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-background border border-border rounded-xl p-4">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium uppercase tracking-wide">{t('total')}</span>
            <FileText className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-text-primary">{stats.total}</p>
        </div>

        <div className="bg-warning-light border border-border rounded-xl p-4">
          <div className="flex items-center justify-between text-amber-900 mb-2">
            <span className="text-xs font-medium uppercase tracking-wide">{t('pending')}</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-amber-950">{stats.pending}</p>
        </div>

        <div className="bg-primary-light border border-border rounded-xl p-4">
          <div className="flex items-center justify-between text-amber-950 mb-2">
            <span className="text-xs font-medium uppercase tracking-wide">{t('inProcess')}</span>
            <Loader2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-text-primary">{stats.inProcess}</p>
        </div>

        <div className="bg-success-light border border-border rounded-xl p-4">
          <div className="flex items-center justify-between text-green-900 mb-2">
            <span className="text-xs font-medium uppercase tracking-wide">{t('resolved')}</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-green-950">{stats.resolved}</p>
        </div>
      </div>

      {/* Ask JanSuno Banner */}
      <Link
        to="/citizen/assistant"
        className="flex items-center justify-between bg-primary-light hover:bg-primary/30 border border-border rounded-xl p-4 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-background border border-border flex items-center justify-center shrink-0">
            <MessageCircle className="w-5 h-5 text-text-primary" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              {t('askJanSunoBannerTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary">
              {t('askJanSunoBannerSubtitle')}
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-text-primary shrink-0" />
      </Link>

      {/* Recent Complaints */}
      <div className="bg-background border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-text-primary">{t('recentComplaints')}</h2>
          <Link
            to="/citizen/complaints"
            className="text-sm font-medium text-text-primary underline decoration-primary decoration-2 underline-offset-2"
          >
            {t('viewAll')}
          </Link>
        </div>

        {recentComplaints.length === 0 ? (
          <div className="text-center py-8 bg-background-secondary rounded-lg border border-border-light">
            <p className="text-text-secondary text-sm mb-3">
              {t('noComplaintsYet')}
            </p>
            <Link
              to="/citizen/report"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-text-primary font-medium text-sm border border-border rounded-lg"
            >
              <Plus className="w-4 h-4" />
              {t('reportFirstIssue')}
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentComplaints.map((c) => (
              <Link
                key={c._id}
                to={`/citizen/complaints/${c._id}`}
                className="block p-4 rounded-lg border border-border-light hover:border-border bg-background-secondary transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="text-sm font-bold text-text-primary">
                    {c.complaintId}
                  </span>
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-md border ${getStatusColor(
                      c.status
                    )}`}
                  >
                    {getStatusLabel(c.status, lang)}
                  </span>
                </div>
                <p className="text-sm font-medium text-text-primary">
                  {getCategoryLabel(c.category, lang)}
                </p>
                {c.originalDescription && (
                  <p className="text-xs text-text-secondary mt-1">
                    {truncateText(c.originalDescription, 100)}
                  </p>
                )}
                <div className="flex items-center justify-between mt-2 text-xs text-text-secondary">
                  <span>{c.departmentId?.name || 'Assigned Department'}</span>
                  <span>{formatDate(c.createdAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
