import { CATEGORY_TRANSLATIONS, TRANSLATIONS } from './translations';

export const CATEGORIES = [
  { value: 'road_damage', label: 'Road Damage / Potholes' },
  { value: 'garbage_accumulation', label: 'Garbage Accumulation' },
  { value: 'drainage_sewage', label: 'Drainage & Sewage' },
  { value: 'illegal_banners', label: 'Illegal Banners & Posters' },
  { value: 'footpath_encroachment', label: 'Footpath Encroachment' },
  { value: 'streetlight_damage', label: 'Broken Streetlights' },
  { value: 'water_leakage', label: 'Water Leakage' },
  { value: 'public_property_damage', label: 'Damaged Public Property' },
  { value: 'construction_debris', label: 'Construction Debris' },
  { value: 'tree_related_issue', label: 'Tree Related Issue' },
  { value: 'stray_animal_issue', label: 'Stray Animal Issue' },
  { value: 'other_civic_issue', label: 'Other Civic Issue' },
];

export const CATEGORY_LABELS = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, c.label])
);

export const LANGUAGES = [
  { code: 'en-IN', label: 'English (India)', sarvamCode: 'en-IN' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)', sarvamCode: 'hi-IN' },
  { code: 'mr-IN', label: 'Marathi (मराठी)', sarvamCode: 'mr-IN' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)', sarvamCode: 'ta-IN' },
  { code: 'te-IN', label: 'Telugu (తెలుగు)', sarvamCode: 'te-IN' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)', sarvamCode: 'kn-IN' },
  { code: 'bn-IN', label: 'Bengali (বাংলা)', sarvamCode: 'bn-IN' },
  { code: 'gu-IN', label: 'Gujarati (ગુજરાતી)', sarvamCode: 'gu-IN' },
];

export function getCategoryLabel(category, lang = 'en') {
  const dict = CATEGORY_TRANSLATIONS[lang] || CATEGORY_TRANSLATIONS.en;
  return dict[category] || CATEGORY_LABELS[category] || category || 'Civic Issue';
}

export function getStatusLabel(status, lang = 'en') {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  switch (status) {
    case 'PENDING_VERIFICATION':
    case 'PENDING':
      return dict.pendingVerification || 'Pending Verification';
    case 'IN_PROCESS':
      return dict.inProcess || 'In Process';
    case 'RESOLVED':
      return dict.resolved || 'Resolved';
    case 'REJECTED':
      return dict.rejected || 'Rejected';
    case 'NEW':
      return dict.submitted || 'Submitted';
    default:
      return status || 'Unknown';
  }
}

export function getStatusColor(status) {
  switch (status) {
    case 'PENDING_VERIFICATION':
    case 'PENDING':
      return 'bg-warning-light text-amber-800 border-amber-300';
    case 'IN_PROCESS':
      return 'bg-primary-light text-amber-900 border-primary';
    case 'RESOLVED':
      return 'bg-success-light text-green-800 border-green-300';
    case 'REJECTED':
      return 'bg-error-light text-red-800 border-red-300';
    default:
      return 'bg-background-secondary text-text-secondary border-border-light';
  }
}

export function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function truncateText(text, maxLength = 90) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trim()}...`;
}
