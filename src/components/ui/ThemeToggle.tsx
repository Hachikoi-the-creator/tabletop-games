import { useMessages } from "@/i18n";
import { useSettings } from "@/store/settingsStore";
import { Button } from "@/components/ui/Button";

export function ThemeToggle() {
  const t = useMessages();
  const theme = useSettings((state) => state.theme);
  const toggleTheme = useSettings((state) => state.toggleTheme);
  const dark = theme === "dark";

  return (
    <Button
      variant={dark ? "secondary" : "ghost"}
      aria-pressed={dark}
      onClick={toggleTheme}
    >
      {t.theme}
    </Button>
  );
}
