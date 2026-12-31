import { useMemo, useState } from "react";
import { cardioHistory, cardioSeries } from "../cardioHistory";
import ProgressChart from "./progressChart";

export default function CardioProgress({ workoutLog, normalizeDate }) {
  const history = useMemo(() => cardioHistory(workoutLog, normalizeDate), [workoutLog, normalizeDate]);
  const [activity, setActivity] = useState("");
  const [unit, setUnit] = useState("min");
  const selected = history.has(activity) ? activity : history.keys().next().value;
  const { name, days } = history.get(selected);
  const points = cardioSeries(days, unit);
  const metric = unit === "min" ? "time" : "distance";

  return (
    <section className="sets-progress-chart" aria-label="Cardio progress">
      <h3 className="metric-heading mb-1">Cardio by activity</h3>
      <p className="text-secondary mb-2 sets-progress-chart__description">
        Cumulative {metric} over time. Each point marks a day with logged {metric}.
      </p>
      <div className="d-flex gap-2 mb-2 flex-wrap">
        <select className="form-select sets-muscle-select" style={{ flex: "2 1 10rem" }}
          aria-label="Cardio activity" value={selected} onChange={e => setActivity(e.target.value)}>
          {[...history].map(([key, item]) => <option key={key} value={key}>{item.name}</option>)}
        </select>
        <select className="form-select sets-muscle-select" style={{ flex: "1 1 8rem" }}
          aria-label="Cardio measurement" value={unit} onChange={e => setUnit(e.target.value)}>
          <option value="min">Minutes</option>
          <option value="mi">Miles</option>
          <option value="km">Kilometers</option>
        </select>
      </div>
      <ProgressChart data={points} valueLabel={unit} ariaLabel={`${name} cumulative ${metric} in ${unit}`}
        emptyMessage={`No ${metric} logged for ${name} yet.`} />
      {points.length > 0 && (
        <details className="mt-2 text-light small">
          <summary>{name} · {points.at(-1).value} {unit} total · Daily breakdown</summary>
          <table className="table table-dark table-borderless mt-2 mb-0">
            <thead><tr><th>Date</th><th>Daily ({unit})</th><th>Total ({unit})</th></tr></thead>
            <tbody>
              {[...points].reverse().map(p => (
                <tr key={p.date}><td>{p.date}</td><td>{p.daily}</td><td>{p.value}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}
