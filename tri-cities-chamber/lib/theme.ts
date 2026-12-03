/** What the person picked in the Theme menu. "default" means follow the computer's setting. */
export type ThemeChoice = 'default' | 'light' | 'dark';

/** The colours the page can actually show. */
export type ResolvedTheme = 'light' | 'dark';

/** The localStorage key that remembers the choice. */
export const THEME_STORAGE_KEY = 'chamber-theme';

/** Turns a saved string into a valid choice. Anything unknown becomes "default". */
export function parseThemeChoice(value: string | null): ThemeChoice {
  return value === 'light' || value === 'dark' ? value : 'default';
}

/** Works out light or dark from the choice and whether the computer prefers dark. */
export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): ResolvedTheme {
  if (choice === 'default') return prefersDark ? 'dark' : 'light';
  return choice;
}

/** The key the old Settings page used. Read once so people keep their choice, then removed. */
export const LEGACY_THEME_STORAGE_KEY = 'theme';

/**
 * Picks the saved choice from the current key, or from the old Settings key
 * when the current one has nothing valid in it.
 */
export function pickSavedTheme(current: string | null, legacy: string | null): ThemeChoice {
  if (current === 'default' || current === 'light' || current === 'dark') return current;
  return parseThemeChoice(legacy);
}

/** True when the computer is set to dark mode. */
function systemPrefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Puts the dark or light look on the whole page by toggling the "dark" class on <html>. */
export function applyTheme(choice: ThemeChoice) {
  document.documentElement.classList.toggle('dark', resolveTheme(choice, systemPrefersDark()) === 'dark');
}

/**
 * Reads the saved choice in the browser. An old Settings value is moved to the
 * current key so both the Settings page and the Theme menu agree.
 */
export function readThemeChoice(): ThemeChoice {
  try {
    const current = window.localStorage.getItem(THEME_STORAGE_KEY);
    const legacy = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    const choice = pickSavedTheme(current, legacy);
    if (legacy !== null) {
      window.localStorage.setItem(THEME_STORAGE_KEY, choice);
      window.localStorage.removeItem(LEGACY_THEME_STORAGE_KEY);
    }
    return choice;
  } catch {
    // Storage can be blocked; fall back to following the computer.
    return 'default';
  }
}

/** Saves the choice and applies it right away. Not being able to save is fine. */
export function saveThemeChoice(choice: ThemeChoice) {
  applyTheme(choice);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // The choice still applies until the page is reloaded.
  }
}

/**
 * While the saved choice is "default", keeps the page in step when the
 * computer switches between light and dark. Returns a function that stops listening.
 */
export function followSystemTheme(): () => void {
  const query = window.matchMedia('(prefers-color-scheme: dark)');
  const onChange = () => {
    if (readThemeChoice() === 'default') applyTheme('default');
  };
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
