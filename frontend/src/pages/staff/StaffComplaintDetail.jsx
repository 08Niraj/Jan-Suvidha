import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Phone,
  MapPin,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  formatDateTime,
  getCategoryLabel,
  getStatusColor,
  getStatusLabel,
} from '../../utils/helpers';

export default function StaffComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState(null);
  const [statusHistory, setStatusHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newStatus, setNewStatus] = useState('IN_PROCESS');
  const [explanation, setExplanation] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');

  const fetchDetail = useCallback(async () => {
    try {
      const res = await api.get(`/department/complaints/${id}`);
      setComplaint(res.data.complaint);
      setStatusHistory(res.data.statusHistory || []);
      setNewStatus(res.data.complaint.status);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load complaint details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setUpdateError('');
    setUpdateSuccess('');

    if (
      ['RESOLVED', 'REJECTED'].includes(newStatus) &&
      !explanation.trim()
    ) {
      setUpdateError(
        `An explanation is required when marking a complaint as ${getStatusLabel(
          newStatus
        )}.`
      );
      return;
    }

    setUpdating(true);
    try {
      await api.patch(`/department/complaints/${id}/status`, {
        newStatus,
        explanation: explanation.trim(),
      });
      setExplanation('');
      setUpdateSuccess('Complaint status updated successfully.');
      await fetchDetail();
    } catch (err) {
      setUpdateError(
        err.response?.data?.message || 'Failed to update complaint status.'
      );
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading complaint..." />;
  }

  if (error || !complaint) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-primary hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Complaints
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
    <div className="max-w-5xl mx-auto space-y-6">
      <button
        onClick={() => navigate('/staff/complaints')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-primary hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Complaints
      </button>

      {/* Header */}
      <div className="bg-background border border-border rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-text-secondary uppercase">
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
          {getStatusLabel(complaint.status)}
        </span>
      </div>

      {/* Two-Column Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Photo + Citizen + Location */}
        <div className="space-y-5">
          {complaint.imageUrl ? (
            <div className="bg-background border border-border rounded-xl p-4">
              <p className="text-xs font-medium text-text-secondary uppercase mb-2">
                Submitted Photo
              </p>
              <a href={complaint.imageUrl} target="_blank" rel="noreferrer">
                <img
                  src={complaint.imageUrl}
                  alt="Complaint evidence"
                  className="w-full max-h-80 object-cover rounded-lg border border-border"
                />
              </a>
            </div>
          ) : (
            <div className="bg-background-secondary border border-border rounded-xl p-8 text-center text-sm text-text-secondary">
              No photograph attached to this complaint.
            </div>
          )}

          <div className="bg-background border border-border rounded-xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-text-primary">
              Citizen & Location
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-text-primary">
                <User className="w-4 h-4 text-text-secondary" />
                <span>{complaint.citizenId?.name || 'Citizen'}</span>
              </div>
              <div className="flex items-center gap-2 text-text-primary">
                <Phone className="w-4 h-4 text-text-secondary" />
                <span>{complaint.citizenId?.phone || '-'}</span>
              </div>
              <div className="flex items-center gap-2 text-text-secondary">
                <Calendar className="w-4 h-4" />
                <span>Submitted {formatDateTime(complaint.createdAt)}</span>
              </div>
              {coords && coords.length === 2 && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2 text-text-secondary">
                    <MapPin className="w-4 h-4" />
                    <span>
                      {coords[1].toFixed(5)}, {coords[0].toFixed(5)}
                    </span>
                  </div>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${coords[1]}&mlon=${coords[0]}#map=17/${coords[1]}/${coords[0]}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-text-primary underline"
                  >
                    <span>Map</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Descriptions + Status Update */}
        <div className="space-y-5">
          <div className="bg-background border border-border rounded-xl p-5 space-y-4">
            <div>
              <p className="text-xs font-medium text-text-secondary uppercase">
                Issue Category
              </p>
              <p className="text-base font-semibold text-text-primary mt-0.5">
                {getCategoryLabel(complaint.category)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-text-secondary uppercase">
                Citizen Description
              </p>
              <p className="text-sm text-text-primary mt-1 whitespace-pre-line">
                {complaint.originalDescription || 'No written description provided.'}
              </p>
            </div>

            {complaint.aiDescription && (
              <div className="p-3 rounded-lg bg-background-secondary border border-border-light space-y-1">
                <p className="text-xs font-medium text-text-secondary uppercase">
                  AI Analysis
                </p>
                <p className="text-sm text-text-primary">{complaint.aiDescription}</p>
                {complaint.aiCategory && (
                  <p className="text-xs text-text-secondary">
                    Suggested: {getCategoryLabel(complaint.aiCategory)}
                    {typeof complaint.aiConfidence === 'number'
                      ? ` (${Math.round(complaint.aiConfidence * 100)}%)`
                      : ''}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Update Status Form */}
          <form
            onSubmit={handleStatusUpdate}
            className="bg-background border border-border rounded-xl p-5 space-y-4"
          >
            <h2 className="text-base font-semibold text-text-primary">
              Update Complaint Status
            </h2>

            {updateError && (
              <div className="p-3 rounded-lg bg-error-light border border-error text-red-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{updateError}</span>
              </div>
            )}

            {updateSuccess && (
              <div className="p-3 rounded-lg bg-success-light border border-success text-green-900 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{updateSuccess}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="newStatus"
                className="block text-sm font-medium text-text-primary mb-1.5"
              >
                New Status
              </label>
              <select
                id="newStatus"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full px-3 py-2.5 bg-background border border-border rounded-lg text-sm text-text-primary"
              >
                <option value="PENDING_VERIFICATION">Pending Verification</option>
                <option value="IN_PROCESS">In Process</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="explanation"
                className="block text-sm font-medium text-text-primary mb-1.5"
              >
                Explanation{' '}
                {['RESOLVED', 'REJECTED'].includes(newStatus) && (
                  <span className="text-error">*</span>
                )}
              </label>
              <textarea
                id="explanation"
                rows={3}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Provide a clear update for the citizen (e.g., Repair team assigned, Pothole filled)..."
                className="w-full p-3 bg-background border border-border rounded-lg text-sm text-text-primary placeholder:text-text-secondary"
              />
            </div>

            <button
              type="submit"
              disabled={updating}
              className="w-full py-2.5 px-4 bg-primary hover:bg-primary-dark text-text-primary font-semibold border border-border rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              {updating ? 'Updating...' : 'Update Status'}
            </button>
          </form>
        </div>
      </div>

      {/* Status History */}
      <div className="bg-background border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold text-text-primary mb-4">
          Status History
        </h2>
        {statusHistory.length === 0 ? (
          <p className="text-sm text-text-secondary">No history entries yet.</p>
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
                    {getStatusLabel(item.previousStatus)} →{' '}
                    {getStatusLabel(item.newStatus)}
                  </span>
                  <span className="text-xs text-text-secondary">
                    {formatDateTime(item.createdAt)} • By{' '}
                    {item.updatedBy?.name || 'System'}
                  </span>
                </div>
                {item.explanation && (
                  <p className="text-sm text-text-secondary mt-1">
                    {item.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
