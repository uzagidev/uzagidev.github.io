import type { ReactNode } from "react";

interface PanelProps {
  children: ReactNode;
  status?: string;
  lamps: number;
  lit?: number;
}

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
