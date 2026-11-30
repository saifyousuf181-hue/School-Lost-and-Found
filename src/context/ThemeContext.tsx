import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';

export type Theme = 'light' | 'dark' | 'system';
export type AppFont = 'Montserrat/Inter' | 'Poppins' | 'Inter' | 'Manrope' | 'Nunito Sans';
export type TextSize = 'sm' | 'base' | 'lg' | 'xl';

export interface CookiePreferences {
  essential: boolean;
  functional: boolean;
  decided: boolean;
}

interface ThemeContextType {
  theme: Theme;
  setTheme: (t: Theme) => void;
  resolvedTheme: 'light' | 'dark';
  font: AppFont;
  setFont: (f: AppFont) => void;
  textSize: TextSize;
  setTextSize: (s: TextSize) => void;
  reducedMotion: boolean;
  setReducedMotion: (r: boolean) => void;
  cookies: CookiePreferences;
  setCookies: (c: Partial<CookiePreferences>) => void;
  showCookieModal: boolean;
  setShowCookieModal: (v: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Default strictly to light mode (official DPS Sharjah white and green theme)
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const explicitPref = localStorage.getItem('dps_theme_v2');
      if (explicitPref === 'dark') return 'dark';
      if (explicitPref === 'system') return 'system';
      if (explicitPref === 'light') return 'light';
      
      // Clear legacy dark preference so app opens strictly in light mode by default
      localStorage.removeItem('dps_theme');
      localStorage.setItem('dps_theme_v2', 'light');
    } catch {
      // ignore
    }
    return 'light';
  });

  const [font, setFontState] = useState<AppFont>(() => {
    return (localStorage.getItem('dps_font') as AppFont) || 'Montserrat/Inter';
  });

  const [textSize, setTextSizeState] = useState<TextSize>(() => {
    return (localStorage.getItem('dps_text_size') as TextSize) || 'base';
  });

  const [reducedMotion, setReducedMotionState] = useState<boolean>(() => {
    return localStorage.getItem('dps_reduced_motion') === 'true';
  });

  const [cookies, setCookiesState] = useState<CookiePreferences>(() => {
    try {
      const saved = localStorage.getItem('dps_cookies');
      if (saved) return JSON.parse(saved);
    } catch {
      // Fallback
    }
    return { essential: true, functional: true, decided: false };
  });

  const [showCookieModal, setShowCookieModal] = useState<boolean>(false);

  // Auto trigger cookie banner if not decided
  useEffect(() => {
    if (!cookies.decided) {
      setShowCookieModal(true);
    }
  }, [cookies.decided]);

  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemIsDark(e.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const resolvedTheme = useMemo<'light' | 'dark'>(() => {
    if (theme === 'system') {
      return systemIsDark ? 'dark' : 'light';
    }
    return theme;
  }, [theme, systemIsDark]);

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  useEffect(() => {
    const root = document.documentElement;
    // Map font family
    let fontCss = "'Montserrat', 'Inter', sans-serif";
    if (font === 'Poppins') fontCss = "'Poppins', sans-serif";
    if (font === 'Inter') fontCss = "'Inter', sans-serif";
    if (font === 'Manrope') fontCss = "'Manrope', sans-serif";
    if (font === 'Nunito Sans') fontCss = "'Nunito Sans', sans-serif";
    root.style.fontFamily = fontCss;

    // Font size scaling
    if (textSize === 'sm') root.style.fontSize = '14px';
    else if (textSize === 'base') root.style.fontSize = '16px';
    else if (textSize === 'lg') root.style.fontSize = '18px';
    else if (textSize === 'xl') root.style.fontSize = '20px';
  }, [font, textSize]);

  const setTheme = (t: Theme) => {
    setThemeState(t);
    try {
      localStorage.setItem('dps_theme_v2', t);
      localStorage.setItem('dps_theme', t);
    } catch {
      // ignore
    }
    const root = document.documentElement;
    const isDark = t === 'dark' || (t === 'system' && systemIsDark);
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  };

  const setFont = (f: AppFont) => {
    setFontState(f);
    localStorage.setItem('dps_font', f);
  };

  const setTextSize = (s: TextSize) => {
    setTextSizeState(s);
    localStorage.setItem('dps_text_size', s);
  };

  const setReducedMotion = (r: boolean) => {
    setReducedMotionState(r);
    localStorage.setItem('dps_reduced_motion', String(r));
  };

  const setCookies = (newPreferences: Partial<CookiePreferences>) => {
    setCookiesState((prev) => {
      const updated = { ...prev, ...newPreferences, decided: true };
      localStorage.setItem('dps_cookies', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        resolvedTheme,
        font,
        setFont,
        textSize,
        setTextSize,
        reducedMotion,
        setReducedMotion,
        cookies,
        setCookies,
        showCookieModal,
        setShowCookieModal,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};
