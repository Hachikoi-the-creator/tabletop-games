import { useSettings } from "@/store/settingsStore";
import { messages, type Locale, type Messages } from "./messages";

export type { Locale, Messages };

export function fill(
  template: string,
  values: Record<string, string | number>,
) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}

export function useMessages(): Messages {
  const locale = useSettings((state) => state.locale);
  return messages[locale];
}
