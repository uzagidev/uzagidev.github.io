import { useEffect, useRef } from "react";
import type { Content } from "./content";

export type Trouble = "off" | "lost";

interface WebglDialogProps {
  t: Content["webgl"];
  trouble: Trouble;
  onClose: () => void;
}

function browserPages(): { restart?: string; settings?: string } {
  const agent = navigator.userAgent;
  if (/Android|Mobile/.test(agent)) return {};
  if (agent.includes("Firefox/")) return { settings: "about:preferences#general" };
  if (!agent.includes("Chrome/")) return {};
  const scheme = agent.includes("Edg/") ? "edge" : agent.includes("OPR/") ? "opera" : "chrome";
  return { restart: `${scheme}://restart`, settings: `${scheme}://settings/system` };
}

export default function WebglDialog({ t, trouble, onClose }: WebglDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { restart, settings } = browserPages();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className="webgl" aria-labelledby="webgl-title" onCancel={onClose}>
      <h2 id="webgl-title">{t[trouble]}</h2>
      {trouble === "lost" ? (
        <p>{t.lostHelp}</p>
      ) : (
        <ol>
          <li>
            {restart ? t.restart : t.reopen} {restart && <code>{restart}</code>}
          </li>
          <li>
            {settings ? t.enable : t.another} {settings && <code>{settings}</code>}
          </li>
        </ol>
      )}
      <div className="webgl-actions">
        <button type="button" className="webgl-reload" onClick={() => location.reload()}>
          {t.reload}
        </button>
        <button type="button" onClick={onClose}>
          {t.skip}
        </button>
      </div>
    </dialog>
  );
}
