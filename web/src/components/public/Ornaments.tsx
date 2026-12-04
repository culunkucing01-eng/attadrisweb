import { useId } from "react";

export function IslamicPatternBg({
  className = "",
  opacity = 0.05,
}: {
  className?: string;
  opacity?: number;
}) {
  const patternId = `attadris-pattern-${useId().replace(/:/g, "")}`;

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          height="40"
          id={patternId}
          patternUnits="userSpaceOnUse"
          width="40"
        >
          <path
            d="M20 1 39 20 20 39 1 20 20 1Zm0 8 11 11-11 11L9 20 20 9Zm0-8v8m0 22v8M1 20h8m22 0h8M6.5 6.5l5.7 5.7m15.6 15.6 5.7 5.7m0-27-5.7 5.7m-15.6 15.6-5.7 5.7"
            fill="none"
            stroke="#065F46"
            strokeWidth="0.75"
          />
        </pattern>
      </defs>
      <rect fill={`url(#${patternId})`} height="100%" opacity={opacity} width="100%" />
    </svg>
  );
}

export function SectionDivider({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative mx-auto h-5 max-w-7xl ${className}`}
    >
      <span className="absolute inset-x-0 top-1/2 border-t border-emerald-900/15" />
      <span className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-emerald-900/30 bg-white" />
    </div>
  );
}

export function CornerAccent() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      <span className="absolute left-3 top-3 h-12 w-12 border-l border-t border-emerald-700/25" />
      <span className="absolute bottom-3 right-3 h-12 w-12 border-b border-r border-emerald-700/25" />
    </span>
  );
}
