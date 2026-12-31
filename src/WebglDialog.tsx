import { useEffect, useRef } from "react";
import type { Content } from "./content";
import Phrases from "./Phrases";

export default function WebglDialog({ t }: { t: Content["webgl"] }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className="webgl" aria-labelledby="webgl-title" onClose={(event) => event.currentTarget.showModal()}>
      <h2 id="webgl-title">
        <Phrases>{t.message}</Phrases>
      </h2>
      <button type="button" onClick={() => location.reload()}>
        {t.reload}
      </button>
    </dialog>
  );
}
