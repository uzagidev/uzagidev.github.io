import { useEffect, useRef, useState } from "react";

/** Khung cảnh 3D cố định phía sau nội dung. Không có WebGL thì trang vẫn đọc được bình thường. */
export default function Scene() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    import("./scene/engine")
      .then(({ startScene }) => {
        if (cancelled || !ref.current) return;
        stop = startScene(ref.current);
        setReady(true);
      })
      .catch((error) => console.warn("Không dựng được cảnh 3D:", error));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return <canvas ref={ref} className={ready ? "scene is-ready" : "scene"} aria-hidden="true" />;
}
