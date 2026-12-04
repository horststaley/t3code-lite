import type { SVGProps } from "react";

/** The fork's "v3" mark, drawn as two round strokes (assets/prod/logo.svg without its tile). */
const BRAND_MARK_VIEW_BOX = "19 34 88 59";
const BRAND_MARK_PATHS = [
  "M26.75 46.5L44 82.5L61.25 46.5",
  "M73.75 49C77.5 42.5 87.5 40.75 93.5 45C100 49.75 98.75 60.75 87.5 63.25C100 64.5 102.25 76.25 96 81.5C89.5 87 77.75 86.25 73 79.25",
] as const;

export function T3Wordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox={BRAND_MARK_VIEW_BOX} xmlns="http://www.w3.org/2000/svg">
      {BRAND_MARK_PATHS.map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={11.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
