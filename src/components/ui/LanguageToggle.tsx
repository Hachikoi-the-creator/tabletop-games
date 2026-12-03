import { useMessages } from "@/i18n";
import { localeName, locales, useSettings } from "@/store/settingsStore";

export function LanguageToggle() {
  const t = useMessages();
  const locale = useSettings((state) => state.locale);
  const setLocale = useSettings((state) => state.setLocale);

  return (
    <div
      className="bg-card flex rounded-full p-1 shadow-sm"
      role="group"
      aria-label={t.language}
    >
      {locales.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={locale === option}
          onClick={() => setLocale(option)}
          className={`font-display focus-visible:ring-accent rounded-full px-3 py-1 text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none ${locale === option ? "bg-primary text-primary-foreground" : "text-foreground"}`}
        >
          {localeName(option)}
        </button>
      ))}
    </div>
  );
}
