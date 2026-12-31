import { useEffect, useRef, useState } from "react";
import type { Content } from "./content";
import { finishIntro } from "./intro";
import { reportTravel } from "./travel";
import WebglDialog from "./WebglDialog";

const engine = import("./scene/engine");

const canDraw = () => {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
};

export default function Scene({ t }: { t: Content["webgl"] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    const canvas = ref.current;
    let lost = false;
    const onLost = () => {
      lost = true;
      setReady(false);
      setBlocked(true);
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
        if (!cancelled && !canDraw()) setBlocked(true);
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
      {blocked && <WebglDialog t={t} onClose={() => setBlocked(false)} />}
    </>
  );
}
