import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../hooks/useLanguage';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  CATEGORIES,
  formatDate,
  getCategoryLabel,
  getStatusColor,
  getStatusLabel,
  truncateText,
} from '../../utils/helpers';

export default function StaffComplaints() {
  const { lang, t } = useLanguage();
  const [complaints, setComplaints] = useState([]);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 15 };
      if (status) params.status = status;
      if (category) params.category = category;
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;

      const res = await api.get('/department/complaints', { params });
      setComplaints(res.data.complaints || []);
      setPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [page, status, category, fromDate, toDate]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const resetFilters = () => {
    setStatus('');
    setCategory('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            Department Complaints
          </h1>
          <p className="text-sm text-text-secondary">
            Showing {complaints.length} of {total} assigned complaints
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-background border border-border rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
          <Filter className="w-4 h-4" />
          <span>Filters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-background border border-border rounded-lg text-sm text-text-primary"
          >
            <option value="">All Statuses</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="IN_PROCESS">In Process</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-background border border-border rounded-lg text-sm text-text-primary"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="px-3 py-2 bg-background border border-border rounded-lg text-sm text-text-primary"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="px-3 py-2 bg-background border border-border rounded-lg text-sm text-text-primary"
          />

          <button
            type="button"
            onClick={resetFilters}
            className="px-3 py-2 bg-background-secondary hover:bg-primary-light border border-border rounded-lg text-sm font-medium text-text-primary cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-error-light border border-error text-red-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner text="Loading complaints..." />
      ) : complaints.length === 0 ? (
        <div className="bg-background border border-border rounded-xl p-10 text-center">
          <p className="font-medium text-text-primary">No matching complaints</p>
          <p className="text-sm text-text-secondary mt-1">
            Try adjusting your filters or check back later.
          </p>
        </div>
      ) : (
        <div className="bg-background border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-background-secondary border-b border-border text-xs uppercase text-text-secondary">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Citizen</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-light">
                {complaints.map((c) => {
                  const coords = c.location?.coordinates;
                  return (
                    <tr key={c._id} className="hover:bg-background-secondary">
                      <td className="py-3 px-4 font-semibold text-text-primary whitespace-nowrap">
                        {c.complaintId}
                      </td>
                      <td className="py-3 px-4 text-text-primary whitespace-nowrap">
                        {c.citizenId?.name || 'Citizen'}
                      </td>
                      <td className="py-3 px-4 text-text-primary whitespace-nowrap">
                        {getCategoryLabel(c.category, lang)}
                      </td>
                      <td className="py-3 px-4 text-text-secondary max-w-xs">
                        {truncateText(c.originalDescription, 60) || '-'}
                      </td>
                      <td className="py-3 px-4 text-text-secondary whitespace-nowrap text-xs">
                        {coords && coords.length === 2
                          ? `${coords[1].toFixed(4)}, ${coords[0].toFixed(4)}`
                          : '-'}
                      </td>
                      <td className="py-3 px-4 text-text-secondary whitespace-nowrap">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-md border ${getStatusColor(
                            c.status
                          )}`}
                        >
                          {getStatusLabel(c.status, lang)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Link
                          to={`/staff/complaints/${c._id}`}
                          className="inline-block px-3 py-1 bg-primary-light hover:bg-primary text-text-primary text-xs font-semibold border border-border rounded-md"
                        >
                          {t('view')}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border-light bg-background-secondary">
              <span className="text-xs text-text-secondary">
                Page {page} of {pages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="p-1.5 border border-border rounded-md bg-background disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1.5 border border-border rounded-md bg-background disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
