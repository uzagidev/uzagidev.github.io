export interface Quality {
  /** Tên card đồ hoạ do trình duyệt báo. */
  gpu: string;
  /** Số điểm ảnh tối đa mỗi khung hình. */
  pixels: number;
  shadow: number;
  stars: number;
  antialias: boolean;
}

/** Chọn mức chi tiết ban đầu theo card đồ hoạ, để máy yếu không phải giật rồi mới giảm. */
export function pickQuality(small: boolean): Quality {
  const gl = document.createElement("canvas").getContext("webgl2");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  const gpu = String((gl && gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) ?? "");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  // Trình duyệt tắt tăng tốc phần cứng: CPU phải vẽ thay card đồ hoạ
  if (/swiftshader|llvmpipe|basic render|software/i.test(gpu))
    return { gpu, pixels: 350_000, shadow: 512, stars: 2500, antialias: false };
  const integrated =
    /intel|radeon\(tm\) graphics|radeon graphics|vega \d+ |mali|adreno|powervr/i.test(gpu) && !/\barc\b/i.test(gpu);
  if (small || integrated) return { gpu, pixels: 1_300_000, shadow: 1024, stars: 6000, antialias: true };
  return { gpu, pixels: 2_800_000, shadow: 2048, stars: 11000, antialias: true };
}
