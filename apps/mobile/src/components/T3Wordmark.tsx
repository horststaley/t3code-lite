import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);

/** The fork's "v3" mark, as in apps/web/src/components/T3Wordmark.tsx. */
const PATHS = [
  "M26.75 46.5L44 82.5L61.25 46.5",
  "M73.75 49C77.5 42.5 87.5 40.75 93.5 45C100 49.75 98.75 60.75 87.5 63.25C100 64.5 102.25 76.25 96 81.5C89.5 87 77.75 86.25 73 79.25",
] as const;

export function T3Wordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const aspectRatio = 88 / 59;
  return (
    <Svg
      accessibilityLabel="V3"
      height={props.height}
      width={props.height * aspectRatio}
      viewBox="19 34 88 59"
    >
      {PATHS.map((d) => (
        <ThemedPath
          key={d}
          d={d}
          color={props.color}
          colorClassName={props.colorClassName}
          fill="none"
          stroke="currentColor"
          strokeWidth={11.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
