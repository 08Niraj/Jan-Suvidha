import { createContext, useState, useCallback } from 'react';
import { TRANSLATIONS } from '../utils/translations';

export const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem('jansuno_lang');
    return ['en', 'hi', 'mr'].includes(saved) ? saved : 'en';
  });

  const setLang = useCallback((nextLang) => {
    if (!['en', 'hi', 'mr'].includes(nextLang)) return;
    localStorage.setItem('jansuno_lang', nextLang);
    setLangState(nextLang);
  }, []);

  const t = useCallback(
    (key, vars = {}) => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      let text = dict[key] ?? TRANSLATIONS.en[key] ?? key;
      for (const [k, v] of Object.entries(vars)) {
        text = text.replace(`{${k}}`, String(v));
      }
      return text;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}
