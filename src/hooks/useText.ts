import { useCallback } from "react";
import { useLanguage } from "@/context/LanguageContext";

/** Inline bilingual text: `t("Save", "සුරකින්න")`. */
export function useText() {
  const { isSinhala } = useLanguage();
  return useCallback((en: string, si: string) => (isSinhala ? si : en), [isSinhala]);
}
