'use client';

import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import EN from '@/locales/en';
import ZHTW from '@/locales/zh-TW';

type Locale = 'en' | 'zh-TW';

interface I18nContextType {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextType>({
  locale: 'en',
  setLocale: () => {},
  t: (k) => k,
});

const DICTS: Record<Locale, Record<string, string>> = { 'en': EN, 'zh-TW': ZHTW };

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en');

  useEffect(() => {
    const saved = localStorage.getItem('np:locale') as Locale | null;
    if (saved === 'en' || saved === 'zh-TW') setLocaleState(saved);
  }, []);

  function setLocale(l: Locale) {
    setLocaleState(l);
    localStorage.setItem('np:locale', l);
  }

  function t(key: string, vars?: Record<string, string | number>): string {
    let str = DICTS[locale][key] ?? DICTS['en'][key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replace(`{${k}}`, String(v));
      }
    }
    return str;
  }

  return <I18nContext.Provider value={{ locale, setLocale, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

export function LocaleToggle() {
  const { locale, setLocale } = useI18n();
  return (
    <div
      className="flex items-center rounded overflow-hidden font-display text-xs"
      style={{ border: '1px solid #ddd5c8' }}
    >
      {(['en', 'zh-TW'] as const).map((l, i) => (
        <button
          key={l}
          onClick={() => setLocale(l)}
          className="px-2.5 py-1.5 transition-all"
          style={{
            backgroundColor: locale === l ? '#1e1a14' : 'transparent',
            color: locale === l ? '#f0ebe0' : '#9a8f80',
            borderRight: i === 0 ? '1px solid #ddd5c8' : undefined,
          }}
        >
          {l === 'en' ? 'EN' : '中文'}
        </button>
      ))}
    </div>
  );
}
