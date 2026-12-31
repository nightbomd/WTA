import { ALL_EXERCISES, isCardio, normalizeExerciseSearch } from "./exercises.js";

const activities = ALL_EXERCISES.filter(ex => ex.muscle === "Cardio");
const kmPerMile = 1.609344;

export function cardioHistory(workoutLog, normalizeDate) {
  const history = new Map();
  for (const workout of workoutLog) {
    const date = normalizeDate(workout?.date);
    if (!date) continue;
    for (const ex of workout.exercises || []) {
      if (!isCardio(ex) || !ex.name?.trim()) continue;
      const key = normalizeExerciseSearch(ex.name);
      if (!history.has(key)) history.set(key, { name: ex.name.trim(), days: new Map() });
      const { days } = history.get(key);
      const day = days.get(date) || { min: 0, km: 0 };
      const minutes = Number(ex.minutes);
      const distance = Number(ex.distance);
      if (Number.isFinite(minutes) && minutes > 0) day.min += minutes;
      if (Number.isFinite(distance) && distance > 0) {
        if (ex.unit === "mi") day.km += distance * kmPerMile;
        if (ex.unit === "km") day.km += distance;
      }
      days.set(date, day);
    }
  }
  // Keep logged activities first, including custom names.
  for (const { name } of activities) {
    const key = normalizeExerciseSearch(name);
    if (!history.has(key)) history.set(key, { name, days: new Map() });
    else history.get(key).name = name;
  }
  return history;
}

export function cardioSeries(days, unit) {
  let total = 0;
  const points = [];
  for (const [date, day] of [...days].sort(([a], [b]) => a.localeCompare(b))) {
    const amount = unit === "min" ? day.min : unit === "mi" ? day.km / kmPerMile : day.km;
    if (!amount) continue;
    total += amount;
    points.push({ date, value: +total.toFixed(2), daily: +amount.toFixed(2),
      detail: `${+amount.toFixed(2)} ${unit} that day` });
  }
  return points;
}
