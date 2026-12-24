import { useEffect, useState } from "react";
import { content, type Lang } from "./content";

const KEY = "lang";

/**
 * Đoán người xem có ở Việt Nam không qua múi giờ của máy, không cần gọi dịch vụ định vị IP.
 * Windows gộp Hà Nội chung múi giờ với Bangkok, nên trường hợp đó xét thêm ngôn ngữ trình duyệt.
 */
function isInVietnam() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (zone === "Asia/Ho_Chi_Minh" || zone === "Asia/Saigon") return true;
  return zone === "Asia/Bangkok" && navigator.languages.some((l) => l.toLowerCase().startsWith("vi"));
}

function initialLanguage(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "vi" || saved === "en") return saved;
  } catch {
    // Trình duyệt chặn localStorage: cứ tự phát hiện
  }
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
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Không lưu được thì lần sau tự phát hiện lại
    }
  };

  return { t: content[lang], toggle };
}
