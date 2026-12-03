import { create } from "zustand";
import { messages, type Locale } from "@/i18n/messages";

type SettingsState = {
  locale: Locale;
  sfx: boolean;
  setLocale: (locale: Locale) => void;
  toggleSfx: () => void;
};

const STORAGE_KEY = "tabletop-clubhouse";

function readSettings(): Pick<SettingsState, "locale" | "sfx"> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { locale?: string; sfx?: boolean };
      const locale = parsed.locale === "es" ? "es" : "en";
      return { locale, sfx: parsed.sfx === true };
    }
  } catch {
    // Ignore unreadable settings and fall back to the browser language.
  }
  const language =
    typeof navigator === "undefined" ? "" : navigator.language.toLowerCase();
  return { locale: language.startsWith("es") ? "es" : "en", sfx: false };
}

function saveSettings(locale: Locale, sfx: boolean) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ locale, sfx }));
}

export const useSettings = create<SettingsState>((set, get) => ({
  ...readSettings(),
  setLocale: (locale) => {
    set({ locale });
    saveSettings(locale, get().sfx);
  },
  toggleSfx: () => {
    const sfx = !get().sfx;
    set({ sfx });
    saveSettings(get().locale, sfx);
  },
}));

export function localeName(locale: Locale) {
  return locale === "es" ? "Español" : "English";
}

export const locales = Object.keys(messages) as Locale[];
