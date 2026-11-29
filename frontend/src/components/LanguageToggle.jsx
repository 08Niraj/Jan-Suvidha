import { Languages } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { UI_LANGUAGES } from '../utils/translations';

export default function LanguageToggle() {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="inline-flex items-center bg-background-secondary border border-border rounded-lg p-0.5"
      role="group"
      aria-label="Select UI language"
    >
      <Languages className="w-3.5 h-3.5 text-text-secondary mx-1.5 hidden sm:inline" />
      {UI_LANGUAGES.map((item) => {
        const active = lang === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLang(item.code)}
            title={item.fullLabel}
            className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              active
                ? 'bg-primary text-text-primary border border-border'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
