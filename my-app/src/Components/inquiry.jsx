import ProgressBar from "./progressBar";
import { useState } from "react"
import Button from "./btn";
import { db, auth } from "../firebase"
import { doc, setDoc } from "firebase/firestore";
import Icon from "./icon";
import { useAppContext } from "../context/AppContext";

const user = auth.currentUser;

const formQuestion = [
  {
    step: 0,
    question: "What shall we call you?",
    type: "text",
  },
  {
    step: 1,
    question: "Age Range?",
    type: "select",
    options: [
      { id: "18-24", name: "18-24" },
      { id: "25-34", name: "25-34" },
      { id: "35-44", name: "35-44" },
      { id: "45-54", name: "45-54" },
      { id: "55+", name: "55+" },
    ],
  },
  {
    step: 2,
    question: "Height and Weight",
    unit: "cm",
  },
  {
    step: 3,
    question: "What's your primary fitness goal?",
    type: "select",
    options: [
      { id: "lose-fat", name: "Lose Fat", image: "flame" },
      { id: "build-muscle", name: "Build Muscle", imageSrc: "build-muscle-png.png", imageScale: 2 },
      { id: "gain-strength", name: "Gain Strength", image: "barbell" },
      { id: "improve-endurance", name: "Improve Endurance", image: "runner" },
      { id: "general-health", name: "General Health", image: "medical" },
    ],
  },
  {
    step: 4,
    question: "How would you describe your experience/level?",
    type: "select",
    options: [
      { id: "beginner", name: "Beginner", image: "baby" },
      { id: "intermediate", name: "Intermediate", image: "adult" },
      { id: "advanced", name: "Advanced", image: "bearded" },
    ],
  },
  {
    step: 5,
    question: "How many days per week do you usually work out?",
    type: "select",
    options: [

      { id: "1", name: "1 Day" },
      { id: "2", name: "2 Days" },
      { id: "3", name: "3 Days" },
      { id: "4", name: "4 Days" },
      { id: "5", name: "5 Days" },
      { id: "6", name: "6 Days" },
      { id: "7", name: "7 Days" },
    ],
  },
  {
    step: 6,
    question: "Where do you usually train?",
    type: "select",
    options: [
      { id: "gym", name: "Commercial Gym", image: "building" },
      { id: "home", name: "Home Gym", image: "home" },
      { id: "both", name: "Both", image: "barbell" },
      { id: "outdoors", name: "Outdoors", image: "tree" },
    ],
  },
  {
    step: 7,
    question: "What equipment do you have access to?",
    type: "multiselect",
    options: [
      { id: "barbell", name: "Barbell", image: "barbell" },
      { id: "dumbbells", name: "Dumbbells", imageSrc: "dumbell-svg.png", imageScale: 1.8 },
      { id: "machines", name: "Machines", image: "settings" },
      { id: "cable", name: "Cable Machine", image: "link" },
      { id: "pullup", name: "Pull-up Bar", image: "pullup" },
      { id: "bands", name: "Resistance Bands", image: "band" },
      { id: "kettlebell", name: "Kettlebells", image: "kettlebell" },
      { id: "bodyweight", name: "Bodyweight", image: "body" }
    ],
  },
  {
    step: 8,
    question: "What muscle groups do you prioritize?",
    type: "multiselect",
    options: [
      { id: "chest", name: "Chest", imageSrc: "muscle-png.png" },
      { id: "back", name: "Back", imageSrc: "back-png.png" },
      { id: "shoulders", name: "Shoulders", imageSrc: "shoulder-transparent.png" },
      { id: "arms", name: "Arms", imageSrc: "bicep-transparent.png" },
      { id: "legs", name: "Legs", imageSrc: "legs-png.png" },
      { id: "core", name: "Core", imageSrc: "abs-png.png" },
    ],
  },
  {
    step: 9,
    question: "When do you plan to meet your goals by?",
    type: "textarea",
  },
];


function OptionCards({ options, selected, setSelected }) {

  function toggleOption(id) {
    if (selected.includes(id)) {
      setSelected(selected.filter(item => item !== id));
    } else {
      setSelected([...selected, id]);
    }
  }

  return (
    <div className="option-grid">
      {options.map((option) => (
        <button
          type="button"
          key={option.id}
          className={`option-card ${selected.includes(option.id) ? "selected" : ""
            }`}
          aria-pressed={selected.includes(option.id)}
          onClick={() => toggleOption(option.id)}
        >
          <div className={`option-image${option.imageSrc ? " option-image--png" : ""}`}>
            {option.imageSrc ? (
              <img
                src={`${import.meta.env.BASE_URL}${option.imageSrc}`}
                alt=""
                aria-hidden="true"
                style={{ "--image-scale": option.imageScale || 1 }}
              />
            ) : (
              <Icon name={option.image} size={42} />
            )}
          </div>

          <p>{option.name}</p>
        </button>
      ))}
    </div>
  );
}

export default function Inquiry() {
  const { setIsRegistering, setInquiryData } = useAppContext();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    // These options are visibly selected when the inquiry opens, so keep them
    // in the submitted data as well.
    fitnessGoal: ["lose-fat", "general-health"],
    experienceLevel: ["beginner"],
    trainingLocation: ["gym", "home"],
    equipment: ["dumbbells", "barbell", "bodyweight"],
  });



  const getFieldKey = () => {
    switch (step) {
      case 0: return "name";
      case 1: return "ageRange";
      case 2: return "height";
      case 3: return "fitnessGoal";
      case 4: return "experienceLevel";
      case 5: return "workoutDaysPerWeek";
      case 6: return "trainingLocation";
      case 7: return "equipment";
      case 8: return "priorityMuscles";
      case 9: return "goal";
      default: return "";
    }
  };

  const handleChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleHeightWeightChange = (field, value) => {
    // Keep the controlled value numeric while still allowing the user to
    // clear the field or type a decimal one character at a time.
    const numericPattern = /^\d*(\.\d{0,1})?$/;
    if (value !== "" && !numericPattern.test(value)) return;

    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleMultiSelect = (option) => {
    const key = getFieldKey();
    const current = formData[key] || [];
    const updated = current.includes(option)
      ? current.filter(item => item !== option)
      : [...current, option];
    handleChange(key, updated);
  };

  const isFilled = (value) => {
    if (Array.isArray(value)) return value.length > 0;
    return typeof value === "string"
      ? value.trim().length > 0
      : value !== undefined && value !== null;
  };

  const isStepComplete = () => {
    if (step === 2) {
      // Height and weight are a single step, so both inputs are required and
      // must be realistic positive measurements before continuing.
      const height = Number(formData.height);
      const weight = Number(formData.weight);
      return (
        Number.isFinite(height) && height >= 50 && height <= 300 &&
        Number.isFinite(weight) && weight > 0 && weight <= 999
      );
    }

    return isFilled(formData[getFieldKey()]);
  };

  const handleNext = () => {
    if (!isStepComplete()) return;
    setStep((currentStep) => currentStep + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isStepComplete()) return;

    try {
      if (auth.currentUser) {
        await setDoc(
          doc(db, "users", auth.currentUser.uid),
          {
            inquiryData: formData
          },
          { merge: true }
        );
      } else {
        // Keep guest inquiry data separate from signed-in account data.
        localStorage.setItem("guestInquiryData", JSON.stringify(formData));
      }

      setInquiryData(formData);
      setIsRegistering(true);
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };

  return (
    <>

      <main className="container p-5 col-sm-8 col-md-5 col-lg-5 text-center inquiry-page">
        <h1 className="inquiry-heading">Let&apos;s get you <span style={{ color: "#3592f5ff" }}>started</span>.</h1>
        <div className="logo text-center">
          <img style={{ width: '100px', height: '100px', margin: '0 auto' }} src={`${import.meta.env.BASE_URL}app-logo-transparent.png`} alt="Logo"></img>
        </div>
        <ProgressBar text={`Step ${step + 1} of ${formQuestion.length}`} bg="#007bff" value={Math.floor(((step + 1) / formQuestion.length) * 100)} />
        <div className="question-container py-5">

          <h2 className="mb-5 inquiry-question">{formQuestion[step].question}</h2>

          {step === 0 && (
            <input
              type="text"
              className="form-control"
              aria-label="Your name"
              value={formData.name || ""}
              onChange={(e) => handleChange("name", e.target.value)}
            />
          )}

          {step === 1 && (
            <select
              className="form-select inquiry-select"
              aria-label="Age range"
              value={Array.isArray(formData.ageRange) ? formData.ageRange[0] || "" : formData.ageRange || ""}
              onChange={(event) => handleChange("ageRange", event.target.value)}
            >
              <option value="" disabled>Select your age range</option>
              {formQuestion[step].options.map((option) => (
                <option key={option.id} value={option.id}>{option.name}</option>
              ))}
            </select>
          )}

          {step === 2 && (
            <div className="d-flex flex-column gap-3" >
              <input
                type="number"
                className="form-control"
                aria-label="Height in centimeters"
                placeholder="Height (cm)"
                inputMode="decimal"
                min="50"
                max="300"
                step="0.1"
                value={formData.height || ""}
                onChange={(e) => handleHeightWeightChange("height", e.target.value)}
              />
              <input
                type="number"
                className="form-control"
                aria-label="Weight in pounds"
                placeholder="Weight (lbs)"
                inputMode="decimal"
                min="1"
                max="999"
                step="0.1"
                value={formData.weight || ""}
                onChange={(e) => handleHeightWeightChange("weight", e.target.value)}
              />
            </div>
          )}

          {step === 3 && (
            <OptionCards
              options={formQuestion[step].options}
              selected={formData.fitnessGoal || ["lose-fat", "general-health"]}
              setSelected={(values) => handleChange("fitnessGoal", values)}
            />
          )}

          {step === 4 && (
            <OptionCards
              options={formQuestion[step].options}
              selected={formData.experienceLevel || ["beginner"]}
              setSelected={(values) => handleChange("experienceLevel", values)}
            />
          )}

          {step === 5 && (
            <select
              className="form-select inquiry-select"
              aria-label="Workout days per week"
              value={Array.isArray(formData.workoutDaysPerWeek) ? formData.workoutDaysPerWeek[0] || "" : formData.workoutDaysPerWeek || ""}
              onChange={(event) => handleChange("workoutDaysPerWeek", event.target.value)}
            >
              <option value="" disabled>Select days per week</option>
              {formQuestion[step].options.map((option) => (
                <option key={option.id} value={option.id}>{option.name}</option>
              ))}
            </select>
          )}

          {step === 6 && (
            <OptionCards
              options={formQuestion[step].options}
              selected={formData.trainingLocation || ["gym", "home"]}
              setSelected={(values) => handleChange("trainingLocation", values)}
            />
          )}

          {step === 7 && (

            <OptionCards
              options={formQuestion[step].options}
              selected={formData.equipment || ["dumbbells", "barbell", "bodyweight"]}
              setSelected={(values) => handleChange("equipment", values)}
            />
          )}

          {step === 8 && (
            <OptionCards
              options={formQuestion[step].options}
              selected={formData.priorityMuscles || []}
              setSelected={(values) => handleChange("priorityMuscles", values)}
            />
          )}

          {step === 9 && (
            <textarea
              className="form-control"
              rows="5"
              placeholder="Enter your target date or timeframe..."
              value={formData.goal || ""}
              onChange={(e) => handleChange("goal", e.target.value)}
            />
          )}
        </div>

        <div className="inquiry-actions d-flex gap-5">
          <Button
            onClick={() => setStep(step - 1)}
            text={"Back"}
            bg="#282f36ff"
            isDisabled={step === 0}
          />
          <Button
            onClick={step === formQuestion.length - 1 ? handleSubmit : handleNext}
            text={step === formQuestion.length - 1 ? "Submit" : "Next"}
            isDisabled={!isStepComplete()}
          />
        </div>

      </main>
    </>
  );
}
