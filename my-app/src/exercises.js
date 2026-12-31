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
      "Upright Row", "Rear Delt Fly", "Reverse Pec Deck", "Face Pulls", "Y Raise",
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
      "Reverse Hyperextension", "B-Stance Hip Thrust"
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

// Flatten into {name, muscle} for quick lookup
export const ALL_EXERCISES = searchQuery.flatMap(({ muscle, keywords }) =>
  keywords.map(name => ({ name, muscle }))
);

export const normalizeExerciseSearch = (value = "") =>
  value
    .toLowerCase()
    .replace(/[\u2010-\u2015_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^face ?pulls?$/, "face pulls");


const musclesByName = new Map(ALL_EXERCISES.map(({ name, muscle }) =>
  [normalizeExerciseSearch(name), muscle]
));

export function exerciseMuscle(exercise) {
  return exercise?.muscle || musclesByName.get(normalizeExerciseSearch(exercise?.name || "")) || "";
}

export const isCardio = exercise => exercise?.kind === "cardio";

export function exerciseSummary(ex) {
  const metrics = isCardio(ex)
    ? [ex.minutes && `${ex.minutes} min`, ex.distance && `${ex.distance} ${ex.unit}`]
    : [ex.sets && `${ex.sets} sets`, ex.reps && `${ex.reps} reps`, ex.weight && `${ex.weight} lbs`];
  return metrics.filter(Boolean).join(" · ");
}
