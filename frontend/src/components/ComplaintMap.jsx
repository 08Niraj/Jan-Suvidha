import { ExternalLink, MapPin } from 'lucide-react';

/**
 * Embedded OpenStreetMap view for a GeoJSON [lng, lat] coordinate pair.
 */
export default function ComplaintMap({ coordinates, address, heightClass = 'h-56' }) {
  if (!Array.isArray(coordinates) || coordinates.length !== 2) {
    return (
      <div className="p-4 rounded-lg bg-background-secondary border border-border-light text-xs text-text-secondary text-center">
        GPS coordinates not available for this complaint.
      </div>
    );
  }

  const [lng, lat] = coordinates;
  const embedUrl = `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
  const externalUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {address ? `${address} (${lat.toFixed(5)}, ${lng.toFixed(5)})` : `${lat.toFixed(5)}, ${lng.toFixed(5)}`}
          </span>
        </div>
        <a
          href={externalUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-text-primary underline shrink-0"
        >
          <span>Open Map</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <iframe
        title={`Issue location ${lat.toFixed(4)}, ${lng.toFixed(4)}`}
        src={embedUrl}
        loading="lazy"
        className={`w-full ${heightClass} rounded-lg border border-border bg-background-secondary`}
      />
    </div>
  );
}
