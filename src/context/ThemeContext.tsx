import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

type ThemeMode = "light";

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: "light";
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function applyTheme() {
  document.documentElement.classList.remove("dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [resolvedTheme] = useState<"light">("light");

  useEffect(() => {
    applyTheme();
    localStorage.setItem("sazam-theme", "light");
  }, []);

  const setTheme = () => {
    setThemeState("light");
    localStorage.setItem("sazam-theme", "light");
    applyTheme();
  };

  const toggleTheme = () => {
    setTheme();
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

// Persist theme to settings when authenticated
export async function persistThemeSetting(theme: ThemeMode = "light") {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  await supabase.from("settings").upsert(
    { user_id: session.user.id, theme },
    { onConflict: "user_id" }
  );
}
