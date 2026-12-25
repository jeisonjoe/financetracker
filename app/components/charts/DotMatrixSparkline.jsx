"use client";

/**
 * Minimal dot-matrix sparkline SVG for KPI cards.
 * Renders a 10-column x 6-row grid of dots scaled to the input values.
 */
export default function DotMatrixSparkline({
  values = [],
  tone = "neutral",
}) {
  const cols = 10;
  const rows = 6;
  const slice = values.slice(-cols);
  const padded =
    slice.length < cols
      ? [...Array(cols - slice.length).fill(0), ...slice]
      : slice;
  const max = Math.max(1, ...padded);

  const activeColor =
    tone === "green"
      ? "var(--theme-green)"
      : tone === "red"
      ? "var(--theme-red)"
      : "var(--theme-ink-secondary)";

  const dots = [];
  for (let c = 0; c < cols; c++) {
    const filledRows = Math.round((padded[c] / max) * rows);
    for (let r = 0; r < rows; r++) {
      const rowFromBottom = rows - 1 - r;
      const isFilled = rowFromBottom < filledRows;
      dots.push(
        <circle
          key={`${c}-${r}`}
          cx={c * 6 + 3}
          cy={r * 5 + 3}
          r={1.6}
          fill={isFilled ? activeColor : "var(--theme-border-default)"}
          fillOpacity={isFilled ? (rowFromBottom === filledRows - 1 ? 0.95 : 0.45) : 0.65}
        />
      );
    }
  }

  return (
    <svg
      width={cols * 6}
      height={rows * 5}
      viewBox={`0 0 ${cols * 6} ${rows * 5}`}
      className="shrink-0"
      aria-hidden="true"
    >
      {dots}
    </svg>
  );
}
