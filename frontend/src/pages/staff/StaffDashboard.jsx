import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  ArrowRight,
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

export default function StaffDashboard() {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProcess: 0,
    resolved: 0,
    rejected: 0,
  });
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, listRes] = await Promise.all([
          api.get('/department/stats'),
          api.get('/department/complaints?limit=10'),
        ]);
        if (statsRes.data.stats) setStats(statsRes.data.stats);
        setRecentComplaints(listRes.data.complaints || []);
      } catch (err) {
        setError(
          err.response?.data?.message || 'Failed to load department dashboard.'
        );
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return <LoadingSpinner text="Loading department dashboard..." />;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-background border border-border rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            {t('deptOverview')}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            {t('welcomeStaff', { name: user?.name || '' })} •{' '}
            {user?.departmentId?.name || 'Municipal Department'} (
            {user?.corporationId?.name || 'Corporation'})
          </p>
        </div>
        <Link
          to="/staff/complaints"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-lg transition-colors shrink-0"
        >
          <span>{t('manageAllComplaints')}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-error-light border border-error text-red-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-background border border-border rounded-xl p-4">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium uppercase">Total</span>
            <FileText className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-text-primary">{stats.total}</p>
        </div>

        <div className="bg-warning-light border border-border rounded-xl p-4">
          <div className="flex items-center justify-between text-amber-900 mb-2">
            <span className="text-xs font-medium uppercase">Pending</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-amber-950">{stats.pending}</p>
        </div>

        <div className="bg-primary-light border border-border rounded-xl p-4">
          <div className="flex items-center justify-between text-amber-950 mb-2">
            <span className="text-xs font-medium uppercase">In Process</span>
            <Loader2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-text-primary">{stats.inProcess}</p>
        </div>

        <div className="bg-success-light border border-border rounded-xl p-4">
          <div className="flex items-center justify-between text-green-900 mb-2">
            <span className="text-xs font-medium uppercase">Resolved</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-green-950">{stats.resolved}</p>
        </div>

        <div className="bg-error-light border border-border rounded-xl p-4 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-red-900 mb-2">
            <span className="text-xs font-medium uppercase">Rejected</span>
            <XCircle className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-red-950">{stats.rejected}</p>
        </div>
      </div>

      {/* Recent Complaints Table */}
      <div className="bg-background border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-text-primary">
            Recent Assigned Complaints
          </h2>
          <Link
            to="/staff/complaints"
            className="text-sm font-medium text-text-primary underline decoration-primary decoration-2 underline-offset-2"
          >
            View All
          </Link>
        </div>

        {recentComplaints.length === 0 ? (
          <p className="text-sm text-text-secondary py-6 text-center">
            No complaints assigned to your department yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase text-text-secondary">
                  <th className="py-2.5 pr-4">ID</th>
                  <th className="py-2.5 pr-4">Citizen</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Description</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-light">
                {recentComplaints.map((c) => (
                  <tr key={c._id} className="hover:bg-background-secondary">
                    <td className="py-3 pr-4 font-semibold text-text-primary whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="py-3 pr-4 text-text-primary whitespace-nowrap">
                      {c.citizenId?.name || 'Citizen'}
                    </td>
                    <td className="py-3 pr-4 text-text-primary whitespace-nowrap">
                      {getCategoryLabel(c.category, lang)}
                    </td>
                    <td className="py-3 pr-4 text-text-secondary max-w-xs">
                      {truncateText(c.originalDescription, 60) || '-'}
                    </td>
                    <td className="py-3 pr-4 text-text-secondary whitespace-nowrap">
                      {formatDate(c.createdAt)}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-md border ${getStatusColor(
                          c.status
                        )}`}
                      >
                        {getStatusLabel(c.status, lang)}
                      </span>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <Link
                        to={`/staff/complaints/${c._id}`}
                        className="inline-block px-3 py-1 bg-primary-light hover:bg-primary text-text-primary text-xs font-semibold border border-border rounded-md"
                      >
                        {t('view')}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
