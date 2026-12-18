export type AppLanguage = "ja" | "en" | "zh";

export const DEFAULT_APP_LANGUAGE: AppLanguage = "ja";

export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === "ja" || value === "en" || value === "zh";
}
