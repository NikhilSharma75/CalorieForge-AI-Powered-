import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../api/client";
import { getToken } from "../utils/auth";
import { FaFire, FaArrowLeft, FaUtensils, FaClock, FaLeaf, FaSave, FaStar, FaSpinner, FaCheckCircle, FaExclamationTriangle, FaMagic, FaCalendarWeek, FaShoppingCart, FaLightbulb, FaChartLine, FaUserMd, FaAllergies, FaUtensilSpoon, FaRunning, FaBirthdayCake, FaVenusMars, FaCalculator } from "react-icons/fa";

const AIDietPlan = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeDay, setActiveDay] = useState(0);
  const [error, setError] = useState(null);
  
  // User profile data - fetched from backend
  const [userProfile, setUserProfile] = useState({
    height: "",
    weight: "",
    goal: "maintain",
    goalWeight: "",
    gender: "male"
  });
  
  // Diet Preferences - Age is here as input
  const [preferences, setPreferences] = useState({
    dietaryPreference: "non-vegetarian",
    mealsPerDay: 4,
    cuisinePreference: "no-preference",
    activityLevel: "moderate",
    allergies: [],
    dislikedFoods: [],
    cookingTime: "no-preference",
    proteinFocus: false,
    specialRequirements: "",
    timelineWeeks: 12,
    age: "" // Age input here
  });
  
  const [dietPlan, setDietPlan] = useState(null);
  const [dailySuggestions, setDailySuggestions] = useState(null);
  const [dailyTotals, setDailyTotals] = useState(null);

  useEffect(() => {
    if (location.state?.savedPlan) {
      setDietPlan(location.state.savedPlan);
      setGenerated(true);
    }
  }, [location]);

  // Fetch user profile only - no edit needed
  useEffect(() => {
    fetchUserProfile();
    fetchDailySuggestions();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const response = await api.get("/api/auth/me", {
        headers: { "x-auth-token": getToken() }
      });
      if (response.data.success) {
        const user = response.data.user;
        setUserProfile({
          height: user.height || "",
          weight: user.weight || "",
          goal: user.goal || "maintain",
          goalWeight: user.goalWeight || "",
          gender: user.gender || "male"
        });
        
        // Load saved preferences if any
        setPreferences(prev => ({
          ...prev,
          cuisinePreference: user.cuisinePreference || "no-preference",
          dietaryPreference: user.mealPreferences || "non-vegetarian",
          activityLevel: user.lifestyle || "moderate",
          allergies: user.allergies || [],
          dislikedFoods: user.dislikedFoods || [],
          cookingTime: user.cookingTime || "no-preference",
          proteinFocus: user.proteinFocus || false,
          specialRequirements: user.specialRequirements || ""
        }));
      }
    } catch (err) {
      console.error("Failed to fetch profile");
    }
  };

  const fetchDailySuggestions = async () => {
    try {
      const response = await api.get("/api/ai/diet/daily-suggestions", {
        headers: { "x-auth-token": getToken() }
      });
      if (response.data.success) {
        setDailySuggestions(response.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch suggestions");
    }
  };

  const handlePreferenceChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === "checkbox") {
      setPreferences({ ...preferences, [name]: checked });
    } else {
      setPreferences({ ...preferences, [name]: value });
    }
  };

  const handleAllergyToggle = (allergy) => {
    const currentAllergies = preferences.allergies || [];
    if (currentAllergies.includes(allergy)) {
      setPreferences({
        ...preferences,
        allergies: currentAllergies.filter(a => a !== allergy)
      });
    } else {
      setPreferences({
        ...preferences,
        allergies: [...currentAllergies, allergy]
      });
    }
  };

  
  // FIXED: Properly transform backend response to frontend format
  const transformBackendResponse = (backendData) => {
    console.log('Transforming backend data:', backendData);
    
    // The backend now returns mealPlan directly as an array of days
    // Each day has: day, meals[], dailyTotals
    const mealPlan = backendData.mealPlan || [];
    
    // Extract daily totals for each day
    const totals = mealPlan.map(day => day.dailyTotals || null);
    setDailyTotals(totals);
    
    return {
      summary: {
        dailyCalories: backendData.summary?.dailyCalories || backendData.macro_goals?.calories,
        protein: backendData.summary?.protein || backendData.macro_goals?.protein?.grams,
        carbs: backendData.summary?.carbs || backendData.macro_goals?.carbs?.grams,
        fat: backendData.summary?.fat || backendData.macro_goals?.fats?.grams,
        weightLossMessage: backendData.summary?.weightLossMessage || null
      },
      mealPlan: mealPlan, // Directly use the mealPlan array
      shoppingList: backendData.shoppingList || [],
      tips: backendData.tips || [],
      calorieCalculation: backendData.calorieCalculation,
      macroGoals: backendData.macroGoals
    };
  };

  // Generate plan - sends age + preferences, backend uses profile for height/weight
  const generatePlan = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Validate - height and weight from profile
      if (!userProfile.height || !userProfile.weight) {
        setError("Please update your profile with height and weight first");
        setLoading(false);
        return;
      }
      
      // Validate age from input
      if (!preferences.age) {
        setError("Please enter your age for accurate calorie calculation");
        setLoading(false);
        return;
      }
      
      const ageNum = parseInt(preferences.age);
      if (isNaN(ageNum) || ageNum < 18) {
        setError("Age must be 18 or above for diet planning");
        setLoading(false);
        return;
      }
      
      if (ageNum > 100) {
        setError("Please enter a valid age");
        setLoading(false);
        return;
      }

      // Only send preferences + age - backend gets height/weight from User model
      const requestData = {
        dietaryPreference: preferences.dietaryPreference,
        mealsPerDay: preferences.mealsPerDay,
        cuisinePreference: preferences.cuisinePreference,
        activityLevel: preferences.activityLevel,
        allergies: preferences.allergies || [],
        dislikedFoods: preferences.dislikedFoods || [],
        cookingTime: preferences.cookingTime,
        proteinFocus: preferences.proteinFocus,
        specialRequirements: preferences.specialRequirements,
        goalWeight: userProfile.goalWeight || null,
        timelineWeeks: preferences.timelineWeeks || 12,
        age: ageNum // Age from form input
      };
      
      const response = await api.post(
        "/api/ai/diet/generate",
        requestData,
        { headers: { "x-auth-token": getToken() } }
      );
      
      console.log('API Response:', response.data);
      
      if (response.data.success) {
        const transformedPlan = transformBackendResponse(response.data.data);
        console.log('Transformed Plan:', transformedPlan);
        setDietPlan(transformedPlan);
        setGenerated(true);
      } else {
        setError(response.data.error || "Failed to generate plan");
      }
    } catch (err) {
      console.error("Generation error:", err);
      setError(err.response?.data?.error || "Failed to generate plan. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const savePlan = async () => {
    const title = prompt("Enter a title for this plan:", `Diet Plan - ${new Date().toLocaleDateString()}`);
    if (!title) return;
    
    const notes = prompt("Add any notes (optional):", "");
    
    try {
      await api.post("/api/ai/diet/save", {
        plan: dietPlan,
        title: title,
        notes: notes || ""
      }, {
        headers: { "x-auth-token": getToken() }
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      alert("Plan saved successfully!");
    } catch (err) {
      alert("Failed to save plan");
    }
  };

  const resetForm = () => {
    setGenerated(false);
    setDietPlan(null);
    setActiveDay(0);
    setError(null);
    setDailyTotals(null);
  };

  const getMealIcon = (type) => {
    const icons = {
      breakfast: "🍳",
      morning_snack: "🍎",
      morningsnack: "🍎",
      lunch: "🥗",
      evening_snack: "🥜",
      eveningsnack: "🥜",
      dinner: "🍽️"
    };
    return icons[type?.toLowerCase()] || "🍽️";
  };

  const getMealTypeLabel = (type) => {
    const labels = {
      breakfast: "Breakfast",
      morning_snack: "Morning Snack",
      morningsnack: "Morning Snack",
      lunch: "Lunch",
      evening_snack: "Evening Snack",
      eveningsnack: "Evening Snack",
      dinner: "Dinner"
    };
    return labels[type?.toLowerCase()] || type || "Meal";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      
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
              <div className="flex items-center gap-2">
                <FaFire className="text-orange-500 text-2xl" />
                <h1 className="text-xl font-bold">
                  <span className="text-black">AI</span>
                  <span className="text-green-600">DietPlan</span>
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
                    {saved ? <FaCheckCircle /> : <FaSave />} {saved ? "Saved!" : "Save Plan"}
                  </button>
                  <button 
                    onClick={resetForm}
                    className="flex items-center gap-2 bg-gray-500 text-white px-3 py-1.5 rounded-xl hover:bg-gray-600 transition text-sm"
                  >
                    New Plan
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {!generated ? (
          <>
            {/* Error Display */}
            {error && (
              <div className="mb-6 bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <FaExclamationTriangle className="text-red-500" />
                  <p className="text-red-700">{error}</p>
                </div>
              </div>
            )}

            {/* User Profile Display - Read Only */}
            <div className="bg-white rounded-2xl shadow-lg p-5 mb-6">
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <FaUserMd className="text-orange-500" /> Your Profile (from account)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-400">Height</p>
                  <p className="font-semibold">{userProfile.height || 'Not set'} cm</p>
                </div>
                <div>
                  <p className="text-gray-400">Weight</p>
                  <p className="font-semibold">{userProfile.weight || 'Not set'} kg</p>
                </div>
                <div>
                  <p className="text-gray-400 flex items-center gap-1">
                    <FaVenusMars className="text-xs" /> Gender
                  </p>
                  <p className="font-semibold capitalize">{userProfile.gender || 'Not set'}</p>
                </div>
                <div>
                  <p className="text-gray-400">Goal</p>
                  <p className="font-semibold capitalize">{userProfile.goal}</p>
                </div>
                {userProfile.goalWeight && (
                  <div>
                    <p className="text-gray-400">Target Weight</p>
                    <p className="font-semibold">{userProfile.goalWeight} kg</p>
                  </div>
                )}
              </div>
            </div>

            {/* Diet Preferences Form - Age input here */}
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-4">
                <div className="flex items-center gap-2">
                  <FaMagic className="text-white text-xl" />
                  <h2 className="text-white font-semibold text-lg">Customize Your Diet Plan</h2>
                </div>
                <p className="text-orange-100 text-sm mt-1">Enter your age and preferences for a personalized plan</p>
              </div>
              
              <div className="p-6 space-y-6">
                {/* AGE INPUT - Here in the form */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2 flex items-center gap-2">
                    <FaBirthdayCake className="text-pink-500" /> Your Age (years) *
                  </label>
                  <input
                    type="number"
                    name="age"
                    value={preferences.age}
                    onChange={handlePreferenceChange}
                    min="18"
                    max="100"
                    required
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                    placeholder="e.g., 25"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Age is crucial for calculating your Basal Metabolic Rate (BMR)
                  </p>
                </div>

                {/* Timeline */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2 flex items-center gap-2">
                    <FaCalendarWeek className="text-blue-500" /> Timeline (Weeks to reach goal)
                  </label>
                  <input
                    type="number"
                    name="timelineWeeks"
                    value={preferences.timelineWeeks}
                    onChange={handlePreferenceChange}
                    min="4"
                    max="52"
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                  />
                </div>

                {/* Activity Level */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2 flex items-center gap-2">
                    <FaRunning className="text-green-500" /> Activity Level
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { value: "sedentary", label: "🪑 Sedentary", desc: "Little exercise" },
                      { value: "light", label: "🚶 Light", desc: "1-3 days/week" },
                      { value: "moderate", label: "🏃 Moderate", desc: "3-5 days/week" },
                      { value: "active", label: "💪 Active", desc: "6-7 days/week" },
                      { value: "very_active", label: "🏆 Very Active", desc: "Athlete" }
                    ].map(option => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setPreferences({...preferences, activityLevel: option.value})}
                        className={`p-3 rounded-xl text-left transition ${
                          preferences.activityLevel === option.value
                            ? "bg-orange-500 text-white shadow-md"
                            : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        <div className="font-semibold text-sm">{option.label}</div>
                        <div className={`text-xs ${preferences.activityLevel === option.value ? 'text-orange-100' : 'text-gray-400'}`}>
                          {option.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cuisine Preference */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2 flex items-center gap-2">
                    <FaUtensilSpoon className="text-orange-500" /> Cuisine Preference
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { value: "north-indian", label: "🍛 North Indian" },
                      { value: "south-indian", label: "🥥 South Indian" },
                      { value: "east-indian", label: "🐟 East Indian" },
                      { value: "west-indian", label: "🥘 West Indian" },
                      { value: "continental", label: "🍝 Continental" },
                      { value: "no-preference", label: "🍽️ Any" }
                    ].map(cuisine => (
                      <button
                        key={cuisine.value}
                        type="button"
                        onClick={() => setPreferences({...preferences, cuisinePreference: cuisine.value})}
                        className={`p-3 rounded-xl text-center transition ${
                          preferences.cuisinePreference === cuisine.value
                            ? "bg-orange-500 text-white shadow-md"
                            : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        <div className="font-medium text-sm">{cuisine.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dietary Preference */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2 flex items-center gap-2">
                    <FaLeaf className="text-green-500" /> Dietary Preference
                  </label>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { value: "non-vegetarian", label: "🍗 Non-Veg" },
                      { value: "vegetarian", label: "🥬 Veg" },
                      { value: "eggetarian", label: "🥚 Eggetarian" },
                      { value: "vegan", label: "🌱 Vegan" }
                    ].map(option => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setPreferences({...preferences, dietaryPreference: option.value})}
                        className={`px-4 py-2 rounded-full transition ${
                          preferences.dietaryPreference === option.value
                            ? "bg-green-500 text-white"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Meals Per Day */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2 flex items-center gap-2">
                    <FaUtensils className="text-purple-500" /> Meals Per Day
                  </label>
                  <div className="flex gap-3">
                    {[3, 4, 5].map(num => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPreferences({...preferences, mealsPerDay: num})}
                        className={`px-6 py-2 rounded-xl font-semibold transition ${
                          preferences.mealsPerDay === num
                            ? "bg-green-500 text-white"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        {num} Meals
                      </button>
                    ))}
                  </div>
                </div>

                {/* Allergies */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2 flex items-center gap-2">
                    <FaAllergies className="text-red-500" /> Allergies
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {['dairy', 'nuts', 'gluten', 'soy', 'eggs', 'shellfish', 'peanuts'].map(allergy => (
                      <button
                        key={allergy}
                        type="button"
                        onClick={() => handleAllergyToggle(allergy)}
                        className={`px-3 py-1.5 rounded-full text-sm capitalize transition ${
                          preferences.allergies?.includes(allergy)
                            ? "bg-red-500 text-white"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        {allergy}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Disliked Foods */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2">Foods You Don't Like</label>
                  <input
                    type="text"
                    value={preferences.dislikedFoods?.join(', ') || ''}
                    onChange={(e) => setPreferences({
                      ...preferences, 
                      dislikedFoods: e.target.value.split(',').map(s => s.trim()).filter(s => s)
                    })}
                    placeholder="e.g., Mushrooms, Eggplant (comma separated)"
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                  />
                </div>

                {/* Cooking Time */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2 flex items-center gap-2">
                    <FaClock className="text-blue-500" /> Cooking Time
                  </label>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { value: "quick", label: "⚡ Quick" },
                      { value: "medium", label: "⏱️ Medium" },
                      { value: "long", label: "🍲 Long" },
                      { value: "no-preference", label: "🎯 Any" }
                    ].map(option => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setPreferences({...preferences, cookingTime: option.value})}
                        className={`px-4 py-2 rounded-full transition ${
                          preferences.cookingTime === option.value
                            ? "bg-blue-500 text-white"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Protein Focus */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    name="proteinFocus"
                    checked={preferences.proteinFocus}
                    onChange={handlePreferenceChange}
                    className="w-5 h-5 text-orange-500 rounded"
                  />
                  <label className="text-gray-700 font-medium">
                    💪 High protein diet
                  </label>
                </div>

                {/* Special Requirements */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2">Special Requirements</label>
                  <textarea
                    name="specialRequirements"
                    value={preferences.specialRequirements}
                    onChange={handlePreferenceChange}
                    placeholder="Any specific requirements..."
                    rows="2"
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 resize-none"
                  />
                </div>

                {/* Generate Button */}
                <button
                  onClick={generatePlan}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-orange-500 to-orange-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
                >
                  {loading ? <FaSpinner className="animate-spin" /> : <FaCalculator />}
                  {loading ? "Generating..." : "Generate AI Diet Plan"}
                </button>
              </div>
            </div>

            {/* Daily Suggestions */}
            {dailySuggestions && (
              <div className="mt-8 bg-white rounded-2xl shadow-lg p-6">
                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <FaLightbulb className="text-yellow-500" /> Quick Meal Ideas
                </h3>
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <p className="font-medium text-orange-500 mb-2">🍳 Breakfast</p>
                    <ul className="space-y-1 text-sm text-gray-600">
                      {dailySuggestions.breakfast?.map((item, i) => <li key={i}>• {item}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium text-green-500 mb-2">🥗 Lunch</p>
                    <ul className="space-y-1 text-sm text-gray-600">
                      {dailySuggestions.lunch?.map((item, i) => <li key={i}>• {item}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium text-purple-500 mb-2">🍽️ Dinner</p>
                    <ul className="space-y-1 text-sm text-gray-600">
                      {dailySuggestions.dinner?.map((item, i) => <li key={i}>• {item}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          // AI GENERATED PLAN DISPLAY - UPDATED
          <div>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
              <div className="bg-white rounded-2xl p-4 shadow-lg">
                <p className="text-gray-500 text-sm">BMR</p>
                <p className="text-2xl font-bold text-blue-500">{dietPlan.calorieCalculation?.bmr} cal</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-lg">
                <p className="text-gray-500 text-sm">TDEE</p>
                <p className="text-2xl font-bold text-purple-500">{dietPlan.calorieCalculation?.tdee} cal</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-lg">
                <p className="text-gray-500 text-sm">Daily Target</p>
                <p className="text-2xl font-bold text-orange-500">{dietPlan.summary?.dailyCalories} cal</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-lg">
                <p className="text-gray-500 text-sm">Weekly Progress</p>
                <p className="text-2xl font-bold text-green-500">
                  {dietPlan.calorieCalculation?.weekly_deficit 
                    ? `${Math.abs(Math.round(dietPlan.calorieCalculation.weekly_deficit / 3500 * 100) / 100)} kg/week`
                    : 'Maintaining'}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-lg">
                <p className="text-gray-500 text-sm">Timeline</p>
                <p className="text-2xl font-bold text-indigo-500">{dietPlan.calorieCalculation?.timeline_weeks} weeks</p>
              </div>
            </div>

            {/* Macro Distribution */}
            <div className="bg-white rounded-2xl shadow-lg p-5 mb-6">
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <FaChartLine className="text-blue-500" /> Macro Distribution
              </h3>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-green-500">{dietPlan.summary?.protein}g</div>
                  <div className="text-sm text-gray-600">Protein</div>
                  <div className="text-xs text-gray-400">{dietPlan.macroGoals?.protein?.percentage || 30}%</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-blue-500">{dietPlan.summary?.carbs}g</div>
                  <div className="text-sm text-gray-600">Carbs</div>
                  <div className="text-xs text-gray-400">{dietPlan.macroGoals?.carbs?.percentage || 40}%</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-500">{dietPlan.summary?.fat}g</div>
                  <div className="text-sm text-gray-600">Fats</div>
                  <div className="text-xs text-gray-400">{dietPlan.macroGoals?.fats?.percentage || 30}%</div>
                </div>
              </div>
            </div>

            {/* Day Selector */}
            <div className="flex flex-wrap gap-2 mb-6">
              {dietPlan.mealPlan?.map((day, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveDay(idx)}
                  className={`px-4 py-2 rounded-xl font-semibold transition ${
                    activeDay === idx 
                      ? "bg-orange-500 text-white shadow-md" 
                      : "bg-white text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  Day {day.day || idx + 1}
                </button>
              ))}
            </div>

            {/* Day Meals - UPDATED to show proper meal data */}
            {dietPlan.mealPlan && dietPlan.mealPlan[activeDay] && (
              <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-6">
                <div className="bg-gradient-to-r from-green-500 to-green-600 px-5 py-3">
                  <div className="flex justify-between items-center">
                    <h3 className="text-white font-semibold text-lg">Day {dietPlan.mealPlan[activeDay].day || activeDay + 1} Meal Plan</h3>
                    {dailyTotals && dailyTotals[activeDay] && (
                      <div className="text-white text-sm bg-white/20 px-3 py-1 rounded-full">
                        Total: {dailyTotals[activeDay].calories || 0} cal | 
                        💪{dailyTotals[activeDay].protein || 0}g | 
                        🍚{dailyTotals[activeDay].carbs || 0}g | 
                        🥑{dailyTotals[activeDay].fats || 0}g
                      </div>
                    )}
                  </div>
                </div>
                <div className="divide-y divide-gray-100">
                  {dietPlan.mealPlan[activeDay].meals?.map((meal, idx) => (
                    <div key={idx} className="p-4 hover:bg-gray-50 transition">
                      <div className="flex items-start gap-3">
                        <span className="text-2xl">{getMealIcon(meal.type)}</span>
                        <div className="flex-1">
                          <div className="flex justify-between items-start flex-wrap gap-2">
                            <div>
                              <p className="font-semibold text-gray-800">
                                {getMealTypeLabel(meal.type)}
                              </p>
                              <p className="text-sm text-gray-600 font-medium">
                                {meal.name || 'Meal'}
                              </p>
                              {meal.foods && meal.foods.length > 0 && (
                                <div className="text-sm text-gray-500 mt-1 space-y-1">
                                  {meal.foods.map((food, i) => (
                                    <div key={i} className="flex items-center gap-2">
                                      <span className="text-xs">•</span>
                                      <span>{food.quantity}</span>
                                      <span className="font-medium">{food.item}</span>
                                      <span className="text-gray-400 text-xs">
                                        ({food.calories} cal)
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="text-right min-w-[80px]">
                              <p className="font-semibold text-orange-500">{meal.calories} kcal</p>
                              <div className="flex gap-2 text-xs text-gray-400">
                                <span>💪 {meal.macros?.protein || meal.protein || 0}g</span>
                                <span>🍚 {meal.macros?.carbs || meal.carbs || 0}g</span>
                                <span>🥑 {meal.macros?.fats || meal.fat || 0}g</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Shopping List */}
            {dietPlan.shoppingList && dietPlan.shoppingList.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-5 mb-6">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <FaShoppingCart className="text-green-500" /> Shopping List
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {dietPlan.shoppingList.map((item, idx) => (
                    <div key={idx} className="bg-gray-50 text-gray-700 px-3 py-2 rounded-lg text-sm flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tips */}
            {dietPlan.tips && dietPlan.tips.length > 0 && (
              <div className="bg-gradient-to-r from-orange-50 to-green-50 rounded-2xl p-5">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <FaLightbulb className="text-yellow-500" /> Pro Tips
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dietPlan.tips.map((tip, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-gray-600 text-sm">
                      <FaCheckCircle className="text-green-500 text-xs flex-shrink-0" />
                      <span>{tip}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AIDietPlan;