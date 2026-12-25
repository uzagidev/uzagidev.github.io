import { useEffect, useState } from "react";
import { content, type Lang } from "./content";
import { readSetting, saveSetting } from "./safeStorage";

const KEY = "lang";

function isInVietnam() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (zone === "Asia/Ho_Chi_Minh" || zone === "Asia/Saigon") return true;
  return zone === "Asia/Bangkok" && navigator.languages.some((l) => l.toLowerCase().startsWith("vi"));
}

function initialLanguage(): Lang {
  const saved = readSetting(KEY);
  if (saved === "vi" || saved === "en") return saved;
  return isInVietnam() ? "vi" : "en";
}

export function useLanguage() {
  const [lang, setLang] = useState<Lang>(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.querySelector('meta[name="description"]')?.setAttribute("content", content[lang].description);
  }, [lang]);

  const toggle = () => {
    const next = lang === "vi" ? "en" : "vi";
    setLang(next);
    saveSetting(KEY, next);
  };

  return { t: content[lang], toggle };
}
