import { useEffect, useRef } from "react";
import type { Content } from "./content";

interface WebglDialogProps {
  t: Content["webgl"];
  onClose: () => void;
}

export default function WebglDialog({ t, onClose }: WebglDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className="webgl" aria-labelledby="webgl-title" onCancel={onClose}>
      <h2 id="webgl-title">{t.message}</h2>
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
