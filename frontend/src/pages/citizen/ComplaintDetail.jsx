import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, Building2, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../hooks/useLanguage';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  formatDateTime,
  getCategoryLabel,
  getStatusColor,
  getStatusLabel,
} from '../../utils/helpers';

export default function ComplaintDetail() {
  const { lang, t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState(null);
  const [statusHistory, setStatusHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await api.get(`/complaints/${id}`);
        setComplaint(res.data.complaint);
        setStatusHistory(res.data.statusHistory || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load complaint details.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  if (loading) {
    return <LoadingSpinner text="Loading complaint details..." />;
  }

  if (error || !complaint) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-primary hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div className="p-4 rounded-xl bg-error-light border border-error text-red-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error || 'Complaint not found.'}</span>
        </div>
      </div>
    );
  }

  const coords = complaint.location?.coordinates;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-primary hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Header Card */}
      <div className="bg-background border border-border rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-text-secondary uppercase tracking-wide">
              Complaint ID
            </p>
            <h1 className="text-2xl font-bold text-text-primary">
              {complaint.complaintId}
            </h1>
          </div>
          <span
            className={`text-sm font-semibold px-3 py-1 rounded-lg border ${getStatusColor(
              complaint.status
            )}`}
          >
            {getStatusLabel(complaint.status, lang)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border-light text-sm">
          <div className="flex items-center gap-2 text-text-secondary">
            <Building2 className="w-4 h-4 shrink-0" />
            <span>
              {complaint.departmentId?.name || 'Department'} •{' '}
              {complaint.corporationId?.name || 'Municipal Corporation'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-text-secondary">
            <Calendar className="w-4 h-4 shrink-0" />
            <span>Submitted {formatDateTime(complaint.createdAt)}</span>
          </div>
          {coords && coords.length === 2 && (
            <div className="flex items-center gap-2 text-text-secondary sm:col-span-2">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>
                GPS: {coords[1].toFixed(5)}, {coords[0].toFixed(5)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Image & Description */}
      <div className="bg-background border border-border rounded-xl p-5 sm:p-6 space-y-4">
        <div>
          <p className="text-xs font-medium text-text-secondary uppercase tracking-wide">
            {t('categoryLabel')}
          </p>
          <p className="text-base font-semibold text-text-primary mt-0.5">
            {getCategoryLabel(complaint.category, lang)}
          </p>
        </div>

        {complaint.imageUrl && (
          <div>
            <p className="text-xs font-medium text-text-secondary uppercase tracking-wide mb-2">
              Captured Photo
            </p>
            <img
              src={complaint.imageUrl}
              alt="Civic complaint"
              className="w-full max-h-80 object-cover rounded-lg border border-border"
            />
          </div>
        )}

        <div>
          <p className="text-xs font-medium text-text-secondary uppercase tracking-wide">
            Your Description
          </p>
          <p className="text-sm text-text-primary mt-1 whitespace-pre-line">
            {complaint.originalDescription || 'No written description provided.'}
          </p>
        </div>

        {complaint.aiDescription &&
          complaint.aiDescription !== complaint.originalDescription && (
            <div className="p-3 rounded-lg bg-background-secondary border border-border-light">
              <p className="text-xs font-medium text-text-secondary uppercase tracking-wide">
                AI Image Summary
              </p>
              <p className="text-sm text-text-primary mt-1">{complaint.aiDescription}</p>
            </div>
          )}
      </div>

      {/* Status History */}
      <div className="bg-background border border-border rounded-xl p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Status Updates</h2>

        {statusHistory.length === 0 ? (
          <p className="text-sm text-text-secondary">No status updates recorded yet.</p>
        ) : (
          <div className="space-y-4">
            {statusHistory.map((item) => (
              <div
                key={item._id}
                className="relative pl-5 border-l-2 border-primary pb-2 last:pb-0"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-primary border border-border absolute -left-[6px] top-1.5" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-text-primary">
                    {getStatusLabel(item.newStatus, lang)}
                  </span>
                  <span className="text-xs text-text-secondary">
                    {formatDateTime(item.createdAt)}
                  </span>
                </div>
                {item.explanation && (
                  <p className="text-sm text-text-secondary mt-1">{item.explanation}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
