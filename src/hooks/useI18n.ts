import { useState, useCallback, useEffect } from 'react';
import translationsData from '../data/translations.json';
import { Language } from '../types';

export function useI18n() {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('ecouncp_lang') as Language;
      if (saved && ['es', 'pt', 'en'].includes(saved)) {
        return saved;
      }
    } catch {}
    return 'es';
  });

  const [theme, setThemeState] = useState<'light' | 'dark' | 'system'>(() => {
    try {
      const saved = localStorage.getItem('ecouncp_theme');
      if (saved && ['light', 'dark', 'system'].includes(saved)) {
        return saved as 'light' | 'dark' | 'system';
      }
    } catch {}
    return 'system';
  });

  // Apply theme to document
  useEffect(() => {
    try {
      const root = document.documentElement;
      if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.toggle('dark', prefersDark);
      } else {
        root.classList.toggle('dark', theme === 'dark');
      }
      localStorage.setItem('ecouncp_theme', theme);
    } catch {}
  }, [theme]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try { localStorage.setItem('ecouncp_lang', lang); } catch {}
  }, []);

  const setTheme = useCallback((t: 'light' | 'dark' | 'system') => {
    setThemeState(t);
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const dict = (translationsData as Record<string, Record<string, string>>)[language] || translationsData.es;
      let text = dict[key] || (translationsData.es as Record<string, string>)[key] || key;

      if (params) {
        Object.entries(params).forEach(([paramKey, val]) => {
          text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(val));
        });
      }

      return text;
    },
    [language]
  );

  return { language, setLanguage, theme, setTheme, t };
}
