import { useEffect, useRef, useState } from "react";
import { finishIntro } from "./intro";
import { reportTravel } from "./travel";

// Tải song song với React thay vì đợi trang dựng xong
const engine = import("./scene/engine");

/** Khung cảnh 3D cố định phía sau nội dung. Không có WebGL thì trang vẫn đọc được bình thường. */
export default function Scene() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    engine
      .then(async ({ startScene }) => {
        if (cancelled || !ref.current) return;
        const dispose = await startScene(ref.current, {
          onReady: () => {
            setReady(true);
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
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return <canvas ref={ref} className={ready ? "scene is-ready" : "scene"} aria-hidden="true" />;
}
