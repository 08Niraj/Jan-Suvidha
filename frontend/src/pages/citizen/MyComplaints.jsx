import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, AlertCircle, FileText } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../hooks/useLanguage';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  formatDate,
  getCategoryLabel,
  getStatusColor,
  getStatusLabel,
  truncateText,
} from '../../utils/helpers';

const FILTER_TABS = [
  { key: 'ALL', labelKey: 'all' },
  { key: 'PENDING_VERIFICATION', labelKey: 'pending' },
  { key: 'IN_PROCESS', labelKey: 'inProcess' },
  { key: 'RESOLVED', labelKey: 'resolved' },
  { key: 'REJECTED', labelKey: 'rejected' },
];

export default function MyComplaints() {
  const { lang, t } = useLanguage();
  const [complaints, setComplaints] = useState([]);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const res = await api.get('/complaints/my');
        setComplaints(res.data.complaints || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load complaints.');
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, []);

  const filteredComplaints =
    activeFilter === 'ALL'
      ? complaints
      : complaints.filter((c) => c.status === activeFilter);

  if (loading) {
    return <LoadingSpinner text="Loading your complaints..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">{t('myComplaints')}</h1>
          <p className="text-sm text-text-secondary">
            {t('myComplaintsSubtitle')}
          </p>
        </div>
        <Link
          to="/citizen/report"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-dark text-text-primary font-semibold text-sm border border-border rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          {t('reportAnIssue')}
        </Link>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-error-light border border-error text-red-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveFilter(tab.key)}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
              activeFilter === tab.key
                ? 'bg-primary text-text-primary border-border'
                : 'bg-background text-text-secondary border-border-light hover:border-border'
            }`}
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

      {filteredComplaints.length === 0 ? (
        <div className="bg-background border border-border rounded-xl p-10 text-center">
          <FileText className="w-10 h-10 text-text-secondary mx-auto mb-3" />
          <p className="text-text-primary font-medium">{t('noComplaintsFound')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredComplaints.map((c) => (
            <Link
              key={c._id}
              to={`/citizen/complaints/${c._id}`}
              className="block bg-background border border-border rounded-xl p-4 hover:bg-background-secondary transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="font-bold text-text-primary">{c.complaintId}</span>
                <span
                  className={`text-xs font-medium px-2.5 py-0.5 rounded-md border ${getStatusColor(
                    c.status
                  )}`}
                >
                  {getStatusLabel(c.status, lang)}
                </span>
              </div>
              <p className="text-sm font-semibold text-text-primary">
                {getCategoryLabel(c.category, lang)}
              </p>
              {c.originalDescription && (
                <p className="text-sm text-text-secondary mt-1">
                  {truncateText(c.originalDescription, 140)}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-border-light text-xs text-text-secondary">
                <span>{c.departmentId?.name || 'Department assigned'}</span>
                <span>Submitted on {formatDate(c.createdAt)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
