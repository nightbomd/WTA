const formatChartDate = (dateString) => {
  const [year, month, day] = String(dateString).split("-").map(Number);
  if (![year, month, day].every(Number.isFinite)) return dateString;

  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

const formatChartValue = (value) => {
  const number = Number(value);
  return Number.isInteger(number) ? String(number) : String(Number(number.toFixed(2)));
};

export default function ProgressChart({
  data = [],
  valueLabel = "",
  ariaLabel = "Progress chart",
  emptyMessage = "No data recorded yet.",
}) {
  const chartData = data.filter(
    (point) => point?.date && Number.isFinite(Number(point.value))
  );

  if (chartData.length === 0) {
    return (
      <div className="progress-chart progress-chart--empty" role="status">
        {emptyMessage}
      </div>
    );
  }

  const width = 640;
  const height = 230;
  const padding = { top: 18, right: 18, bottom: 42, left: 48 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const values = chartData.map((point) => Number(point.value));
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const range = maximum - minimum;
  const chartMinimum = Math.max(0, range === 0 ? minimum - 1 : minimum - range * 0.1);
  const chartMaximum = range === 0 ? maximum + 1 : maximum + range * 0.1;
  const chartRange = chartMaximum - chartMinimum;
  const getX = (index) => (
    chartData.length === 1
      ? padding.left + plotWidth / 2
      : padding.left + (index / (chartData.length - 1)) * plotWidth
  );
  const getY = (value) => (
    padding.top + ((chartMaximum - Number(value)) / chartRange) * plotHeight
  );
  const points = chartData.map((point, index) => ({
    ...point,
    x: getX(index),
    y: getY(point.value),
  }));
  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`)
    .join(" ");
  const tickCount = 4;
  const ticks = Array.from({ length: tickCount }, (_, index) => {
    const value = chartMaximum - (index / (tickCount - 1)) * chartRange;
    return { value, y: getY(value) };
  });
  const labelIndexes = [...new Set(
    chartData.length <= 4
      ? chartData.map((_, index) => index)
      : [0, Math.floor((chartData.length - 1) / 2), chartData.length - 1]
  )];

  return (
    <div className="progress-chart" role="img" aria-label={ariaLabel}>
      <svg viewBox={`0 0 ${width} ${height}`} className="progress-chart__svg">
        <title>{ariaLabel}</title>

        {ticks.map((tick) => (
          <g key={tick.y}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={tick.y}
              y2={tick.y}
              className="progress-chart__grid-line"
            />
            <text x={padding.left - 10} y={tick.y + 4} textAnchor="end" className="progress-chart__axis-label">
              {formatChartValue(tick.value)}
            </text>
          </g>
        ))}

        <path d={linePath} className="progress-chart__line" />

        {points.map((point) => (
          <circle key={`${point.date}-${point.x}`} cx={point.x} cy={point.y} r="4" className="progress-chart__point">
            <title>
              {formatChartDate(point.date)}: {formatChartValue(point.value)} {valueLabel}
              {point.detail ? ` (${point.detail})` : ""}
            </title>
          </circle>
        ))}

        {labelIndexes.map((index) => {
          const point = points[index];
          return (
            <text key={point.date} x={point.x} y={height - 12} textAnchor="middle" className="progress-chart__date-label">
              {formatChartDate(point.date)}
            </text>
          );
        })}
      </svg>
      <div className="progress-chart__summary">
        <span>{formatChartValue(chartData[0].value)} {valueLabel}</span>
        <span>{formatChartValue(chartData.at(-1).value)} {valueLabel}</span>
      </div>
    </div>
  );
}
