import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { translations, type Lang } from "@/i18n/translations";

const STORAGE_KEY = "sazam-lang";

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function detectInitialLang(): Lang {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "pt-BR" || stored === "en-US") return stored;
  const browser = navigator.language;
  if (browser.startsWith("pt")) return "pt-BR";
  return "en-US";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectInitialLang);

  const setLang = useCallback((newLang: Lang) => {
    setLangState(newLang);
    localStorage.setItem(STORAGE_KEY, newLang);
    document.documentElement.lang = newLang === "pt-BR" ? "pt-BR" : "en";
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "pt-BR" ? "pt-BR" : "en";
  }, [lang]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      const dict = translations[lang] ?? translations["pt-BR"];
      let str = dict[key] ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          str = str.replace(`{${k}}`, String(v));
        }
      }
      return str;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
