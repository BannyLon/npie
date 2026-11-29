import type { ColorValue } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);
const ThemedCircle = withUniwind(Circle);

// Same Nπ mark the web build renders; the viewBox matches the vector bounds of the artwork.
const VIEW_BOX = { x: 212.93, y: 211.97, width: 627.93, height: 443.03 } as const;
const MARK_PATH =
  "M 251.55 645.29 C 259.12 640.67 263.30 632.98 263.31 623.64 C 263.31 615.41 261.67 610.92 256.59 605.33 C 253.61 602.06 253.53 596.59 253.95 428.70 L 254.37 255.45 L 258.27 251.30 C 260.41 249.02 264.56 246.37 267.48 245.40 C 277.10 242.23 282.48 246.09 298.40 267.65 C 306.21 278.23 316.38 292.00 321.00 298.26 C 325.63 304.52 336.74 319.51 345.70 331.58 C 389.57 390.67 450.95 473.65 478.68 511.37 L 509.56 553.38 L 510.37 596.22 L 511.19 639.05 L 516.50 643.79 C 519.41 646.40 523.29 648.53 525.11 648.53 C 530.48 648.53 538.03 643.81 539.70 639.41 C 540.66 636.89 541.27 563.31 541.28 448.10 C 541.30 302.74 541.75 260.00 543.31 256.97 C 544.42 254.82 547.15 251.76 549.38 250.17 C 553.11 247.51 559.48 247.23 625.23 246.76 L 697.01 246.25 L 701.21 250.19 L 705.42 254.13 L 705.42 428.58 C 705.42 524.52 705.70 603.02 706.04 603.02 C 706.37 603.02 709.34 601.90 712.62 600.53 C 718.77 597.96 728.59 598.59 732.65 601.81 C 733.77 602.69 734.69 602.78 734.69 602.00 C 734.70 601.22 734.70 524.32 734.68 431.12 C 734.65 248.98 734.46 253.15 742.78 248.70 C 745.03 247.50 761.55 246.48 788.69 245.87 C 826.72 245.02 831.40 244.61 834.05 241.97 C 840.86 235.15 838.98 222.96 830.43 218.54 C 823.96 215.19 559.54 214.99 546.70 218.32 C 534.31 221.54 523.28 230.45 516.72 242.54 L 511.19 252.75 L 510.37 375.33 C 509.78 465.45 509.07 498.08 507.70 498.54 C 506.67 498.88 504.14 496.74 502.07 493.79 C 497.82 487.73 442.78 413.35 400.08 355.96 C 384.45 334.95 366.79 311.18 360.84 303.14 C 297.86 218.02 298.53 218.73 278.42 215.42 C 257.48 211.97 231.34 228.58 225.90 248.81 C 224.71 253.23 224.15 310.09 224.14 428.19 L 224.13 601.09 L 220.04 605.71 C 214.65 611.80 212.93 616.40 212.93 624.69 C 212.93 642.89 235.63 655.00 251.55 645.29 Z";

export function T3Wordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  return (
    <Svg
      accessibilityLabel="Npie"
      height={props.height}
      width={props.height * (VIEW_BOX.width / VIEW_BOX.height)}
      viewBox={`${VIEW_BOX.x} ${VIEW_BOX.y} ${VIEW_BOX.width} ${VIEW_BOX.height}`}
    >
      <ThemedPath
        d={MARK_PATH}
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
        fillRule="evenodd"
      />
      <ThemedCircle
        cx={706.4}
        cy={610.3}
        r={27.6}
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
        opacity={0.55}
      />
    </Svg>
  );
}
