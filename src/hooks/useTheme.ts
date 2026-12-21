import { useEffect } from 'react';
import type { ThemeId } from '../types/match';

export function useThemeSync(theme: ThemeId) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-light', 'theme-dark', 'theme-oled', 'theme-ocean', 'dark');
    root.classList.add(`theme-${theme}`);
    if (theme !== 'light') {
      root.classList.add('dark');
    }
  }, [theme]);
}
