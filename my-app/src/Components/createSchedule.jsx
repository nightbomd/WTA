import Button from "./btn";
import { useAppContext } from "../context/AppContext";

const splitNames = {
    push: "Push (Chest, Shoulders, Triceps)",
    pull: "Pull (Back, Biceps)",
    legs: "Legs/Lower (Quads, Hamstrings, Glutes, Calves)",
    fullBody: "Full Body",
};

export function ScheduleCard() {
    const { schedule = [], setShowMakeSchedule } = useAppContext();
    const today = new Date()
        .toLocaleDateString("en-US", { weekday: "long" })
        .toLowerCase();

    const todaysWorkout = schedule.find(day => day.id === today);

    return (
        <section className="schedule-card dashboard-card rounded-5 p-4">
            <h2 className="text-light section-heading">Today&apos;s Training Focus</h2>

            {schedule.length === 0 ? (
                <div className="schedule-empty-state dashboard-empty-state">
                    <p className="text-secondary mb-3">
                        No schedule created yet. Build one to organize your workout week.
                    </p>
                </div>
            ) : !todaysWorkout ? (
                <div className="schedule-list__item">
                    <span className="schedule-today-label">Rest day</span>
                    <p className="schedule-today-description mb-0">
                        No workout is scheduled for today.
                    </p>
                </div>
            ) : (
                <ul className="schedule-list">
                    <li className="schedule-list__item">
                        <span className="schedule-today-label">{todaysWorkout.name}</span>
                        <strong className="schedule-today-focus">
                            {splitNames[todaysWorkout.splitId] ?? "Focus not selected"}
                        </strong>
                    </li>
                </ul>
            )}

            <Button
                text={schedule.length === 0 ? "Make Schedule" : "Edit Schedule"}
                className="schedule-card-action mt-3"
                onClick={() => setShowMakeSchedule(true)}
            />
        </section>
    )
}
