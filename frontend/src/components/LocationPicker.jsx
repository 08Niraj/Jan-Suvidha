import { useState, useEffect, useCallback } from 'react';
import { MapPin, RefreshCw, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';

export default function LocationPicker({ location, onLocationCapture }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const requestLocation = useCallback(() => {
    setError('');
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onLocationCapture({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLoading(false);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setError(
            'Location permission was denied. Please enable location in your browser settings and tap Retry.'
          );
        } else {
          setError('Unable to detect your GPS location. Please ensure GPS is on and retry.');
        }
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }, [onLocationCapture]);

  useEffect(() => {
    if (!location) {
      requestLocation();
    }
  }, [location, requestLocation]);

  return (
    <div className="space-y-4">
      {loading && (
        <div className="p-6 rounded-xl bg-background-secondary border border-border text-center space-y-2">
          <MapPin className="w-7 h-7 text-primary-dark mx-auto animate-bounce" />
          <p className="text-sm font-medium text-text-primary">
            Detecting your current GPS location...
          </p>
          <p className="text-xs text-text-secondary">
            Please allow location access if prompted by your browser.
          </p>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-error-light border border-error text-red-900 space-y-3">
          <div className="flex items-start gap-2 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={requestLocation}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-background border border-border rounded-lg text-sm font-medium text-text-primary cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Location</span>
          </button>
        </div>
      )}

      {location && !loading && (
        <div className="p-4 rounded-xl bg-success-light border border-border space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-green-900 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>Location Captured</span>
            </div>
            <button
              type="button"
              onClick={requestLocation}
              className="inline-flex items-center gap-1 text-xs font-medium text-text-primary underline cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>

          <p className="text-xs text-green-950">
            Latitude: <span className="font-mono">{location.lat.toFixed(6)}</span> •
            Longitude: <span className="font-mono">{location.lng.toFixed(6)}</span>
          </p>

          <a
            href={`https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}#map=17/${location.lat}/${location.lng}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-text-primary underline"
          >
            <span>Verify on OpenStreetMap</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}
