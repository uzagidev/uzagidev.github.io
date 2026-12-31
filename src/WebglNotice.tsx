import type { Content } from "./content";

export type Trouble = "off" | "lost";

interface WebglNoticeProps {
  t: Content["webgl"];
  trouble: Trouble;
  onClose: () => void;
}

function browserScheme() {
  const agent = navigator.userAgent;
  if (/Android|Mobile|OPR\//.test(agent)) return null;
  if (agent.includes("Edg/")) return "edge";
  return agent.includes("Chrome/") ? "chrome" : null;
}

export default function WebglNotice({ t, trouble, onClose }: WebglNoticeProps) {
  const scheme = browserScheme();
  return (
    <aside className="webgl-notice" role="alert">
      <button type="button" className="webgl-close" onClick={onClose} aria-label={t.close}>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2 2l8 8M10 2l-8 8" />
        </svg>
      </button>
      <strong>{t[trouble]}</strong>
      {trouble === "lost" && <p>{t.lostHelp}</p>}
      {trouble === "off" && !scheme && <p>{t.manual}</p>}
      {trouble === "off" && scheme && (
        <ol>
          <li>
            {t.restart} <code>{scheme}://restart</code>
          </li>
          <li>
            {t.enable} <code>{scheme}://settings/system</code>
          </li>
        </ol>
      )}
      <button type="button" className="webgl-reload" onClick={() => location.reload()}>
        {t.reload}
      </button>
    </aside>
  );
}
