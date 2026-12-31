import { useEffect, useRef, useState } from "react";
import type { Content } from "./content";
import { finishIntro } from "./intro";
import { reportTravel } from "./travel";
import WebglNotice, { type Trouble } from "./WebglNotice";

const engine = import("./scene/engine");

const canDraw = () => {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
};

export default function Scene({ t }: { t: Content["webgl"] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [trouble, setTrouble] = useState<Trouble | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    const canvas = ref.current;
    let lost = false;
    const onLost = () => {
      lost = true;
      setReady(false);
      setTrouble("lost");
    };
    canvas?.addEventListener("webglcontextlost", onLost);
    engine
      .then(async ({ startScene }) => {
        if (cancelled || !ref.current) return;
        const dispose = await startScene(ref.current, {
          onReady: () => {
            setReady(!lost);
            finishIntro();
          },
          onTravel: reportTravel,
        });
        if (cancelled) dispose();
        else stop = dispose;
      })
      .catch((error) => {
        console.warn("Không dựng được cảnh 3D:", error);
        finishIntro();
        if (!cancelled && !canDraw()) setTrouble("off");
      });
    return () => {
      cancelled = true;
      canvas?.removeEventListener("webglcontextlost", onLost);
      stop?.();
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className={ready ? "scene is-ready" : "scene"} aria-hidden="true" />
      {trouble && <WebglNotice t={t} trouble={trouble} onClose={() => setTrouble(null)} />}
    </>
  );
}
