import type { ReactNode } from "react";

interface PanelProps {
  children: ReactNode;
  /** Trạng thái đổi màu đèn (form liên hệ). */
  status?: string;
  /** Số đèn và đèn đang sáng; bỏ lit thì mọi đèn theo trạng thái. */
  lamps: number;
  lit?: number;
}

/** Khung bảng điều khiển: góc vát, viền neon, dãy đèn tín hiệu ở góc phải. */
export default function Panel({ children, status = "idle", lamps, lit = 0 }: PanelProps) {
  return (
    <div className="console" data-status={status}>
      <div className="panel">
        <div className="screen">
          <span className="signal" aria-hidden="true">
            {Array.from({ length: lamps }, (_, i) => (
              <i key={i} className={i === lit ? "is-lit" : undefined} />
            ))}
          </span>
          {children}
        </div>
      </div>
    </div>
  );
}
