import type { Sample } from "./device";

// Position, not letter, is the stable convention across 8BitDo layouts.
// This drawing also functions as a live input tester.
export function Diagram({
  sample: { buttons: b, axes: a },
  letters,
  learning,
}: {
  sample: Sample;
  letters: string;
  learning?: number;
}) {
  const light = (i: number) => (learning === i ? "learn" : b[i] ? "on" : "");
  return (
    <svg className="pad-diagram" viewBox="0 -5 312 135" aria-hidden="true">
      {[4, 5].map((i, j) => (
        <g
          key={i}
          className={light(i)}
          transform={`translate(${j ? 224 : 33} -1)`}
        >
          <rect x="0" width="55" height="25" rx="9" />
          <text x="27" y="10">
            {j ? "R" : "L"}
          </text>
        </g>
      ))}
      <path
        className="chassis"
        d="M63 18H249A51 51 0 1 1 249 120Q233 120 216 110H96Q79 120 63 120A51 51 0 1 1 63 18Z"
      />
      <circle className="well" cx="64" cy="69" r="37" />
      <circle className="well" cx="248" cy="69" r="37" />
      <rect x="52" y="38" width="24" height="62" rx="5" />
      <rect x="33" y="57" width="62" height="24" rx="5" />
      {[0, 180, -90, 90].map((angle, i) => (
        <g
          key={i}
          className={light(12 + i)}
          transform={`rotate(${angle} 64 69)`}
        >
          <path className="arrow" d="M64 42L70 50H58Z" />
        </g>
      ))}
      <circle className="well" cx="64" cy="69" r="6" />
      {[
        [0, 21],
        [21, 0],
        [-21, 0],
        [0, -21],
      ].map(([x, y], i) => (
        <g key={i} className={light(i)}>
          <circle cx={248 + x} cy={69 + y} r="13" />
          <text x={248 + x} y={70 + y}>
            {letters[i]}
          </text>
        </g>
      ))}
      {[8, 9].map((i, j) => (
        <g
          key={i}
          className={light(i)}
          transform={`translate(${j ? 175 : 137} 51)`}
        >
          <rect x="-11" y="-4" width="22" height="8" rx="4" />
          <text y="-13" className="mini">
            {j ? "START" : "SELECT"}
          </text>
        </g>
      ))}
      {[0, 1].map((i) => (
        <g
          key={i}
          className={
            learning === 16 + i * 2 || learning === 17 + i * 2
              ? "learn"
              : light(10 + i)
          }
        >
          <circle className="well" cx={i ? 185 : 127} cy="91" r="21" />
          <circle
            className={
              Math.abs(a[i * 2]) + Math.abs(a[i * 2 + 1]) > 0.1 ? "stick" : ""
            }
            cx={(i ? 185 : 127) + 8 * a[i * 2]}
            cy={91 + 8 * a[i * 2 + 1]}
            r="13"
          />
        </g>
      ))}
      {[6, 7].map((i, j) => (
        <g key={i} className={light(i)}>
          <text className="mini" x={j ? 190 : 122} y="11">
            {j ? "RT" : "LT"}
          </text>
        </g>
      ))}
    </svg>
  );
}
