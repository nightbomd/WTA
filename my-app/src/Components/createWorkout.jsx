import { useState, useEffect, useRef } from "react";
import Select from './select'
import Icon from './icon'
import Button from './btn'
import { db, auth } from "../firebase";
import { doc, getDoc, setDoc } from "firebase/firestore"
import { useAppContext } from "../context/AppContext";

// --- Constants ---
const WORKOUT_TYPES = ["Push", "Pull", "Legs", "Upper", "Lower", "Full Body", "Cardio", "Custom", "Rest"];
const MUSCLE_TAGS = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes", "Core", "Calves"];
const STEP_COUNT = 3;
const STEPS = [
  { label: "Name & Type", progress: 33 },
  { label: "Exercises", progress: 66 },
  { label: "Review", progress: 100 },
];

// --- Exercise Search Data ---
const searchQuery = [
  {
    muscle: "Chest",
    keywords: [
      "Barbell Bench Press", "Dumbbell Bench Press", "Incline Barbell Bench Press",
      "Incline Dumbbell Press", "Decline Bench Press", "Close-Grip Bench Press",
      "Smith Machine Bench Press", "Machine Chest Press", "Floor Press", "Svend Press",
      "Dumbbell Chest Fly", "Incline Dumbbell Fly", "Cable Chest Fly", "Cable Crossover",
      "Low-to-High Cable Fly", "High-to-Low Cable Fly", "Pec Deck", "Push-Up",
      "Wide Push-Up", "Incline Push-Up", "Decline Push-Up", "Archer Push-Up",
      "Ring Push-Up", "Deficit Push-Up", "Pseudo Planche Push-Up", "Chest Dip"
    ]
  },
  {
    muscle: "Back",
    keywords: [
      "Deadlift", "Barbell Row", "Pendlay Row", "T-Bar Row", "Meadows Row",
      "Dumbbell Row", "Single-Arm Dumbbell Row", "Chest-Supported Row", "Seal Row",
      "Machine Row", "Seated Cable Row", "Wide-Grip Cable Row", "Straight-Arm Pulldown",
      "Lat Pulldown", "Wide-Grip Lat Pulldown", "Close-Grip Lat Pulldown",
      "Single-Arm Lat Pulldown", "Pullover Machine", "Dumbbell Pullover", "Pull-Up",
      "Wide-Grip Pull-Up", "Neutral-Grip Pull-Up", "Chin-Up", "Commando Pull-Up",
      "Archer Pull-Up", "Australian Pull-Up", "Inverted Row", "Ring Row",
      "Scapular Pull-Up", "Muscle-Up", "Front Lever Hold", "Front Lever Row",
      "Back Lever Hold", "Skin the Cat"
    ]
  },
  {
    muscle: "Shoulders",
    keywords: [
      "Barbell Overhead Press", "Dumbbell Shoulder Press", "Seated Shoulder Press",
      "Arnold Press", "Machine Shoulder Press", "Landmine Press", "Push Press",
      "Behind-the-Neck Press", "Dumbbell Lateral Raise", "Cable Lateral Raise",
      "Machine Lateral Raise", "Lean-Away Lateral Raise", "Front Raise", "Plate Front Raise",
      "Upright Row", "Rear Delt Fly", "Reverse Pec Deck", "Face Pull", "Y Raise",
      "Pike Push-Up", "Elevated Pike Push-Up", "Handstand Push-Up", "Wall Handstand Push-Up",
      "Handstand Hold", "Planche Lean"
    ]
  },
  {
    muscle: "Biceps",
    keywords: [
      "Barbell Curl", "EZ-Bar Curl", "Dumbbell Curl", "Alternating Dumbbell Curl",
      "Hammer Curl", "Cross-Body Hammer Curl", "Incline Dumbbell Curl", "Preacher Curl",
      "Machine Preacher Curl", "Cable Curl", "Bayesian Cable Curl", "Concentration Curl",
      "Spider Curl", "Drag Curl", "Reverse Curl", "Zottman Curl", "Waiter Curl",
      "Ring Biceps Curl", "Bodyweight Biceps Curl"
    ]
  },
  {
    muscle: "Triceps",
    keywords: [
      "Cable Triceps Pushdown", "Rope Triceps Pushdown", "Reverse-Grip Pushdown",
      "Overhead Cable Triceps Extension", "Dumbbell Overhead Triceps Extension",
      "EZ-Bar Skull Crusher", "Dumbbell Skull Crusher", "JM Press", "Triceps Kickback",
      "Single-Arm Cable Extension", "Bench Dip", "Parallel Bar Dip", "Ring Dip",
      "Straight-Bar Dip", "Diamond Push-Up", "Close-Grip Push-Up", "Sphinx Push-Up",
      "Bodyweight Triceps Extension", "Korean Dip"
    ]
  },
  {
    muscle: "Quads",
    keywords: [
      "Back Squat", "Front Squat", "High-Bar Squat", "Safety Bar Squat", "Box Squat",
      "Goblet Squat", "Hack Squat", "Pendulum Squat", "Smith Machine Squat",
      "Leg Press", "Single-Leg Press", "Leg Extension", "Walking Lunge", "Forward Lunge",
      "Reverse Lunge", "Lateral Lunge", "Bulgarian Split Squat", "Step-Up",
      "Cyclist Squat", "Sissy Squat", "Spanish Squat", "Pistol Squat", "Assisted Pistol Squat",
      "Shrimp Squat", "Jump Squat", "Wall Sit", "Reverse Nordic Curl"
    ]
  },
  {
    muscle: "Hamstrings",
    keywords: [
      "Romanian Deadlift", "Dumbbell Romanian Deadlift", "Single-Leg Romanian Deadlift",
      "Stiff-Leg Deadlift", "Good Morning", "Seated Leg Curl", "Lying Leg Curl",
      "Standing Leg Curl", "Single-Leg Curl", "Nordic Hamstring Curl", "Assisted Nordic Curl",
      "Glute-Ham Raise", "Cable Pull-Through", "Kettlebell Swing", "Hamstring Walkout",
      "Slider Leg Curl", "Stability Ball Leg Curl"
    ]
  },
  {
    muscle: "Glutes",
    keywords: [
      "Barbell Hip Thrust", "Dumbbell Hip Thrust", "Single-Leg Hip Thrust", "Glute Bridge",
      "Single-Leg Glute Bridge", "Frog Pump", "Cable Glute Kickback", "Donkey Kick",
      "Fire Hydrant", "Hip Abduction Machine", "Cable Hip Abduction", "Banded Lateral Walk",
      "Sumo Deadlift", "Sumo Squat", "Curtsy Lunge", "Glute-Biased Back Extension",
      "Reverse Hyperextension", "Step-Up", "B-Stance Hip Thrust"
    ]
  },
  {
    muscle: "Core",
    keywords: [
      "Crunch", "Reverse Crunch", "Bicycle Crunch", "Cable Crunch", "Decline Sit-Up",
      "V-Up", "Tuck-Up", "Toe Touch", "Dead Bug", "Bird Dog", "Mountain Climber",
      "Plank", "Side Plank", "RKC Plank", "Body Saw", "Hollow Body Hold", "Hollow Rock",
      "Ab Wheel Rollout", "Barbell Rollout", "Pallof Press", "Russian Twist", "Wood Chop",
      "Hanging Knee Raise", "Hanging Leg Raise", "Captain's Chair Leg Raise", "Toes-to-Bar",
      "L-Sit", "Tuck L-Sit", "Dragon Flag", "Windshield Wiper", "Human Flag",
      "Front Lever Raise", "Bear Crawl", "Farmer Carry", "Suitcase Carry"
    ]
  },
  {
    muscle: "Calves",
    keywords: [
      "Standing Calf Raise", "Seated Calf Raise", "Single-Leg Calf Raise",
      "Donkey Calf Raise", "Leg Press Calf Raise", "Smith Machine Calf Raise",
      "Calf Press", "Tibialis Raise", "Single-Leg Tibialis Raise", "Pogo Jump",
      "Jump Rope Calf Raise"
    ]
  },
  {
    muscle: "Cardio",
    keywords: [
      "Running", "Walking", "Incline Treadmill Walk", "Cycling", "Stationary Bike",
      "Rowing Machine", "Stair Climber", "Elliptical", "Jump Rope", "Battle Ropes",
      "Sled Push", "Sled Pull", "Burpees", "Jumping Jacks", "High Knees",
      "Box Jumps", "Broad Jumps", "Shuttle Runs", "Hill Sprints", "Swimming"
    ]
  },
];

const WORKOUT_TYPE_MUSCLES = {
  Push: ["Chest", "Shoulders", "Triceps"],
  Pull: ["Back", "Biceps"],
  Legs: ["Quads", "Hamstrings", "Glutes", "Calves"],
  Upper: ["Chest", "Back", "Shoulders", "Biceps", "Triceps"],
  Lower: ["Quads", "Hamstrings", "Glutes", "Calves"],
  "Full Body": MUSCLE_TAGS,
  Cardio: ["Cardio"],
  Custom: [...MUSCLE_TAGS, "Cardio"],
};

// Flatten into {name, muscle} for quick lookup
const ALL_EXERCISES = searchQuery.flatMap(({ muscle, keywords }) =>
  keywords.map(name => ({ name, muscle }))
);

// Common shortcuts users may type instead of the full exercise wording.
// The search keeps the original query too, so normal full-name searches still work.
const EXERCISE_SEARCH_ALIASES = {
  lat: "lateral",
  lats: "lateral",
  db: "dumbbell",
  dumbbells: "dumbbell",
  bb: "barbell",
  barbells: "barbell",
  ezbar: "ez bar",
  ohp: "overhead press",
  rdl: "romanian deadlift",
  rdls: "romanian deadlift",
  tri: "triceps",
  tris: "triceps",
  bi: "biceps",
  bis: "biceps",
  hams: "hamstrings",
};

const normalizeExerciseSearch = (value = "") =>
  value
    .toLowerCase()
    .replace(/[\u2010-\u2015_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const getExerciseSearchForms = (value = "") => {
  const normalized = normalizeExerciseSearch(value);
  const expanded = normalized
    .split(" ")
    .map((token) => EXERCISE_SEARCH_ALIASES[token] || token)
    .join(" ");

  return [...new Set([normalized, expanded].filter(Boolean))];
};

const exerciseMatchesSearch = (exerciseName, value) => {
  const searchForms = getExerciseSearchForms(value);
  if (searchForms.length === 0) return true;

  const normalizedName = normalizeExerciseSearch(exerciseName);
  const nameTokens = normalizedName.split(" ");

  return searchForms.some((form) => {
    if (normalizedName.includes(form)) return true;

    // Also allow separated words, e.g. "db press" matching "Dumbbell Bench Press".
    return form
      .split(" ")
      .every((token) => nameTokens.some((nameToken) => nameToken.startsWith(token)));
  });
};

const MUSCLE_BADGE_COLORS = {
  Chest: { bg: "rgba(239,68,68,.12)", color: "#ef4444" },
  Back: { bg: "rgba(59,130,246,.12)", color: "#3b82f6" },
  Shoulders: { bg: "rgba(249,115,22,.12)", color: "#f97316" },
  Biceps: { bg: "rgba(168,85,247,.12)", color: "#a855f7" },
  Triceps: { bg: "rgba(236,72,153,.12)", color: "#ec4899" },
  Quads: { bg: "rgba(234,179,8,.12)", color: "#eab308" },
  Hamstrings: { bg: "rgba(34,197,94,.12)", color: "#22c55e" },
  Glutes: { bg: "rgba(20,184,166,.12)", color: "#14b8a6" },
  Core: { bg: "rgba(148,163,184,.12)", color: "#94a3b8" },
  Calves: { bg: "rgba(251,191,36,.12)", color: "#fbbf24" },
  Cardio: { bg: "rgba(14,165,233,.12)", color: "#38bdf8" },
};

const weekDays = {
  monday: { label: "Monday", value: "monday" },
  tuesday: { label: "Tuesday", value: "tuesday" },
  wednesday: { label: "Wednesday", value: "wednesday" },
  thursday: { label: "Thursday", value: "thursday" },
  friday: { label: "Friday", value: "friday" },
  saturday: { label: "Saturday", value: "saturday" },
  sunday: { label: "Sunday", value: "sunday" },
};


// --- Chip ---
const Chip = ({ label, selected, onClick }) => (
  <button type="button" aria-pressed={selected} onClick={onClick} style={{
    padding: "7px 14px", borderRadius: 99,
    border: selected ? "1.5px solid #3b82f6" : "1.5px solid #2a2a2a",
    background: selected ? "rgba(59,130,246,0.12)" : "#161616",
    color: selected ? "#3b82f6" : "#aaa",
    fontSize: 13, fontWeight: selected ? 700 : 500,
    cursor: "pointer", transition: "all 0.15s ease",
    whiteSpace: "nowrap", flexShrink: 0,
  }}>
    {label}
  </button>
);

// --- Step 1: Name & Type ---
const StepNameType = ({ data, onChange }) => {
  const handlePresetMuscleTags = (type) => {
    let presetMuscleTags;
    switch (type) {
      case "Push":
        presetMuscleTags = ["Chest", "Shoulders", "Triceps"];
        break;

      case "Pull":
        presetMuscleTags = ["Back", "Biceps"];
        break;

      case "Legs":
        presetMuscleTags = ["Glutes", "Calves", "Hamstrings", "Quads"];
        break;

      case "Full Body":
        presetMuscleTags = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes", "Calves", "Core"];
        break;

      case "Cardio":
        presetMuscleTags = [];
        break;

      case "Lower":
        presetMuscleTags = ["Quads", "Hamstrings", "Glutes", "Calves"];
        break;
      case "Upper":
        presetMuscleTags = ["Chest", "Back", "Shoulders", "Biceps", "Triceps"];
        break;
      case "Custom":
      default:
        // Keep whatever the user manually selected.
        presetMuscleTags = data.muscles;
        break;
    }
    onChange({ ...data, type, muscles: presetMuscleTags });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <div style={{ width: "100%" }}>
        <label htmlFor="workout-day" style={S.label}>Workout Day</label>
        <Select
          id="workout-day"
          options={[
            { value: "", label: "Day" },
            { value: "monday", label: "Monday " },
            { value: "tuesday", label: "Tuesday " },
            { value: "wednesday", label: "Wednesday " },
            { value: "thursday", label: "Thursday " },
            { value: "friday", label: "Friday " },
            { value: "saturday", label: "Saturday " },
            { value: "sunday", label: "Sunday " },
          ]}
          value={data.day || ""}
          onChange={value => {
            onChange({ ...data, day: value });
          }}
          style={{ ...S.select }}
        />
        <label htmlFor="workout-name" style={S.label}>Workout Name</label>
        <input
          id="workout-name"
          type="text" placeholder="e.g. Monday Push Day"
          value={data.name}
          onChange={e => onChange({ ...data, name: e.target.value })}
          style={S.input} autoFocus
        />
      </div>
      <div>
        <label style={S.label}>Type</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {WORKOUT_TYPES.map(t => (
            <Chip key={t} label={t} selected={data.type === t} onClick={() => handlePresetMuscleTags(t)} />
          ))}
        </div>
      </div>
      <div>
        <label style={S.label}>Target Muscles</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {MUSCLE_TAGS.map(m => (
            <Chip key={m} label={m} selected={data.muscles.includes(m)}
              onClick={() => {
                const next = data.muscles.includes(m)
                  ? data.muscles.filter(x => x !== m)
                  : [...data.muscles, m];
                onChange({ ...data, muscles: next });
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// --- Exercise Card ---
const ExerciseCard = ({ exercise, onUpdate, onRemove }) => {
  const [open, setOpen] = useState(true);
  const [changeBodyBuildToCardio, setChangeBodyBuildToCardio] = useState(false);
  return (
    <div style={S.card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: open ? 14 : 0 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: "#f0f0f0" }}>{exercise.name}</div>
          {!open && (
            <div style={{ fontSize: 12, color: "#666", marginTop: 2 }}>
              {exercise.sets} sets · {exercise.reps} reps · {exercise.weight ? exercise.weight + " lbs" : "Bodyweight"}
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button type="button" onClick={() => setOpen(o => !o)} style={S.iconBtn} aria-label={open ? "Collapse exercise" : "Expand exercise"}><Icon name={open ? "chevron-up" : "chevron-down"} size={12} /></button>
          <button type="button" onClick={onRemove} style={{ ...S.iconBtn, color: "#ef4444" }} aria-label="Remove exercise"><Icon name="close" size={13} /></button>
        </div>
      </div>
      {open && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
          {[
            { key: "sets", label: "Sets", placeholder: "4" },
            { key: "reps", label: "Reps", placeholder: "10" },
            { key: "weight", label: "Weight", placeholder: "lbs" },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <label htmlFor={`exercise-${exercise.id}-${key}`} style={{ fontSize: 11, color: "#777", marginBottom: 5, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", display: "block" }}>{label}</label>
              <input id={`exercise-${exercise.id}-${key}`} type="number" inputMode="decimal" placeholder={placeholder}
                value={exercise[key] || ""}
                onChange={e => onUpdate({ ...exercise, [key]: e.target.value })}
                style={{ ...S.input, padding: "10px 8px", textAlign: "center", fontSize: 15 }}
              />
            </div>
          ))}
          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor={`exercise-${exercise.id}-notes`} style={{ fontSize: 11, color: "#777", marginBottom: 5, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", display: "block" }}>Notes</label>
            <input id={`exercise-${exercise.id}-notes`} type="text" placeholder="Optional note..."
              value={exercise.notes || ""}
              onChange={e => onUpdate({ ...exercise, notes: e.target.value })}
              style={{ ...S.input, fontSize: 13 }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

// --- Step 2: Exercises ---
const StepExercises = ({ exercises, onUpdate, workoutType }) => {
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const pickerRef = useRef(null);
  const allowedMuscles = WORKOUT_TYPE_MUSCLES[workoutType] || MUSCLE_TAGS;
  const availableExercises = ALL_EXERCISES.filter(ex =>
    allowedMuscles.includes(ex.muscle)
  );

  useEffect(() => {
    if (!showAdd) return undefined;

    const handleClickOutside = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setShowAdd(false);
        setQuery("");
        setSuggestions([]);
        setHighlightIdx(-1);
      }
    };

    document.addEventListener("pointerdown", handleClickOutside);

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
    };
  }, [showAdd]);

  const getSuggestions = (val = "") => {
    return availableExercises.filter(ex => {
      const matchesSearch = exerciseMatchesSearch(ex.name, val);

      const isAlreadyAdded = exercises.some(
        (addedEx) => addedEx.name.toLowerCase() === ex.name.toLowerCase()
      );

      return matchesSearch && !isAlreadyAdded;
    });

  };

  const handleQueryChange = (val) => {
    setQuery(val);
    setHighlightIdx(-1);
    setSuggestions(getSuggestions(val));
  };

  const handleOpenAdd = () => {
    setQuery("");
    setHighlightIdx(-1);
    setSuggestions(getSuggestions(""));
    setShowAdd(true);
  };

  const commitExercise = (name) => {
    if (!name.trim()) return;
    onUpdate([...exercises, { id: Date.now(), name: name.trim(), sets: "", reps: "", weight: "", notes: "" }]);
    setQuery(""); setSuggestions([]); setShowAdd(false); setHighlightIdx(-1);
  };

  const handleKeyDown = (e) => {
    if (suggestions.length === 0) {
      if (e.key === "Enter") commitExercise(query);
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlightIdx(i => Math.min(i + 1, suggestions.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHighlightIdx(i => Math.max(i - 1, -1)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      highlightIdx >= 0 ? commitExercise(suggestions[highlightIdx].name) : commitExercise(query);
    } else if (e.key === "Escape") {
      setSuggestions([]); setHighlightIdx(-1);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {exercises.length === 0 && !showAdd && (
        <div style={{ textAlign: "center", padding: "32px 0", color: "#444" }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}><Icon name="dumbbell" size={36} /></div>
          <div style={{ fontSize: 14 }}>No exercises yet.</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>Tap below to add one.</div>
        </div>
      )}
      {exercises.map((ex, i) => (
        <ExerciseCard key={ex.id} exercise={ex}
          onUpdate={updated => onUpdate(exercises.map((e, idx) => idx === i ? updated : e))}
          onRemove={() => onUpdate(exercises.filter((_, idx) => idx !== i))}
        />
      ))}
      {showAdd ? (
        <div ref={pickerRef} style={{ position: "relative" }}>
          <div className="exercise-picker-row" style={{ display: "flex", gap: 8 }}>
            <input
              type="text" placeholder="Search exercises..."
              aria-label="Search exercises"
              aria-expanded={suggestions.length > 0}
              aria-controls="exercise-suggestions"
              value={query}
              onChange={e => handleQueryChange(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
              style={{ ...S.input, flex: 1 }}
            />
            <button type="button" onClick={() => commitExercise(query)} style={S.primaryBtn}>Add</button>
            <button type="button" onClick={() => { setShowAdd(false); setQuery(""); setSuggestions([]); }} style={S.ghostBtn} aria-label="Cancel adding exercise"><Icon name="close" size={14} /></button>
          </div>
          {suggestions.length > 0 && (
            <div id="exercise-suggestions" role="listbox" aria-label="Exercise suggestions" style={{
              position: "absolute", top: "calc(100% + 6px)", left: 0,
              right: 0, background: "#1a1a1a",
              border: "1.5px solid #2a2a2a", borderRadius: 12,
              maxHeight: 280, overflowX: "hidden", overflowY: "auto", zIndex: 50,
              boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
            }}>
              {suggestions.map((ex, i) => {
                const badge = MUSCLE_BADGE_COLORS[ex.muscle] || { bg: "#222", color: "#888" };
                const isHighlighted = i === highlightIdx;
                return (
                  <button
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    key={ex.name}
                    onClick={() => commitExercise(ex.name)}
                    onMouseEnter={() => setHighlightIdx(i)}
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      width: "100%", textAlign: "left", color: "inherit",
                      padding: "11px 14px",
                      background: isHighlighted ? "#242424" : "transparent",
                      border: "none", borderBottom: i < suggestions.length - 1 ? "1px solid #222" : "none",
                      cursor: "pointer", transition: "background 0.1s ease",
                    }}
                  >
                    <span style={{ color: "#f0f0f0", fontSize: 14, fontWeight: isHighlighted ? 600 : 400 }}>
                      {ex.name}
                    </span>
                    <span style={{
                      fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99,
                      background: badge.bg, color: badge.color, flexShrink: 0, marginLeft: 10,
                    }}>
                      {ex.muscle}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <button type="button" onClick={handleOpenAdd} style={S.addExerciseBtn}>+ Add Exercise</button>
      )}
    </div>
  );
};

// --- Step 3: Review ---
const StepReview = ({ data, exercises, isEditing }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
    <div style={S.card}>
      <div style={{ fontSize: 11, color: isEditing ? "#f59e0b" : "#3b82f6", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>
        {isEditing ? "Editing Workout" : "Overview"}
      </div>
      {/* overview of workout */}
      <div style={{ fontSize: 22, fontWeight: 800, color: "#fff", marginBottom: 4 }}>{data.name || "Untitled Workout"}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
        {data.type && <span style={S.badge}>{data.type}</span>}
        {data.muscles.map(m => <span key={m} style={{ ...S.badge, background: "rgba(99,102,241,0.12)", color: "#818cf8", borderColor: "rgba(99,102,241,0.25)" }}>{m}</span>)}
        <span style={{ ...S.badge, background: "rgba(241, 187, 99, 0.12)", color: "#f8bd81ff", borderColor: "rgba(99,102,241,0.25)" }}>{weekDays[data.day]?.label || "No Date"}</span>
      </div>
    </div>
    <div style={{ fontSize: 11, color: "#666", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", paddingLeft: 4 }}>
      {exercises.length} Exercise{exercises.length !== 1 ? "s" : ""}
    </div>
    {exercises.map((ex) => (
      <div key={ex.id} style={{ ...S.card, padding: "12px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontWeight: 600, fontSize: 15, color: "#f0f0f0" }}>{ex.name}</div>
          <div style={{ display: "flex", gap: 12 }}>
            {ex.sets && <span style={S.statChip}>{ex.sets} sets</span>}
            {ex.reps && <span style={S.statChip}>{ex.reps} reps</span>}
            {ex.weight && <span style={{ ...S.statChip, color: "#3b82f6" }}>{ex.weight} lbs</span>}
          </div>
        </div>
        {ex.notes && <div style={{ fontSize: 12, color: "#555", marginTop: 6 }}>{ex.notes}</div>}
      </div>
    ))}
    {exercises.length === 0 && (
      <div style={{ textAlign: "center", padding: 20, color: "#555", fontSize: 14 }}>No exercises added.</div>
    )}
  </div>
);

// --- Main ---
export default function CreateWorkout() {
  const {
    isLoadingWorkout,
    editingWorkout: initialData,
    handleSave: onSave,
    handleCancel: onCancel,
  } = useAppContext();
  const isEditing = !!initialData;
  const contentRef = useRef(null);

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [animating, setAnimating] = useState(false);
  const [workoutData, setWorkoutData] = useState({ name: "", type: "", muscles: [], day: "" });
  const [exercises, setExercises] = useState([]);
  const [draftLoaded, setDraftLoaded] = useState(false); // flag to prevent save before draft loads

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [step]);


  // Load initialData (edit mode) OR draft (new mode)
  useEffect(() => {
    let cancelled = false;

    const loadWorkout = async () => {
      if (isEditing) {
        setWorkoutData({ name: initialData.name, type: initialData.type, muscles: initialData.muscles || [], day: initialData.day || "" });
        setExercises(initialData.exercises || []);
      } else if (auth.currentUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", auth.currentUser.uid));
          if (cancelled) return;
          const draft = userDoc.exists() ? userDoc.data().workoutDraft : null;
          if (draft) {
            setWorkoutData(draft.workoutData || { name: "", type: "", muscles: [], day: "" });
            setExercises(draft.exercises || []);
          }
        } catch (error) {
          console.error("Failed to load workout draft:", error);
        }
      }

      if (!cancelled) setDraftLoaded(true);
    };

    loadWorkout();
    return () => {
      cancelled = true;
    };
  }, [isEditing, initialData]);

  // Auto-save draft only in create mode (and only after initial load)
  useEffect(() => {
    if (!isEditing && draftLoaded && auth.currentUser) {
      const saveDraft = async () => {
        try {
          const draft = { workoutData, exercises };

          await setDoc(
            doc(db, "users", auth.currentUser.uid),
            {
              workoutDraft: draft,
            },
            { merge: true } // prevents overwriting other user data
          );
        } catch (error) {
          console.error("Failed to save workout draft:", error);
        }
      };

      saveDraft();
    }
  }, [workoutData, exercises, isEditing, draftLoaded]);

  const canNext = () => {
    if (step === 0) return workoutData.name.trim().length > 0 && workoutData.type;
    if (step === 1) return exercises.length > 0;
    return true;
  };

  const navigate = (dir) => {
    if (animating) return;
    setDirection(dir);
    setAnimating(true);
    setTimeout(() => { setStep(s => s + dir); setAnimating(false); }, 220);
  };

  const handleSave = () => {
    const payload = { ...workoutData, exercises };
    onSave?.(payload);
  };

  if (!isLoadingWorkout) return null;

  return (
    <div className="create-workout-screen" style={S.root}>
      {/* Header */}
      <div className="create-workout-header" style={S.header}>
        <div className="create-workout-header-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h1 style={S.title}>
            {isEditing
              ? <><span style={{ color: "#f59e0b" }}>Edit</span> Workout</>
              : <>Create <span style={{ color: "#3b82f6" }}>Your</span> Workout</>
            }
          </h1>
          {onCancel && (
            <Button
              text="Cancel"
              onClick={onCancel}
              bg="#1c1c1c"
              color="#ef4444"
              border="1px solid #4a2626"
            />
          )}
        </div>
        {/* Progress bar — swap mock for your real <ProgressBar /> */}
        <div style={{ width: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ fontSize: 11, color: "#888", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
              {STEPS[step].label}
            </span>
            <span style={{ fontSize: 11, color: isEditing ? "#f59e0b" : "#3b82f6", fontWeight: 700 }}>
              {STEPS[step].progress}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={`Step ${step + 1} of ${STEP_COUNT}: ${STEPS[step].label}`}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={STEPS[step].progress}
            style={{ background: "#1f1f1f", borderRadius: 99, height: 3 }}
          >
            <div style={{
              background: isEditing
                ? "linear-gradient(90deg, #cd8f25ff, #c38f2eff)"
                : "linear-gradient(90deg, #3b82f6, #6366f1)",
              borderRadius: 99, height: 3,
              width: `${STEPS[step].progress}%`,
              transition: "width 0.4s cubic-bezier(0.4,0,0.2,1)"
            }} />
          </div>
        </div>
        {/* Step dots */}
        <div aria-hidden="true" style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 14 }}>
          {STEPS.map((_, i) => (
            <div key={i} style={{
              width: i === step ? 20 : 6, height: 6, borderRadius: 99,
              background: i === step
                ? (isEditing ? "#f59e0b" : "#3b82f6")
                : i < step ? "#6366f1" : "#2a2a2a",
              transition: "all 0.3s ease",
            }} />
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div ref={contentRef} className="create-workout-content" style={{
        ...S.scrollContent,
        opacity: animating ? 0 : 1,
        transform: animating ? `translateX(${direction * 24}px)` : "translateX(0)",
        transition: animating ? "none" : "opacity 0.2s ease, transform 0.2s ease",
      }}>
        {step === 0 && <StepNameType data={workoutData} onChange={setWorkoutData} />}
        {step === 1 && (
          <StepExercises
            exercises={exercises}
            onUpdate={setExercises}
            workoutType={workoutData.type}
          />
        )}
        {step === 2 && <StepReview data={workoutData} exercises={exercises} isEditing={isEditing} />}
      </div>

      {/* Bottom Nav */}
      <div className="create-workout-bottom-nav" style={S.bottomNav}>
        {step > 0
          ? <button type="button" onClick={() => navigate(-1)} style={S.backBtn}><Icon name="arrow-left" size={15} /> Back</button>
          : <div />
        }
        {step < STEP_COUNT - 1 ? (
          <button type="button" onClick={() => canNext() && navigate(1)} disabled={!canNext()}
            style={{ ...S.nextBtn, opacity: canNext() ? 1 : 0.35, background: isEditing ? "linear-gradient(135deg, #bb8323ff, #c08320ff)" : "linear-gradient(135deg, #3b82f6, #6366f1)" }}>
            Next <Icon name="arrow-right" size={15} />
          </button>
        ) : (
          <button type="button" onClick={handleSave} style={{
            ...S.saveBtn,
            background: isEditing
              ? "linear-gradient(135deg, #bb8323ff, #c08320ff)"
              : "linear-gradient(135deg, #3b82f6, #6366f1)",
          }}>
            {isEditing ? "Save Changes" : "Save Workout"} <Icon name="check" size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

// --- Styles ---
const S = {
  root: {
    display: "flex", flexDirection: "column",
    alignItems: "center",
    height: "100dvh", minHeight: "100svh", width: "100%",
    background: "#0f0f0f", color: "#f0f0f0",
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    margin: 0, padding: 0, overflow: "hidden",
    position: "fixed", inset: 0, zIndex: 999,
    overscrollBehavior: "none",
  },
  header: {
    width: "100%", maxWidth: 820, boxSizing: "border-box",
    padding: "calc(52px + env(safe-area-inset-top)) 20px 16px",
    background: "#0f0f0f",
    borderBottom: "1px solid #1a1a1a",
    flexShrink: 0,
  },
  scrollContent: {
    flex: 1,
    minHeight: 0,
    width: "100%", maxWidth: 820,
    overflowX: "hidden",
    overflowY: "auto",
    padding: "20px 20px 24px",
    boxSizing: "border-box",
    overscrollBehaviorY: "contain",
    WebkitOverflowScrolling: "touch",
    touchAction: "pan-y",
  },
  title: { fontSize: 28, fontWeight: 800, margin: 0, letterSpacing: "-0.02em", color: "#fff" },
  label: { fontSize: 11, fontWeight: 700, color: "#666", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: 10 },
  input: {
    width: "100%", background: "#161616", border: "1.5px solid #2a2a2a",
    borderRadius: 10, color: "#f0f0f0", fontSize: 15, padding: "13px 14px",
    outline: "none", boxSizing: "border-box", fontFamily: "inherit", transition: "border-color 0.15s ease",
  },
  card: { background: "#161616", borderRadius: 12, padding: "16px", border: "1px solid #222" },
  iconBtn: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, background: "none", border: "none", color: "#777", cursor: "pointer", fontSize: 12, padding: 0, borderRadius: 8 },
  addExerciseBtn: {
    width: "100%", padding: "14px", background: "transparent",
    border: "1.5px dashed #2a2a2a", borderRadius: 12,
    color: "#3b82f6", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: "0.02em",
  },
  primaryBtn: {
    padding: "13px 20px", background: "#3b82f6", border: "none", borderRadius: 10,
    color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "inherit",
  },
  ghostBtn: {
    padding: "13px 14px", background: "#1a1a1a", border: "1px solid #2a2a2a",
    borderRadius: 10, color: "#888", fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
  },
  badge: {
    padding: "4px 10px", background: "rgba(59,130,246,0.1)", color: "#3b82f6",
    border: "1px solid rgba(59,130,246,0.2)", borderRadius: 99, fontSize: 12, fontWeight: 600,
  },
  statChip: { fontSize: 12, color: "#666", fontWeight: 600 },
  bottomNav: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    width: "100%", maxWidth: 820, boxSizing: "border-box",
    padding: "16px 20px calc(32px + env(safe-area-inset-bottom))", borderTop: "1px solid #1a1a1a",
    background: "#0f0f0f", flexShrink: 0, gap: 12,
  },
  backBtn: {
    padding: "13px 20px", background: "#161616", border: "1px solid #2a2a2a",
    borderRadius: 12, color: "#aaa", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
  },
  nextBtn: {
    padding: "13px 28px", background: "linear-gradient(135deg, #2b63bdff, #1d4c97ff)",
    border: "none", borderRadius: 12, color: "#fff", fontSize: 15, fontWeight: 800,
    cursor: "pointer", letterSpacing: "-0.01em", fontFamily: "inherit", transition: "opacity 0.2s ease",
  },
  saveBtn: {
    flex: 1, padding: "15px 28px", border: "none", borderRadius: 12,
    color: "#fff", fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", letterSpacing: "-0.01em",
  },

};
