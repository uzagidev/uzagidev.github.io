import { LOGO_HEAD, LOGO_VISOR } from "./logoPaths";

export default function Logo() {
  return (
    <svg
      className="mark"
      viewBox="0 0 64 64"
      width="52"
      height="52"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g className="tube violet">
        <path d={LOGO_HEAD} />
        <path d={LOGO_HEAD} />
      </g>
      <g className="tube gold">
        <path d={LOGO_VISOR} />
        <path d={LOGO_VISOR} />
      </g>
    </svg>
  );
}
