import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Landmark,
  Phone,
  Mail,
  ShieldCheck,
  User,
  Calendar,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/helpers';

export default function StaffProfile() {
  const { user: authUser } = useAuth();
  const [profile, setProfile] = useState(authUser || null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const [meRes, statsRes] = await Promise.all([
          api.get('/auth/me'),
          api.get('/department/stats'),
        ]);
        if (meRes.data?.user) setProfile(meRes.data.user);
        if (statsRes.data?.stats) setStats(statsRes.data.stats);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load profile details.');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  if (loading) {
    return <LoadingSpinner text="Loading department profile..." />;
  }

  const departmentName =
    profile?.departmentId?.name || profile?.department || 'Municipal Department';
  const corporationName =
    profile?.corporationId?.name || 'Municipal Corporation';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">
          Department Profile
        </h1>
        <p className="text-sm text-text-secondary">
          Account and assigned municipal department information
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-error-light border border-error text-red-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Header Card */}
      <div className="bg-background border border-border rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-full bg-primary-light border border-border flex items-center justify-center shrink-0">
            <span className="text-xl font-bold text-primary-dark">
              {profile?.name?.charAt(0)?.toUpperCase() || 'S'}
            </span>
          </div>
          <div>
            <h2 className="text-xl font-bold text-text-primary">
              {profile?.name || 'Department Staff'}
            </h2>
            <p className="text-sm text-text-secondary">
              {departmentName} &bull; {corporationName}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-light border border-border text-xs font-semibold text-text-primary uppercase">
          <ShieldCheck className="w-4 h-4" />
          <span>{profile?.role || 'staff'}</span>
        </span>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-background border border-border rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">
            Staff Account
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-text-secondary shrink-0" />
              <div>
                <p className="text-xs text-text-secondary">Full Name</p>
                <p className="font-medium text-text-primary">{profile?.name || '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-text-secondary shrink-0" />
              <div>
                <p className="text-xs text-text-secondary">Phone Number</p>
                <p className="font-medium text-text-primary">{profile?.phone || '—'}</p>
              </div>
            </div>
            {profile?.email && (
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-text-secondary shrink-0" />
                <div>
                  <p className="text-xs text-text-secondary">Email</p>
                  <p className="font-medium text-text-primary">{profile.email}</p>
                </div>
              </div>
            )}
            {profile?.createdAt && (
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-text-secondary shrink-0" />
                <div>
                  <p className="text-xs text-text-secondary">Joined</p>
                  <p className="font-medium text-text-primary">
                    {formatDate(profile.createdAt)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-background border border-border rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">
            Assigned Department
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3">
              <Building2 className="w-4 h-4 text-text-secondary shrink-0" />
              <div>
                <p className="text-xs text-text-secondary">Department</p>
                <p className="font-medium text-text-primary">{departmentName}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Landmark className="w-4 h-4 text-text-secondary shrink-0" />
              <div>
                <p className="text-xs text-text-secondary">Municipal Corporation</p>
                <p className="font-medium text-text-primary">{corporationName}</p>
              </div>
            </div>
          </div>

          {stats && (
            <div className="pt-3 border-t border-border-light grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-lg bg-background-secondary">
                <p className="text-lg font-bold text-text-primary">{stats.total}</p>
                <p className="text-xs text-text-secondary">Total</p>
              </div>
              <div className="p-2 rounded-lg bg-warning-light">
                <p className="text-lg font-bold text-amber-900">
                  {stats.pending + stats.inProcess}
                </p>
                <p className="text-xs text-amber-900">Active</p>
              </div>
              <div className="p-2 rounded-lg bg-success-light">
                <p className="text-lg font-bold text-green-800">{stats.resolved}</p>
                <p className="text-xs text-green-800">Resolved</p>
              </div>
            </div>
          )}

          <Link
            to="/staff/complaints"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-dark hover:underline"
          >
            <span>View Department Complaints</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
