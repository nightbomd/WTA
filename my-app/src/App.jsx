import CardioProgress from "./Components/CardioProgress";
import { exerciseMuscle, isCardio, exerciseSummary } from "./exercises";
import { useState, useEffect, useRef } from 'react'
import './App.css'
import Button from "./Components/btn"
import CreateWorkout from './Components/createWorkout'
import Inquiry from './Components/inquiry'
import SignUp from "./Components/signUp"
import Icon from "./Components/icon"
import MobileNavbar from "./Components/mobileNavbar"
import DataStats from "./Components/dataStats"
import Settings from "./Components/settings";
import ProgressChart from "./Components/progressChart";
import ErrorBoundary from "./Components/ErrorBoundary";
import { AppProvider } from "./context/AppContext";
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { auth, db } from "./firebase.js";
import { deleteField, doc, getDoc, setDoc } from "firebase/firestore";
import { ScheduleCard } from './Components/createSchedule.jsx'  
import { MakeNewSchedule } from './Components/makeNewSchedule.jsx'
import {
  disableNotifications,
  requestNotificationPermission,
  scheduleWorkoutReminders,
  testNotification
} from "./notifications"

// --- Helpers ---
// Returns YYYY-MM-DD in LOCAL time (not UTC)
const toLocalDateStr = (date) => {
  const d = new Date(date);

  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// Keep dates stored by the app in YYYY-MM-DD format. This also handles older
// records that may contain an ISO timestamp or a Firestore Timestamp.
const normalizeDateString = (value) => {
  if (!value) return null;

  if (typeof value === "string") {
    const dateOnly = value.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    if (dateOnly) return dateOnly;
  }

  const date = typeof value?.toDate === "function" ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime()) ? null : toLocalDateStr(date);
};

const getWorkoutSetCount = (workout) => (
  Array.isArray(workout?.exercises)
    ? workout.exercises.reduce((total, exercise) => {
      const sets = Number(exercise?.sets);
      return total + (Number.isFinite(sets) && sets > 0 ? sets : 0);
    }, 0)
    : 0
);

const getDailyWorkoutStats = (workoutLog = []) => workoutLog.reduce((totals, workout) => {
  const date = normalizeDateString(workout?.date);
  if (!date) return totals;

  const current = totals[date] || { workouts: 0, sets: 0 };
  totals[date] = {
    workouts: current.workouts + 1,
    sets: current.sets + getWorkoutSetCount(workout),
  };
  return totals;
}, {});
// formats the date
const formatDisplayDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long', month: 'short', day: 'numeric'
  });
};

const getWeightHistoryData = (history = []) => {
  const entriesByDate = history.reduce((entries, entry) => {
    const value = Number(entry?.weight);
    if (!entry?.date || !Number.isFinite(value) || value <= 0) return entries;

    // If a user logs their weight more than once on a day, keep the latest
    // saved value for that date instead of drawing duplicate points.
    entries[entry.date] = { date: entry.date, value };
    return entries;
  }, {});

  return Object.values(entriesByDate).sort((a, b) => a.date.localeCompare(b.date));
};

const MUSCLE_OPTIONS = [
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Quads",
  "Hamstrings",
  "Glutes",
  "Core",
  "Calves",
];

const INQUIRY_OPTION_LABELS = {
  "18-24": "18–24",
  "25-34": "25–34",
  "35-44": "35–44",
  "45-54": "45–54",
  "55+": "55+",
  "lose-fat": "Lose Fat",
  "build-muscle": "Build Muscle",
  "gain-strength": "Gain Strength",
  "improve-endurance": "Improve Endurance",
  "general-health": "General Health",
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  gym: "Commercial Gym",
  home: "Home Gym",
  both: "Gym + Home",
  outdoors: "Outdoors",
  barbell: "Barbell",
  dumbbells: "Dumbbells",
  machines: "Machines",
  cable: "Cable Machine",
  pullup: "Pull-up Bar",
  bands: "Resistance Bands",
  kettlebell: "Kettlebells",
  bodyweight: "Bodyweight",
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  arms: "Arms",
  legs: "Legs",
  core: "Core",
};

const PRIORITY_TO_CHART_MUSCLE = {
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  arms: "Biceps",
  legs: "Quads",
  core: "Core",
};

const formatInquiryValue = (value, fallback = "Not set") => {
  const values = Array.isArray(value) ? value : [value];
  const labels = values
    .filter((item) => item !== undefined && item !== null && String(item).trim())
    .map((item) => {
      const rawValue = String(item).trim();
      return INQUIRY_OPTION_LABELS[rawValue]
        || rawValue.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
    });

  return labels.length ? labels.join(", ") : fallback;
};

const getPreferredChartMuscle = (priorityMuscles = []) => {
  const priorities = Array.isArray(priorityMuscles) ? priorityMuscles : [priorityMuscles];

  return priorities
    .map((muscle) => PRIORITY_TO_CHART_MUSCLE[String(muscle).toLowerCase()])
    .find((muscle) => MUSCLE_OPTIONS.includes(muscle)) || null;
};

const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];
// uniqeu colors for the type of workout that was chosen 
const TYPE_COLORS = {
  Push: { bg: 'var(--span-red)', color: 'var(--color-red)' },
  Pull: { bg: 'rgba(59,130,246,.15)', color: 'var(--color-blue)' },
  Legs: { bg: 'rgba(168,85,247,.15)', color: '#a855f7' },
  Upper: { bg: 'rgba(234,179,8,.15)', color: 'var(--color-yellow)' },
  Lower: { bg: 'rgba(34,197,94,.15)', color: 'var(--color-green)' },
  'Full Body': { bg: 'rgba(249,115,22,.15)', color: '#f97316' },
  Cardio: { bg: 'rgba(236,72,153,.15)', color: '#ec4899' },
  Custom: { bg: 'rgba(148,163,184,.15)', color: '#94a3b8' },
};

const calculateStreak = (workoutLog = [], schedule = []) => {
  // A Set contains each date with at least one workout. Duplicate workouts on
  // the same date still count as one streak day.
  const completedDates = new Set(
    workoutLog
      .map((workout) => normalizeDateString(workout?.date))
      .filter(Boolean)
  );

  // Rest days from a saved schedule do not break a streak. Without a schedule,
  // every calendar day is considered an expected workout day.
  const validWeekdayIds = new Set([
    'monday', 'tuesday', 'wednesday', 'thursday',
    'friday', 'saturday', 'sunday'
  ]);
  const scheduledDayIds = new Set(
    schedule
      .map((day) => String(day?.id || '').toLowerCase())
      .filter((dayId) => validWeekdayIds.has(dayId))
  );
  const hasSchedule = scheduledDayIds.size > 0;
  const isScheduledWorkoutDay = (date) => {
    if (!hasSchedule) return true;

    const weekdayId = date
      .toLocaleDateString('en-US', { weekday: 'long' })
      .toLowerCase();

    return scheduledDayIds.has(weekdayId);
  };

  // Today is still in progress. If it has no workout yet, begin with the
  // previous date instead of letting an old upload become the streak anchor.
  // This is the important guard against a workout from four days ago adding
  // three artificial days to the streak.
  const currentDate = new Date();
  if (!completedDates.has(toLocalDateStr(currentDate))) {
    currentDate.setDate(currentDate.getDate() - 1);
  }

  // Count only actual completed dates. A date gap stops the streak; elapsed
  // calendar days are never converted into extra streak points.
  let streak = 0;

  while (true) {
    if (!isScheduledWorkoutDay(currentDate)) {
      currentDate.setDate(currentDate.getDate() - 1);
      continue;
    }

    if (!completedDates.has(toLocalDateStr(currentDate))) {
      break;
    }

    streak += 1;
    currentDate.setDate(currentDate.getDate() - 1);
  }

  // Return the final number of consecutive completed workout days.
  return streak;
};

function Streak({ workoutLog = [], schedule = [] }) {
  const streak = calculateStreak(workoutLog, schedule);

  return (
    <div
      className={`streak-container ${streak > 0 ? 'is-active' : ''}`}
      aria-label={`Current workout streak: ${streak} ${streak === 1 ? 'day' : 'days'}`}
    >
      <span className="streak-icon" aria-hidden="true">
        <Icon name="flame" size={19} />
      </span>
      <span className="streak-copy">
        <span className="streak-label">Current streak</span>
        <strong className="streak-value">
          {streak}
          <span className="streak-unit"> {streak === 1 ? 'day' : 'days'}</span>
        </strong>
      </span>
    </div>
  );
}

function WorkoutContributionCalendar({ workoutLog = [] }) {
  const dailyStats = getDailyWorkoutStats(workoutLog);
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const refresh = () => setToday(new Date());
    const timer = setTimeout(refresh, Math.max(0, midnight - Date.now()));
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [today]);
  const todayString = toLocalDateStr(today);
  const year = today.getFullYear();
  const calendarStart = new Date(year, 0, 1);
  calendarStart.setDate(calendarStart.getDate() - calendarStart.getDay());

  const calendarEnd = new Date(year, 11, 31);
  calendarEnd.setDate(calendarEnd.getDate() + (6 - calendarEnd.getDay()));

  const weeks = [];
  const cursor = new Date(calendarStart);

  while (cursor <= calendarEnd) {
    const week = [];

    for (let day = 0; day < 7; day += 1) {
      week.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }

    weeks.push(week);
  }

  return (
    <section className="dashboard-history contribution-calendar-section px-4 pb-4">
      <div className="dashboard-card contribution-calendar-card rounded-5 p-4">
        <div className="contribution-calendar__header">
          <div>
            <h2 className="text-light section-heading mb-1">Workout consistency</h2>
            <p className="text-secondary contribution-calendar__description mb-0">
              Each square represents one day in {year}. Blue squares mark workouts.
            </p>
          </div>
          <div className="contribution-calendar__legend" aria-label="Workout volume legend">
            <span>Less</span>
            <span className="contribution-calendar__legend-square" aria-hidden="true" />
            <span className="contribution-calendar__legend-square is-workout" aria-hidden="true" />
            <span className="contribution-calendar__legend-square is-high-volume" aria-hidden="true" />
            <span>20+ sets</span>
          </div>
        </div>

        <div className="contribution-calendar__scroll">
          <div className="contribution-calendar__layout">
            <div className="contribution-calendar__weekday-labels" aria-hidden="true">
              {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((label, index) => (
                <span key={`${label}-${index}`}>{label}</span>
              ))}
            </div>

            <div className="contribution-calendar__chart">
              <div className="contribution-calendar__months" aria-hidden="true">
                {weeks.map((week) => {
                  const firstDate = week[0];
                  const monthStart = week.find(day => day.getFullYear() === year && day.getDate() === 1);

                  return (
                    <span className="contribution-calendar__month" key={firstDate.toISOString()}>
                      {monthStart
                        ? monthStart.toLocaleDateString('en-US', { month: 'short' })
                        : ''}
                    </span>
                  );
                })}
              </div>

              <div className="contribution-calendar__weeks" aria-label={`Workout activity in ${year}`}>
                {weeks.map((week) => (
                  <div className="contribution-calendar__week" key={week[0].toISOString()}>
                    {week.map((date) => {
                      const dateString = toLocalDateStr(date);
                      if (date.getFullYear() !== year) return <span key={dateString} aria-hidden="true" />;
                      const stats = dailyStats[dateString];
                      const isFuture = dateString > todayString;
                      const level = isFuture
                        ? 'is-future'
                        : stats?.sets >= 20
                          ? 'is-high-volume'
                          : stats
                            ? 'is-workout'
                            : 'is-empty';
                      const workoutLabel = stats
                        ? `${stats.workouts} workout${stats.workouts === 1 ? '' : 's'}, ${stats.sets} set${stats.sets === 1 ? '' : 's'}`
                        : isFuture
                          ? 'Future date'
                          : 'No workout';

                      return (
                        <span
                          className={`contribution-calendar__day ${level}`}
                          key={dateString}
                          title={`${formatDisplayDate(dateString)}: ${workoutLabel}`}
                          aria-label={`${formatDisplayDate(dateString)}: ${workoutLabel}`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const typeStyle = (type) =>
  TYPE_COLORS[type] || { bg: 'rgba(148,163,184,.15)', color: '#94a3b8' };

const GUEST_INQUIRY_STORAGE_KEY = 'guestInquiryData';

// Retrieves only the inquiry data created in guest mode. Signed-in data lives in
// Firestore, so it never shares this browser key with another account.
const getLocalInquiryData = () => {
  try {
    const saved = localStorage.getItem(GUEST_INQUIRY_STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch (error) {
    console.error("Failed to load inquiry data:", error);
    return {};
  }
};

function ExerciseNotes({ notes }) {
  if (!notes?.trim()) return null;
  return (
    <details className="small mt-1 text-light" style={{ overflowWrap: "anywhere" }}>
      <summary className="text-info">Notes</summary>
      <div style={{ whiteSpace: "pre-wrap" }}>{notes}</div>
    </details>
  );
}

// --- Workout History Card ---
const WorkoutHistoryCard = ({ workout, onEdit, onDelete }) => {
  const [open, setOpen] = useState(false);
  const ts = typeStyle(workout.type);
  const detailsId = `workout-details-${workout.id}`;

  return (
    <div className="workout-history-card">
      {/* Header row */}
      <button
        type="button"
        className="workout-history-toggle d-flex align-items-center justify-content-between p-3"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-controls={detailsId}
      >
        <div className="d-flex align-items-center gap-3" style={{ minWidth: 0 }}>
          <span className="px-2 py-1 rounded-4 text-nowrap"
            style={{ fontSize: 11, fontWeight: 700, background: ts.bg, color: ts.color, flexShrink: 0 }}>
            {workout.type}
          </span>
          <span className="text-light fw-semibold text-truncate workout-history-name">
            {workout.name}
          </span>

        </div>
        <div className="d-flex align-items-center gap-2" style={{ flexShrink: 0 }}>
          <span className="text-secondary" style={{ fontSize: 14 }}>
            {workout.exercises?.length || 0} ex
          </span>
          <span style={{ color: '#444', fontSize: 12 }}><Icon name={open ? "chevron-up" : "chevron-down"} size={12} /></span>
        </div>
      </button>

      {/* Expanded exercises */}
      {open && (
        <div id={detailsId} className="workout-history-details">
          <div className="px-3 pt-3 pb-2">
            {workout.exercises?.map((ex, i) => (
              <div key={i} className="workout-history-exercise d-flex justify-content-between align-items-center mb-2">
                <div className="text-light" style={{ fontSize: 14, minWidth: 0 }}>
                  {ex.name}
                  <ExerciseNotes notes={ex.notes} />
                </div>
                <span className="text-secondary" style={{ fontSize: 12 }}>
                  {exerciseSummary(ex)}
                </span>
              </div>
            ))}
          </div>
          <div className="d-flex gap-2 px-3 pb-3">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onEdit(workout); }}
              style={histStyles.editBtn}>
              Edit
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDelete(workout.id); }}
              style={histStyles.deleteBtn}>
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// main load is the function that is shown while the data loads, includes the logo
function MainLoad({ fade }) {
  return <>
    <div className={`loader ${fade ? 'fade-out' : ''}`}>
      <img
        className="loader__logo"
        src={`${import.meta.env.BASE_URL}app-logo-transparent.png`}
        alt="WTA"
      />
    </div>

  </>;
}
// styles for the history card
const histStyles = {
  editBtn: {
    padding: '8px 18px', background: 'rgba(95, 139, 210, 0.07)',
    border: '1px solid rgba(59,130,246,.25)', borderRadius: 10,
    color: '#71a5f9ff', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
  },
  deleteBtn: {
    padding: '8px 18px', background: 'rgba(239, 68, 68, 0.03)',
    border: '1px solid rgba(239,68,68,.2)', borderRadius: 10,
    color: '#a6301dff', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
  },
};


// --- Main App ---
function App() {
  const dashboardTopRef = useRef(null);
  const today = toLocalDateStr(new Date());
  const [workoutLog, setWorkoutLog] = useState([]);       // all saved workouts
  const [isLoadingWorkout, setIsLoadingWorkout] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState(null); // workout being edited
  const [selectedDate, setSelectedDate] = useState(today);
  const [isRegistered, setIsRegistering] = useState(() => Object.keys(getLocalInquiryData()).length > 0);
  const [inquiryData, setInquiryData] = useState(getLocalInquiryData);
  const [loading, setLoading] = useState(true);
  const [fade, setFade] = useState(false);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [openSignUp, setOpenSignUp] = useState(true);
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [workoutsLoadedForUser, setWorkoutsLoadedForUser] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const statsSectionRef = useRef(null);
  const [shoulderScrollStat, setShouldScrollStat] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [showMakeSchedule, setShowMakeSchedule] = useState(false);
  const [activeNavItem, setActiveNavItem] = useState("Home");
  const [initWeight, setInitWeight] = useState("");
  const [openWeightForm, setOpenWeightForm] = useState(false);
  const [schedule, setSchedule] = useState([]);
  const [bmi, setBmi] = useState(null);
  const [selectedSetsMuscle, setSelectedSetsMuscle] = useState(MUSCLE_OPTIONS[0]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    () => localStorage.getItem("notificationsEnabled") !== "false"
  );
  const [notificationTime, setNotificationTime] = useState(
    () => localStorage.getItem("notificationTime") || "18:00"
  );

  const getNotificationTimeParts = (time) => {
    const [hour, minute] = String(time || "18:00").split(":").map(Number);

    if (
      !Number.isInteger(hour) ||
      !Number.isInteger(minute) ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59
    ) {
      return [18, 0];
    }

    return [hour, minute];
  };

  const handleNotificationToggle = async (enabled) => {
    setNotificationsEnabled(enabled);
    localStorage.setItem("notificationsEnabled", String(enabled));

    if (!enabled) {
      await disableNotifications();
      return;
    }

    const [hour, minute] = getNotificationTimeParts(notificationTime);
    const subscribed = await scheduleWorkoutReminders(schedule, hour, minute);

    if (!subscribed) {
      setNotificationsEnabled(false);
      localStorage.setItem("notificationsEnabled", "false");
      alert("Notifications could not be enabled. Please sign in and try again.");
    }
  };

  const handleNotificationTimeChange = async (time) => {
    setNotificationTime(time);
    localStorage.setItem("notificationTime", time);

    if (!notificationsEnabled || schedule.length === 0) return;

    const [hour, minute] = getNotificationTimeParts(time);
    await scheduleWorkoutReminders(schedule, hour, minute);
  };

  const handleAccountDeleted = () => {
    setUser(null);
    setInquiryData({});
    setWorkoutLog([]);
    setSchedule([]);
    setWorkoutsLoadedForUser(null);
    setIsRegistering(false);
    setIsGuestMode(false);
    setShowSettings(false);
    setShowProfile(false);
    setOpenSignUp(true);
    setActiveNavItem("Home");
    localStorage.removeItem(GUEST_INQUIRY_STORAGE_KEY);
    // Remove the previous key used by older builds as well.
    localStorage.removeItem("inquiryData");
  };

  useEffect(() => {
    setInitWeight(inquiryData.weight ?? "");
  }, [inquiryData.weight]);

  useEffect(() => {
    const preferredMuscle = getPreferredChartMuscle(inquiryData.priorityMuscles);

    if (preferredMuscle) {
      setSelectedSetsMuscle(preferredMuscle);
    }
  }, [inquiryData.priorityMuscles]);

  useEffect(() => {
    const weightPounds = Number(initWeight);
    const heightCm = Number(inquiryData.height);

    if (
      !Number.isFinite(weightPounds) ||
      !Number.isFinite(heightCm) ||
      weightPounds <= 0 ||
      heightCm <= 0
    ) {
      setBmi(null);
      return;
    }

    const weightKg = weightPounds * 0.45359237;
    const heightInMeters = heightCm / 100;
    setBmi((weightKg / (heightInMeters ** 2)).toFixed(1));
  }, [initWeight, inquiryData.height]);

  const handleHomeClick = () => {
    setActiveNavItem("Home");
    setShouldScrollStat(false);

    if (showProfile || showSettings || showMakeSchedule) {
      setShowProfile(false);
      setShowSettings(false);
      setShowMakeSchedule(false);
      return;
    }

    dashboardTopRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };
  const handleStatsClick = () => {
    setActiveNavItem("Stats");
    if (showProfile || showSettings || showMakeSchedule) {
      setShouldScrollStat(true);
      setShowProfile(false);
      setShowSettings(false);
      setShowMakeSchedule(false);
      return;
    }


    statsSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const handleSettingsClick = () => {
    setActiveNavItem("Settings");
    setShouldScrollStat(false);
    setShowSettings(true);
    setShowProfile(false);
    setShowMakeSchedule(false);
  }
  useEffect(() => {
    if (!showProfile && !showSettings && !showMakeSchedule && shoulderScrollStat) {
      statsSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
      setShouldScrollStat(false);
    }
  }, [showProfile, showSettings, showMakeSchedule, shoulderScrollStat]);


  useEffect(() => {
    const timer = setTimeout(() => {
      setFade(true);

      setTimeout(() => {
        setLoading(false);
      }, 500); // fade duration
    }, 2000);

    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!user) {
      setWorkoutsLoadedForUser(null);
      return;
    }

    let cancelled = false;
    // Clear the previous session while this account's Firestore document loads.
    setInquiryData({});
    setWorkoutLog([]);
    setSchedule([]);
    setWorkoutsLoadedForUser(null);

    const fetchUserData = async () => {
      try {
        const docSnap = await getDoc(doc(db, "users", user.uid));
        if (cancelled) return;

        if (docSnap.exists()) {
          const saved = docSnap.data();
          const savedInquiry = saved.inquiryData || {};
          setInquiryData(savedInquiry);
          setIsRegistering(Object.keys(savedInquiry).length > 0);
          setWorkoutLog(Array.isArray(saved.workoutLog) ? saved.workoutLog : []);
          setSchedule(
            Array.isArray(saved.schedule) ? saved.schedule : []
          )
        } else {
          setIsRegistering(false);
          setWorkoutLog([]);
          setSchedule([]);
        }

        setWorkoutsLoadedForUser(user.uid);
      } catch (error) {
        if (cancelled) return;
        console.error("Error fetching user data:", error);
        setIsRegistering(false);
        setWorkoutLog([]);
        setSchedule([]);
        setWorkoutsLoadedForUser(user.uid);
      }
    };

    fetchUserData();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user || isGuestMode || workoutsLoadedForUser !== user.uid) return;

    const saveWorkoutLog = async () => {
      try {
        await setDoc(
          doc(db, "users", user.uid),
          { workoutLog },
          { merge: true }
        );
      } catch (error) {
        console.error("Failed to save workout log:", error);
      }
    };

    saveWorkoutLog();
  }, [workoutLog, user, isGuestMode, workoutsLoadedForUser]);
  
  const handleTestNotification = async () => {
    const sent = await testNotification();
    if (!sent) {
      alert("Failed to send test notification. Please check your notification settings.");
    }
  };

  const clearWorkoutDraft = async () => {
    if (!user) return;
    try {
      await setDoc(
        doc(db, "users", user.uid),
        { workoutDraft: deleteField() },
        { merge: true }
      );
    } catch (error) {
      console.error("Failed to clear workout draft:", error);
    }
  };

  const handleSave = (workout) => {
    if (editingWorkout) {
      setWorkoutLog(prev =>
        prev.map(w => w.id === editingWorkout.id ? { ...workout, id: w.id, date: w.date } : w)
      );
    } else {
      // Save a new workout under the date selected in the date filter.
      // This allows past workouts to count toward the correct streak dates.
      const newWorkout = { ...workout, id: Date.now(), date: selectedDate };
      setWorkoutLog(prev => [...prev, newWorkout]);
    }
    setEditingWorkout(null);
    setIsLoadingWorkout(false);
    clearWorkoutDraft();
  };

  const handleEdit = (workout) => {
    setEditingWorkout(workout);
    setIsLoadingWorkout(true);
  };

  const handleDelete = (id) => {
    setWorkoutLog(prev => prev.filter(w => w.id !== id));
  };

  const handleCancel = () => {
    setEditingWorkout(null);
    setIsLoadingWorkout(false);
    clearWorkoutDraft();
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setInquiryData({});
      setWorkoutLog([]);
      setSchedule([]);
      setWorkoutsLoadedForUser(null);
      setActiveNavItem("Home");
      setIsGuestMode(false);
      setOpenSignUp(true);
      // Do not remove guestInquiryData; it is intentionally local guest data.
      // Remove the legacy shared key so it cannot appear in another session.
      localStorage.removeItem("inquiryData");
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  const handleContinueWithoutAccount = () => {
    const savedInquiryData = getLocalInquiryData();
    setInquiryData(savedInquiryData);
    setIsRegistering(Object.keys(savedInquiryData).length > 0);
    setIsGuestMode(true);
    setWorkoutLog([]);
    setSchedule([]);
    setWorkoutsLoadedForUser(null);
  };

  const handleSignedIn = () => {
    setInquiryData({});
    setWorkoutLog([]);
    setSchedule([]);
    setWorkoutsLoadedForUser(null);
    setIsGuestMode(false);
    // Prevent the legacy shared key from being reused after account sign-in.
    localStorage.removeItem("inquiryData");
  };
  
  const handleSaveWeight = async () => {
  const weight = String(initWeight).trim();
  const today = toLocalDateStr(new Date());
  
  const weightEntry = {
    weight: Number(weight),
    date: today,
  }
  // Validate before saving
  if (!/^\d{1,3}(?:\.\d+)?$/.test(weight) || Number(weight) <= 0) {
    console.error("Please enter a valid weight.");
    return;
  }

  const updatedInquiryData = {
    ...inquiryData,
    weight: weight,
    weightHistory: [
      ...(inquiryData.weightHistory ?? []),
      weightEntry
    ]
  };

  try {
    if (user) {
      await setDoc(
        doc(db, "users", user.uid),
        {
          inquiryData: updatedInquiryData,
        },
        { merge: true }
      );
    } else {
      localStorage.setItem(
        GUEST_INQUIRY_STORAGE_KEY,
        JSON.stringify(updatedInquiryData)
      );
    }

    setInquiryData(updatedInquiryData);
    setOpenWeightForm(false);
  } catch (error) {
    console.error("Failed to save weight:", error);
  }
};

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
      } else {
        setUser(null);
      }

      setAuthChecked(true);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    // On the web, permission must come from a user action. This only checks
    // the existing state during startup and never opens a permission prompt.
    void requestNotificationPermission({ prompt: false });
  }, []);


  // Workouts for the selected date
  const workoutsOnDate = workoutLog.filter(
    (workout) => normalizeDateString(workout?.date) === selectedDate
  );
  // Primary displayed workout (first one on that date, could extend to multiple later)
  const displayWorkout = workoutsOnDate[0] || null;
  const strengthEntries = displayWorkout?.exercises?.filter(ex => !isCardio(ex)) || [];
  const cardioEntries = displayWorkout?.exercises?.filter(isCardio) || [];
  const isToday = selectedDate === today;

  const allWeightHistoryData = getWeightHistoryData(inquiryData.weightHistory);
  const weightChartStartDate = new Date();
  weightChartStartDate.setDate(weightChartStartDate.getDate() - 30);
  const weightChartStart = toLocalDateStr(weightChartStartDate);
  const weightChartData = allWeightHistoryData.filter(
    (entry) => entry.date >= weightChartStart && entry.date <= today
  );

  // Group the saved sets by workout date for the selected muscle, then turn
  // the daily totals into a cumulative line so progress never resets.
  const setsByDate = workoutLog.reduce((totals, workout) => {
    const workoutDate = normalizeDateString(workout?.date);
    if (!workoutDate) return totals;

    const setsForWorkout = (workout.exercises || []).reduce((total, exercise) => {
      if (exerciseMuscle(exercise) !== selectedSetsMuscle) return total;
      const sets = Number(exercise.sets);
      return total + (Number.isFinite(sets) && sets > 0 ? sets : 0);
    }, 0);

    if (setsForWorkout > 0) {
      totals[workoutDate] = (totals[workoutDate] || 0) + setsForWorkout;
    }

    return totals;
  }, {});

  let cumulativeSets = 0;
  const muscleSetsChartData = Object.entries(setsByDate)
    .sort(([firstDate], [secondDate]) => firstDate.localeCompare(secondDate))
    .map(([date, dailySets]) => {
      cumulativeSets += dailySets;
      return {
        date,
        value: cumulativeSets,
        detail: `${dailySets} sets that day`,
      };
    });

  const totalSelectedMuscleSets = Number(muscleSetsChartData.at(-1)?.value || 0);
  const selectedMuscleLabel = selectedSetsMuscle.toLowerCase();
  const selectedSetsLabel = totalSelectedMuscleSets === 1 ? "set" : "sets";
  const setsProgressMessage = totalSelectedMuscleSets === 0
    ? `Continue logging ${selectedMuscleLabel} workouts to see growth over time.`
    : totalSelectedMuscleSets < 10
      ? `Nice start! You've logged ${totalSelectedMuscleSets} ${selectedMuscleLabel} ${selectedSetsLabel}. Continue logging to see growth over time.`
      : totalSelectedMuscleSets < 25
        ? `Great work! You've logged ${totalSelectedMuscleSets} total ${selectedMuscleLabel} ${selectedSetsLabel}. Keep building your momentum.`
        : `Excellent consistency! You've logged ${totalSelectedMuscleSets} total ${selectedMuscleLabel} ${selectedSetsLabel}. Keep it going!`;

  const isResolvingSession =
    !authChecked || Boolean(user && workoutsLoadedForUser !== user.uid);

  const shouldShowMainLoad =
    !authChecked || Boolean(user && (loading || workoutsLoadedForUser !== user.uid));

  const appContextValue = {
    user,
    setUser,
    inquiryData,
    setInquiryData,
    isRegistered,
    setIsRegistering,
    workoutLog,
    setWorkoutLog,
    schedule,
    setSchedule,
    editingWorkout,
    isLoadingWorkout,
    setIsLoadingWorkout,
    setEditingWorkout,
    selectedDate,
    setSelectedDate,
    showProfile,
    setShowProfile,
    showSettings,
    setShowSettings,
    showMakeSchedule,
    setShowMakeSchedule,
    openSignUp,
    setOpenSignUp,
    notificationsEnabled,
    notificationTime,
    activeNavItem,
    setActiveNavItem,
    handleContinueWithoutAccount,
    handleSignedIn,
    handleSignOut,
    handleAccountDeleted,
    handleNotificationToggle,
    handleNotificationTimeChange,
    handleTestNotification,
    handleSave,
    handleCancel,
    handleHomeClick,
    handleStatsClick,
    handleSettingsClick,
    handleProfileClick: () => {
      setActiveNavItem("Profile");
      setShouldScrollStat(false);
      setShowSettings(false);
      setShowMakeSchedule(false);
      setShowProfile(true);
    },
  };

  // Briefly cover authentication resolution so returning users never see the
  // sign-up screen, then keep the loader visible while their homepage data loads.
  // Once Firebase confirms there is no user, show sign-up without the timed delay.
  if (shouldShowMainLoad) {
    return (
      <AppProvider value={appContextValue}>
        <ErrorBoundary name="the loading screen">
          <MainLoad fade={!isResolvingSession && fade} />
        </ErrorBoundary>
      </AppProvider>
    );
  }

  if (!isRegistered && (user || !openSignUp)) {
    return (
      <AppProvider value={appContextValue}>
        <ErrorBoundary name="the inquiry">
          <Inquiry />
        </ErrorBoundary>
      </AppProvider>
    );
  }

  // Show SignUp ONLY if explicitly opened AND user isn't signed in
  if (openSignUp && !user) {
    return (
      <AppProvider value={appContextValue}>
        <ErrorBoundary name="sign in">
          <SignUp />
        </ErrorBoundary>
      </AppProvider>
    );
  }

  const latestWeightEntry = allWeightHistoryData.at(-1);
  const profileSummary = [
    { label: "Primary goal", value: formatInquiryValue(inquiryData.fitnessGoal) },
    { label: "Experience", value: formatInquiryValue(inquiryData.experienceLevel) },
    { label: "Training location", value: formatInquiryValue(inquiryData.trainingLocation) },
    { label: "Priority muscles", value: formatInquiryValue(inquiryData.priorityMuscles) },
    { label: "Equipment", value: formatInquiryValue(inquiryData.equipment) },
    { label: "Age range", value: formatInquiryValue(inquiryData.ageRange) },
  ];

  return (
    <AppProvider value={appContextValue}>
      <ErrorBoundary name="the application">
      <>
      {showMakeSchedule ? (
        <ErrorBoundary name="the schedule builder">
          <MakeNewSchedule />
        </ErrorBoundary>
      ) : showProfile ? (
        <ErrorBoundary name="your profile">
          <DataStats />
        </ErrorBoundary>
      ) : showSettings ? (
        <ErrorBoundary name="settings">
          <Settings />
        </ErrorBoundary>
      ) : (
        <div ref={dashboardTopRef} style={{ background: 'var(--bg-color)' }} className="container-fluid app-shell">


          {/* ── Header ── */}
          <header className="app-header p-4">
              {!isLoadingWorkout && (
                <div className="app-header__intro">
                  <h1 className="mb-0 app-greeting">
                    <span className="text-light app-greeting__label">Welcome,</span>
                    <span className="app-greeting__name" style={{ color: 'var(--color-blue)' }}>{inquiryData.name}</span>
                  </h1>
                </div>
              )}
              <div className="create-workout dashboard-actions gap-3 d-flex flex-column justify-content-start">
                {!isLoadingWorkout && (
                  <>
                    {!displayWorkout && isToday && (
                      <p className="fs-5 text-secondary mb-2 dashboard-status">No workout logged today. Log one to start!</p>
                    )}
                    <Button
                      text={isToday ? 'Log Workout' : `Log for ${formatDisplayDate(selectedDate)}`}
                      onClick={() => { setEditingWorkout(null); setIsLoadingWorkout(true); }}
                      className="mb-2"
                    />

                    {!user && (
                      <>
                        <div className="d-flex flex-row"><p className="fs-5 text-secondary mb-2 account-warning"><span className="warning-icon"><Icon name="alert" size={20} /></span>Current workouts are not saved. Create an account to save workouts.</p></div>
                        <Button text="Create Account" border="#3a9ad9ff" color="#3a9ad9ff" bg="#2564b70b" transparency={0.2} onClick={() => setOpenSignUp(true)} />

                      </>
                    )}
                  </>
                  
                )}
              </div>
          </header>

          {!isLoadingWorkout && (
            <main className="container-fluid dashboard-main">

              {/* ── Date Filter ── */}
              <section className="dashboard-toolbar px-4 pb-3" aria-label="Workout date filter">
                  <div className="date-toolbar d-flex text-secondary align-items-center gap-3 flex-wrap">
                    <label htmlFor="workout-date" className="filter-label">
                      Filter by Date
                    </label>
                    <input
                      id="workout-date"
                      className="date-filter-input"
                      type="date"
                      value={selectedDate}
                      max={today}
                      onChange={e => setSelectedDate(e.target.value)}
                    />
                    {!isToday && (
                      <button
                        type="button"
                        className="date-reset-button"
                        onClick={() => setSelectedDate(today)}
                      >
                        Back to Today
                      </button>
                    )}
                    <span className="text-secondary filter-date" style={{ fontSize: 12 }}>
                      {formatDisplayDate(selectedDate)}
                    </span>
                    <Streak workoutLog={workoutLog} schedule={schedule} />
                  </div>
              </section>

              {/* ── Main Cards ── */}
              <div className="dashboard-grid dashboard-grid--two px-4 pb-4">

                {/* Today's Workout Card */}
                <section className="card-workout dashboard-card rounded-5 p-4">
                  <h2 className="section-heading">
                    {isToday ? "Today's workout:" : formatDisplayDate(selectedDate)}
                  </h2>

                  {displayWorkout ? (
                    <>
                      <h3 className="d-flex align-items-center gap-2 flex-wrap workout-heading">
                        {displayWorkout.name}
                        <span className="px-2 py-1 fs-5 rounded-4"
                          style={{ fontSize: 13, ...typeStyle(displayWorkout.type) }}>
                          {displayWorkout.type}
                        </span>
                        {displayWorkout.day && (
                          <span style={{ background: "rgba(241, 187, 99, 0.12)", color: "#f8bd81ff", border: "1px solid rgba(241, 187, 99, 0.25)", borderRadius: '99px', fontSize: 13, padding: '4px 12px', fontWeight: 600 }}>
                            {formatDisplayDate(selectedDate)}
                          </span>
                        )}
                      </h3>
                      {displayWorkout.muscles?.length > 0 && (
                        <div className="d-flex flex-wrap gap-2 mb-3">
                          {displayWorkout.muscles.map(m => (
                            <span key={m} style={{
                              fontSize: 12, fontWeight: 600, padding: '3px 10px',
                              background: 'rgba(99,102,241,.12)', color: '#818cf8',
                              border: '1px solid rgba(99,102,241,.2)', borderRadius: 99,
                            }}>{m}</span>
                          ))}
                        </div>
                      )}
                      <div className="workout-exercise-count">
                        <Icon name="dumbbell" size={16} />
                        {displayWorkout.exercises?.length || 0} exercises
                      </div>
                      <div className="exercise-list text-light mt-3">
                        <ul className="list-unstyled mb-0">
                          {displayWorkout.exercises?.map((exercise, idx) => (
                            <li key={idx} className="d-flex align-items-center mb-3">
                              <i className="bi bi-check-circle me-3"
                                style={{ fontSize: '2rem', color: '#2264c6' }} />
                              <div className="d-flex flex-column">
                                <span className="today-exercise-name">{exercise.name}</span>
                                <span className="today-exercise-details">
                                  {exerciseSummary(exercise)}
                                </span>
                                <ExerciseNotes notes={exercise.notes} />
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <button onClick={() => handleEdit(displayWorkout)} style={histStyles.editBtn}>
                        Edit Workout
                      </button>
                    </>
                  ) : (
                    <div className="dashboard-empty-state d-flex flex-column align-items-start gap-2 mt-2">
                      <span className="today-workout-empty">
                        No workout logged{isToday ? ' today' : ' on this date'}.
                      </span>
                    </div>
                  )}
                </section>
                <ScheduleCard />

                {/* Weekly Volume Card */}
                <section className="card-workout dashboard-card rounded-5 p-4">
                  <h2 className="text-light section-heading">{isToday ? "Today's Volume" : "Volume for " + formatDisplayDate(selectedDate)} <span className="section-heading__detail">({inquiryData.workoutDaysPerWeek} days)</span></h2>
                  {displayWorkout?.exercises?.length > 0 ? (
                    <div className="exercise-table">
                      {strengthEntries.length > 0 && <table className="table table-dark table-borderless mb-0" style={{ background: 'transparent' }}>
                        <caption className="visually-hidden">Exercises logged for {formatDisplayDate(selectedDate)}</caption>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #222' }}>
                            <th scope="col">Exercise</th>
                            <th scope="col">Sets</th>
                            <th scope="col">Reps</th>
                            <th scope="col">Weight</th>
                          </tr>
                        </thead>
                        <tbody>
                          {strengthEntries.map((exercise, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid #1a1a1a' }}>
                              <td style={{ color: '#e0e0e0' }}>{exercise.name}</td>
                              <td style={{ color: '#e0e0e0' }}>{exercise.sets || '—'}</td>
                              <td style={{ color: '#e0e0e0' }}>{exercise.reps || '—'}</td>
                              <td style={{ color: exercise.weight ? '#3b82f6' : '#444' }}>
                                {exercise.weight ? `${exercise.weight} lbs` : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>}
                      {cardioEntries.length > 0 && (
                        <table className="table table-dark table-borderless mb-0">
                          <thead><tr><th>Cardio</th><th>Time</th><th>Distance</th></tr></thead>
                          <tbody>
                            {cardioEntries.map(ex => (
                              <tr key={ex.id}>
                                <td>{ex.name}</td>
                                <td>{ex.minutes} min</td>
                                <td>{ex.distance ? ex.distance + " " + ex.unit : "-"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  ) : (
                    <p className="dashboard-empty-state text-secondary mb-0">No workout data for this date.</p>
                  )}

                  <div className="sets-progress-chart">
                    <div className="sets-progress-chart__header">
                      <div>
                        <h3 className="metric-heading mb-1">Sets by muscle</h3>
                        <p className="text-secondary mb-0 sets-progress-chart__description">
                          Cumulative sets over time. Each point marks a workout day.
                        </p>
                      </div>
                      <label className="visually-hidden" htmlFor="sets-muscle-select">
                        Choose a muscle for the sets chart
                      </label>
                      <select
                        id="sets-muscle-select"
                        className="form-select sets-muscle-select"
                        value={selectedSetsMuscle}
                        onChange={(event) => setSelectedSetsMuscle(event.target.value)}
                      >
                        {MUSCLE_OPTIONS.map((muscle) => (
                          <option key={muscle} value={muscle}>{muscle}</option>
                        ))}
                      </select>
                    </div>
                    <ProgressChart
                      data={muscleSetsChartData}
                      valueLabel="total sets"
                      ariaLabel={`${selectedSetsMuscle} sets over time`}
                      emptyMessage={`No ${selectedSetsMuscle.toLowerCase()} sets recorded yet.`}
                    />
                    <p className="progress-chart-caption">
                      {setsProgressMessage}
                    </p>
                  </div>
                  <CardioProgress workoutLog={workoutLog} normalizeDate={normalizeDateString} />
                </section>
              </div>

              {/* ── Muscle Progress + Stats ── */}
           
              <div ref={statsSectionRef} className="dashboard-grid dashboard-grid--two dashboard-stats-section px-4 pb-4">
                <section className="dashboard-card calorie-tracker rounded-5 p-4">
                  <h2 className="text-light section-heading">
                    Weight Progress{" "}
                    {latestWeightEntry
                      ? `${latestWeightEntry.value} lbs as of ${formatDisplayDate(latestWeightEntry.date)}`
                      : "No weight recorded"}
                  </h2>
                  <p className="text-secondary mb-3">
                    Log your latest weight to keep your progress and BMI current.
                  </p>
                  {!openWeightForm && <Button text="Log Weight" onClick={() => setOpenWeightForm(true)} />}
                  {openWeightForm && (
                    <form
                      className="weight-entry"
                      onSubmit={(event) => {
                        event.preventDefault();
                        handleSaveWeight();
                      }}
                    >
                      <label htmlFor="weight-entry-input" className="weight-entry__label">Weight in pounds</label>
                      <input
                        id="weight-entry-input"
                        className="form-control weight-entry__input"
                        type="text"
                        inputMode="decimal"
                        pattern="[0-9]{1,3}([.][0-9]+)?"
                        required
                        value={initWeight}
                        placeholder="Enter weight"
                        onChange={(event) => {
                          const newWeight = event.target.value.replace(",", ".");

                          if (/^\d{0,3}(?:\.\d*)?$/.test(newWeight)) {
                            setInitWeight(newWeight);
                          }
                        }}
                      />
                      <Button text="Save Weight" type="submit" />
                    </form>
                  )}
                  <div className="weight-progress-chart">
                    <div className="progress-chart-heading">
                      <span>Last 30 days</span>
                      <span>{weightChartData.length} {weightChartData.length === 1 ? "entry" : "entries"}</span>
                    </div>
                    <ProgressChart
                      data={weightChartData}
                      valueLabel="lbs"
                      ariaLabel="Weight over the last 30 days"
                      emptyMessage="Log your weight to see how it changes over time."
                    />
                    <p className="progress-chart-caption">
                      Continue logging to see growth over time.
                    </p>
                  </div>
                </section>
                <section className="dashboard-card rounded-5 p-4">
                  <h2 className="text-light section-heading">Stats</h2>
                  <div className="inquiry-profile-summary" aria-label="Training profile">
                    {profileSummary.map((item) => (
                      <div className="inquiry-profile-summary__item" key={item.label}>
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="stats-grid">
                    <div className="stat-card p-4 rounded-5 text-center">
                        <p className="fs-1 fw-bold mb-1 stat-value" style={{ color: 'var(--color-blue)' }}>
                          {initWeight || '—'}{initWeight && <span className="stat-unit"> lbs</span>}
                        </p>
                        <span className="text-secondary d-block stat-label">Weight</span>
                    </div>
                    <div className="stat-card p-4 rounded-5 text-center">
                        <p
                          className="fs-1 fw-bold mb-1 stat-value"
                          style={{
                            color: bmi === null
                              ? 'var(--color-blue)'
                              : Number(bmi) < 18.5 || Number(bmi) >= 30
                                ? '#ef4444'
                                : Number(bmi) >= 25
                                  ? '#f59e0b'
                                  : 'var(--color-blue)'
                          }}
                        >
                          {bmi ?? '—'}
                        </p>
                        <span className="text-secondary d-block stat-label">BMI</span>
                    </div>
                    <div className="stat-card stat-card--goal p-4 rounded-5 text-center">
                        <p className="fs-1 fw-bold mb-1 stat-value" style={{ color: 'var(--color-blue)' }}>{inquiryData.goal || '—'}</p>
                        <span className="text-secondary d-block stat-label">Goal Deadline</span>
                    </div>
                  </div>
                </section>
              </div>

              <WorkoutContributionCalendar workoutLog={workoutLog} />

              {/* ── Workout History ── */}
              <section className="dashboard-history px-4 pb-5">
                  <div className="dashboard-card rounded-5 p-4">
                    <div className="history-heading-row d-flex align-items-center justify-content-between mb-4">
                      <h2 className="text-light section-heading mb-0">Workout History</h2>
                      <span className="history-count">
                        {workoutLog.length} total
                      </span>
                    </div>

                    {workoutLog.length === 0 ? (
                      <div className="dashboard-empty-state text-center py-4">
                        <div style={{ fontSize: 32, marginBottom: 10 }}><Icon name="clipboard" size={32} /></div>
                        <p className="text-secondary mb-0">No workouts logged yet. Get after it.</p>
                      </div>
                    ) : (
                      // Group by date descending
                      Object.entries(
                        workoutLog
                          .map(w => ({ ...w, date: normalizeDateString(w.date) }))
                          .filter(w => w.date)
                          .sort((a, b) => b.date.localeCompare(a.date))
                          .slice(0, 10)
                          .reduce((acc, w) => {
                            acc[w.date] = acc[w.date] || [];
                            acc[w.date].push(w);
                            return acc;
                          }, {})
                      ).map(([date, workouts]) => (
                        <div key={date} className="mb-4">
                          <h3 className={`history-date-label ${date === today ? "history-date-label--today" : ""}`.trim()}>
                            {date === today ? '● Today — ' : ''}{formatDisplayDate(date)}
                          </h3>
                          <div className="d-flex flex-column gap-2">
                            {workouts.map(w => (
                              <WorkoutHistoryCard
                                key={w.id}
                                workout={w}
                                onEdit={handleEdit}
                                onDelete={handleDelete}
                              />
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
              </section>

            </main>
          )}
        </div>
      )}

      {!isLoadingWorkout && (
        <MobileNavbar />
      )}

      {/* ── CreateWorkout overlay ── */}
      {isLoadingWorkout && (
        <ErrorBoundary name="the workout editor">
          <CreateWorkout />
        </ErrorBoundary>
      )}

      </>
      </ErrorBoundary>
    </AppProvider>
  );
}

export default App;
