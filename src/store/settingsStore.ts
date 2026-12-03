import { create } from "zustand";
import { messages, type Locale } from "@/i18n/messages";

export type Theme = "light" | "dark";

type SettingsState = {
  locale: Locale;
  sfx: boolean;
  theme: Theme;
  setLocale: (locale: Locale) => void;
  toggleSfx: () => void;
  toggleTheme: () => void;
};

const STORAGE_KEY = "tabletop-clubhouse";

function preferredTheme(): Theme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function")
    return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readSettings(): Pick<SettingsState, "locale" | "sfx" | "theme"> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        locale?: string;
        sfx?: boolean;
        theme?: string;
      };
      const locale = parsed.locale === "es" ? "es" : "en";
      const theme =
        parsed.theme === "dark" || parsed.theme === "light"
          ? parsed.theme
          : preferredTheme();
      return { locale, sfx: parsed.sfx === true, theme };
    }
  } catch {
    // Ignore unreadable settings and fall back to the browser language.
  }
  const language =
    typeof navigator === "undefined" ? "" : navigator.language.toLowerCase();
  return {
    locale: language.startsWith("es") ? "es" : "en",
    sfx: false,
    theme: preferredTheme(),
  };
}

function saveSettings(locale: Locale, sfx: boolean, theme: Theme) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ locale, sfx, theme }));
}

function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

export const useSettings = create<SettingsState>((set, get) => ({
  ...readSettings(),
  setLocale: (locale) => {
    set({ locale });
    const current = get();
    saveSettings(locale, current.sfx, current.theme);
  },
  toggleSfx: () => {
    const sfx = !get().sfx;
    set({ sfx });
    const current = get();
    saveSettings(current.locale, sfx, current.theme);
  },
  toggleTheme: () => {
    const theme = get().theme === "dark" ? "light" : "dark";
    set({ theme });
    const current = get();
    saveSettings(current.locale, current.sfx, theme);
  },
}));

applyTheme(useSettings.getState().theme);
useSettings.subscribe((state, previous) => {
  if (state.theme !== previous.theme) applyTheme(state.theme);
});

export function localeName(locale: Locale) {
  return locale === "es" ? "Español" : "English";
}

export const locales = Object.keys(messages) as Locale[];
