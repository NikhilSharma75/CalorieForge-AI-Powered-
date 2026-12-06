import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../api/client";
import { getToken } from "../utils/auth";
import { FaFire, FaArrowLeft, FaBrain, FaDumbbell, FaClock, FaSave, FaSync, FaShare, FaCheckCircle, FaSpinner, FaAward, FaBolt, FaMedal, FaStar } from "react-icons/fa";
import Popup from "../components/Popup";
import ConfirmModal from "../components/ConfirmModal";
import SavePlanModal from "../components/SavePlanModal"; // ← add this

const AIWorkoutPlan = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState(0);
  const [selectedDay, setSelectedDay] = useState(0);
  
  // Popup states
  const [popup, setPopup] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Save plan modal state  ← add these three lines
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [defaultSaveTitle, setDefaultSaveTitle] = useState("");
  
  // Form state
  const [formData, setFormData] = useState({
    duration: 28,
    workoutDays: 4,
    workoutDuration: 45,
    fitnessLevel: "intermediate",
    goal: "fat-loss",
    equipment: "basic",
    focusArea: "full-body",
    injuries: "",
    preferredWorkoutType: "mixed",
    priorityMuscles: "",
    surgeryRecovery: false
  });
  
  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [workoutError, setWorkoutError] = useState(false);


  const showPopup = (type, message) => {
    setPopup({ type, message });
    setTimeout(() => setPopup(null), 3000);
  };

  useEffect(() => {
    if (location.state?.savedPlan) {
      setWorkoutPlan(location.state.savedPlan);
      setGenerated(true);
      showPopup('success', 'Loaded saved workout plan successfully!');
    }
  }, [location]);

  const generatePlan = async () => {
    setLoading(true);
    setWorkoutError(false);
    try {
      const response = await api.post("/api/ai/workout/generate", {
        duration: formData.duration,
        workoutDays: formData.workoutDays,
        workoutDuration: formData.workoutDuration,
        fitnessLevel: formData.fitnessLevel,
        goal: formData.goal,
        equipment: formData.equipment,
        focusArea: formData.focusArea,
        injuries: formData.injuries,
        preferredWorkoutType: formData.preferredWorkoutType,
        priorityMuscles: formData.priorityMuscles,
        surgeryRecovery: formData.surgeryRecovery
      }, {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success && response.data.data) {
        const plan = response.data.data;
        
        if (!plan.weeklySchedule || plan.weeklySchedule.length === 0) {
          plan.weeklySchedule = [{ week: 1, days: [] }];
        }
        if (!plan.summary) {
          plan.summary = {
            workoutDaysPerWeek: formData.workoutDays,
            workoutDuration: formData.workoutDuration,
            estimatedCaloriesPerSession: 350,
            difficulty: formData.fitnessLevel,
            goal: formData.goal
          };
        }
        if (!plan.tips) plan.tips = ["Stay hydrated", "Proper form", "Get enough sleep"];
        if (!plan.warmupRoutine) plan.warmupRoutine = { duration: "5 min", exercises: ["Jumping jacks", "Arm circles"] };
        if (!plan.cooldownRoutine) plan.cooldownRoutine = { duration: "5 min", exercises: ["Hamstring stretch", "Quad stretch"] };
        
        setWorkoutPlan(plan);
        setGenerated(true);
        showPopup('success', 'Workout plan generated successfully!');
      } else {
        showPopup('error', response.data.message || "Failed to generate workout plan");
        setWorkoutError(true);
      }
    } catch (err) {
      console.error("Generation error:", err);
      showPopup('error', err.response?.data?.message || "Failed to generate workout plan. Please try again.");
      setWorkoutError(true);
    } finally {
      setLoading(false);
    }
  };

  // Opens the custom save modal instead of browser prompt()
  const savePlan = () => {
    setDefaultSaveTitle(`Workout Plan - ${new Date().toLocaleDateString()}`);
    setShowSaveModal(true);
  };

  // Called by SavePlanModal when user clicks Save
  const handleSaveConfirm = async (title, notes) => {
    try {
      const response = await api.post("/api/ai/workout/save", {
        plan: workoutPlan,
        title,
        notes
      }, {
        headers: { "x-auth-token": getToken() }
      });

      if (response.data.success) {
        setShowSaveModal(false);
        showPopup('success', 'Plan saved successfully! View it in Saved Plans.');
      } else {
        showPopup('error', response.data.message || "Failed to save plan");
      }
    } catch (err) {
      showPopup('error', err.response?.data?.message || "Failed to save plan");
    }
  };

  const confirmReset = () => {
    setShowConfirmModal(true);
  };

  const handleReset = () => {
    setGenerated(false);
    setWorkoutPlan(null);
    setSelectedWeek(0);
    setSelectedDay(0);
    setWorkoutError(false);
    showPopup('info', 'Form has been reset. You can generate a new plan.');
    setShowConfirmModal(false);
  };

  const getGoalIcon = () => {
    const icons = { "fat-loss": "🔥", "muscle-gain": "💪", "endurance": "🏃", "toning": "✨" };
    return icons[formData.goal] || "💪";
  };

  const getLevelIcon = () => {
    const icons = { "beginner": "🌱", "intermediate": "🚀", "advanced": "🏆" };
    return icons[formData.fitnessLevel] || "🚀";
  };

  const getEquipmentIcon = () => {
    const icons = { "none": "🏠", "basic": "🎒", "home": "🏡", "full": "🏋️" };
    return icons[formData.equipment] || "🎒";
  };

  const currentWeek = workoutPlan?.weeklySchedule?.[selectedWeek];
  const currentDay  = currentWeek?.days?.[selectedDay];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      
      {/* Popup Notification */}
      {popup && (
        <Popup 
          type={popup.type} 
          message={popup.message} 
          onClose={() => setPopup(null)}
        />
      )}

      {/* Confirm Reset Modal */}
      <ConfirmModal
        isOpen={showConfirmModal}
        onClose={() => { setShowConfirmModal(false); }}
        onConfirm={handleReset}
        title="Reset Form"
        message="Are you sure you want to reset? All your selected preferences will be cleared and you'll need to generate a new plan."
        confirmText="Yes, Reset"
        cancelText="Cancel"
        type="warning"
      />

      {/* Save Plan Modal */}
      <SavePlanModal
        isOpen={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        onSave={handleSaveConfirm}
        defaultTitle={defaultSaveTitle}
      />

      {/* HEADER */}
      <div className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate("/dashboard")}
                className="flex items-center gap-2 text-gray-600 hover:text-orange-500 transition"
              >
                <FaArrowLeft /> Back
              </button>
              <div className="flex items-center gap-2 cursor-pointer">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center">
                  <FaFire className="text-orange-500 text-2xl" />
                </div>
                <h1 className="text-xl font-bold">
                  <span className="text-gray-900">AI</span>
                  <span className="text-green-600">Workout</span>
                </h1>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => navigate("/saved-plans")}
                className="flex items-center gap-2 bg-purple-500 text-white px-3 py-1.5 rounded-xl hover:bg-purple-600 transition text-sm"
              >
                <FaStar /> Saved Plans
              </button>
              
              {generated && (
                <>
                  <button 
                    onClick={savePlan}
                    className="flex items-center gap-2 bg-green-500 text-white px-3 py-1.5 rounded-xl hover:bg-green-600 transition text-sm"
                  >
                    <FaSave /> Save Plan
                  </button>
                  <button 
                    onClick={confirmReset}
                    className="flex items-center gap-2 bg-gray-500 text-white px-3 py-1.5 rounded-xl hover:bg-gray-600 transition text-sm"
                  >
                    <FaSync /> New Plan
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {!generated ? (
          // INPUT FORM
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-green-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <FaDumbbell className="text-white text-3xl" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800">Generate Your AI Workout Plan</h2>
              <p className="text-gray-500 mt-2">Get a personalized workout routine tailored to your goals</p>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Fitness Level</label>
                  <div className="flex gap-2">
                    {["beginner", "intermediate", "advanced"].map(level => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setFormData({...formData, fitnessLevel: level})}
                        className={`flex-1 py-2 rounded-xl font-semibold capitalize transition ${
                          formData.fitnessLevel === level
                            ? "bg-orange-500 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {level === "beginner" ? "🌱 Beginner" : level === "intermediate" ? "🚀 Intermediate" : "🏆 Advanced"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Workout Goal</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: "fat-loss",    label: "🔥 Fat Loss"    },
                      { value: "muscle-gain", label: "💪 Muscle Gain" },
                      { value: "endurance",   label: "🏃 Endurance"   },
                      { value: "toning",      label: "✨ Toning"      }
                    ].map(goal => (
                      <button
                        key={goal.value}
                        type="button"
                        onClick={() => setFormData({...formData, goal: goal.value})}
                        className={`py-2 rounded-xl font-semibold transition ${
                          formData.goal === goal.value
                            ? "bg-green-500 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {goal.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Workout Days Per Week</label>
                  <div className="flex gap-2">
                    {[3, 4, 5, 6].map(days => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setFormData({...formData, workoutDays: days})}
                        className={`flex-1 py-2 rounded-xl font-semibold transition ${
                          formData.workoutDays === days
                            ? "bg-orange-500 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {days} Days
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Session Duration (min)</label>
                  <div className="flex gap-2">
                    {[30, 45, 60, 90].map(mins => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setFormData({...formData, workoutDuration: mins})}
                        className={`flex-1 py-2 rounded-xl font-semibold transition ${
                          formData.workoutDuration === mins
                            ? "bg-green-500 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {mins} min
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Available Equipment</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: "none",  label: "🏠 No Equipment"    },
                      { value: "basic", label: "🎒 Basic (Dumbbells)" },
                      { value: "home",  label: "🏡 Home Gym"         },
                      { value: "full",  label: "🏋️ Full Gym"         }
                    ].map(equip => (
                      <button
                        key={equip.value}
                        type="button"
                        onClick={() => setFormData({...formData, equipment: equip.value})}
                        className={`py-2 rounded-xl text-sm transition ${
                          formData.equipment === equip.value
                            ? "bg-orange-500 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {equip.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Focus Area</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: "full-body", label: "🎯 Full Body"  },
                      { value: "upper",     label: "💪 Upper Body" },
                      { value: "lower",     label: "🦵 Lower Body" },
                      { value: "core",      label: "🔥 Core Focus" }
                    ].map(focus => (
                      <button
                        key={focus.value}
                        type="button"
                        onClick={() => setFormData({...formData, focusArea: focus.value})}
                        className={`py-2 rounded-xl text-sm transition ${
                          formData.focusArea === focus.value
                            ? "bg-green-500 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {focus.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-gray-600 text-sm font-medium mb-1">Priority Muscles (Optional)</label>
                  <input
                    type="text"
                    value={formData.priorityMuscles}
                    onChange={(e) => setFormData({...formData, priorityMuscles: e.target.value})}
                    placeholder="e.g., legs, chest, back (comma separated)"
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                  />
                  <p className="text-xs text-gray-400 mt-1">These muscles will get more exercises in your plan</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-gray-600 text-sm font-medium mb-1">Workout Type Preference</label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: "mixed",    label: "🎯 Mixed"    },
                      { value: "strength", label: "💪 Strength" },
                      { value: "cardio",   label: "🏃 Cardio"   },
                      { value: "hiit",     label: "⚡ HIIT"     },
                      { value: "yoga",     label: "🧘 Yoga"     }
                    ].map(type => (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => setFormData({...formData, preferredWorkoutType: type.value})}
                        className={`px-4 py-2 rounded-full text-sm transition ${
                          formData.preferredWorkoutType === type.value
                            ? "bg-orange-500 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-gray-600 text-sm font-medium mb-1">Injuries / Restrictions (Optional)</label>
                  <textarea
                    value={formData.injuries}
                    onChange={(e) => setFormData({...formData, injuries: e.target.value})}
                    placeholder="e.g., Lower back pain, Knee issues, Shoulder injury"
                    rows="2"
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 resize-none"
                  />
                  <p className="text-xs text-gray-400 mt-1">AI will suggest alternative exercises based on this</p>
                </div>

                <div className="md:col-span-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.surgeryRecovery}
                      onChange={(e) => setFormData({...formData, surgeryRecovery: e.target.checked})}
                      className="w-4 h-4 text-orange-500 rounded"
                    />
                    <span className="text-sm text-gray-600">I am recovering from surgery (rehabilitation focus)</span>
                  </label>
                </div>
              </div>

              <button
                onClick={generatePlan}
                disabled={loading}
                className="w-full mt-8 bg-gradient-to-r from-orange-500 to-orange-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? <FaSpinner className="animate-spin" /> : <FaBrain />}
                {loading ? "Generating Your Workout Plan..." : "Generate AI Workout Plan"}
              </button>
            </div>
          </div>

        ) : workoutError ? (
          <div className="text-center py-12">
            <div className="text-red-500 text-6xl mb-4">⚠️</div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">Generation Failed</h3>
            <p className="text-gray-500">The AI service is currently busy. Please try again.</p>
            <button
              onClick={handleReset}
              className="mt-4 bg-orange-500 text-white px-6 py-2 rounded-xl hover:bg-orange-600"
            >
              Try Again
            </button>
          </div>

        ) : workoutPlan ? (
          <div>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-2xl p-4 shadow-lg text-center">
                <p className="text-gray-500 text-sm">Weekly Workouts</p>
                <p className="text-2xl font-bold text-orange-500">{workoutPlan.summary?.workoutDaysPerWeek || formData.workoutDays}</p>
                <p className="text-xs text-gray-400">Days per week</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-lg text-center">
                <p className="text-gray-500 text-sm">Session Duration</p>
                <p className="text-2xl font-bold text-green-500">{workoutPlan.summary?.workoutDuration || formData.workoutDuration} min</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-lg text-center">
                <p className="text-gray-500 text-sm">Calories/Session</p>
                <p className="text-2xl font-bold text-blue-500">~{workoutPlan.summary?.estimatedCaloriesPerSession || 350}</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-lg text-center">
                <p className="text-gray-500 text-sm">Difficulty</p>
                <p className="text-2xl font-bold text-purple-500 capitalize">{workoutPlan.summary?.difficulty || formData.fitnessLevel}</p>
              </div>
            </div>

            {/* Goal Banner */}
            <div className="bg-gradient-to-r from-orange-50 to-green-50 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{getGoalIcon()}</span>
                <div>
                  <p className="text-sm text-gray-500">Plan tailored for</p>
                  <p className="font-bold text-gray-800 capitalize">{workoutPlan.summary?.goal?.replace('-', ' ') || formData.goal}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xl">{getLevelIcon()}</span>
                <div>
                  <p className="text-sm text-gray-500">Fitness Level</p>
                  <p className="font-bold text-gray-800 capitalize">{workoutPlan.summary?.difficulty || formData.fitnessLevel}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xl">{getEquipmentIcon()}</span>
                <div>
                  <p className="text-sm text-gray-500">Equipment</p>
                  <p className="font-bold text-gray-800 capitalize">{workoutPlan.summary?.equipment || formData.equipment}</p>
                </div>
              </div>
            </div>

            {workoutPlan.weeklySchedule?.length > 0 && workoutPlan.weeklySchedule[0].days?.length > 0 ? (
              <>
                {/* Week Selector */}
                {workoutPlan.weeklySchedule.length > 1 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {workoutPlan.weeklySchedule.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => { setSelectedWeek(idx); setSelectedDay(0); }}
                        className={`px-4 py-2 rounded-xl font-semibold transition ${
                          selectedWeek === idx ? "bg-orange-500 text-white shadow-md" : "bg-white text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        Week {idx + 1}
                      </button>
                    ))}
                  </div>
                )}

                {/* Day Selector */}
                {currentWeek?.days?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-6">
                    {currentWeek.days.map((day, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedDay(idx)}
                        className={`px-4 py-2 rounded-xl font-semibold transition ${
                          selectedDay === idx ? "bg-green-500 text-white shadow-md" : "bg-white text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {day.day || `Day ${idx + 1}`}
                      </button>
                    ))}
                  </div>
                )}

                {/* Selected Day Workout */}
                {currentDay && (
                  <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-6">
                    <div className="bg-gradient-to-r from-green-500 to-green-600 px-5 py-3">
                      <div className="flex justify-between items-center flex-wrap gap-2">
                        <h3 className="text-white font-semibold text-lg">
                          {currentDay.day}: {currentDay.focus || "Workout"}
                        </h3>
                        <div className="flex items-center gap-2 text-white text-sm">
                          <FaClock /> {currentDay.totalTime || formData.workoutDuration} min
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-5">
                      {currentDay.warmup?.length > 0 && (
                        <div className="mb-4 p-3 bg-orange-50 rounded-xl">
                          <h4 className="font-semibold text-orange-600 mb-2">🔥 Warmup</h4>
                          <div className="flex flex-wrap gap-2">
                            {currentDay.warmup.map((ex, idx) => (
                              <span key={idx} className="text-sm text-gray-600">• {ex}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {currentDay.exercises?.length > 0 ? (
                        <div className="space-y-3">
                          {currentDay.exercises.map((exercise, idx) => (
                            <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-100">
                              <div className="flex-1">
                                <p className="font-semibold text-gray-800">{exercise.name}</p>
                                <p className="text-sm text-gray-500">{exercise.sets} sets × {exercise.reps} reps</p>
                                {exercise.notes && <p className="text-xs text-gray-400 mt-1">💡 {exercise.notes}</p>}
                              </div>
                              <p className="text-sm text-gray-400 ml-2">Rest: {exercise.rest}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-400">
                          <FaDumbbell className="text-4xl mx-auto mb-2 opacity-50" />
                          <p>No exercises available for this day</p>
                        </div>
                      )}
                      
                      {currentDay.cooldown?.length > 0 && (
                        <div className="mt-4 p-3 bg-green-50 rounded-xl">
                          <h4 className="font-semibold text-green-600 mb-2">🧘 Cooldown</h4>
                          <div className="flex flex-wrap gap-2">
                            {currentDay.cooldown.map((ex, idx) => (
                              <span key={idx} className="text-sm text-gray-600">• {ex}</span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-yellow-50 rounded-2xl p-8 text-center">
                <FaDumbbell className="text-4xl text-yellow-500 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Workout data is being processed</h3>
                <p className="text-gray-500">The AI is generating your workout plan. This may take a moment.</p>
                <button
                  onClick={generatePlan}
                  className="mt-4 bg-orange-500 text-white px-6 py-2 rounded-xl hover:bg-orange-600"
                >
                  Regenerate Plan
                </button>
              </div>
            )}

            {/* Warmup & Cooldown Routines */}
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              {workoutPlan.warmupRoutine && (
                <div className="bg-orange-50 rounded-2xl p-5">
                  <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                    <FaBolt className="text-orange-500" /> General Warmup
                  </h3>
                  <p className="text-sm text-gray-500 mb-2">Duration: {workoutPlan.warmupRoutine.duration}</p>
                  <ul className="space-y-1">
                    {workoutPlan.warmupRoutine.exercises?.map((ex, idx) => (
                      <li key={idx} className="text-sm text-gray-600">• {ex}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {workoutPlan.cooldownRoutine && (
                <div className="bg-green-50 rounded-2xl p-5">
                  <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                    <FaMedal className="text-green-500" /> General Cooldown
                  </h3>
                  <p className="text-sm text-gray-500 mb-2">Duration: {workoutPlan.cooldownRoutine.duration}</p>
                  <ul className="space-y-1">
                    {workoutPlan.cooldownRoutine.exercises?.map((ex, idx) => (
                      <li key={idx} className="text-sm text-gray-600">• {ex}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Tips */}
            {workoutPlan.tips?.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-5">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <FaAward className="text-yellow-500" /> Pro Tips for Success
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {workoutPlan.tips.map((tip, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-gray-600 text-sm">
                      <FaCheckCircle className="text-green-500 text-xs flex-shrink-0" />
                      <span>{tip}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 mt-6 justify-end">
              <button 
                onClick={savePlan}
                className="flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-xl hover:bg-green-600 transition"
              >
                <FaSave /> Save to My Plans
              </button>
              <button className="flex items-center gap-2 border border-gray-300 text-gray-600 px-4 py-2 rounded-xl hover:bg-gray-50 transition">
                <FaShare /> Share Plan
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AIWorkoutPlan;