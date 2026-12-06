import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { getToken } from "../utils/auth";
import { FaFire, FaArrowLeft, FaPlus, FaEdit, FaTrash, FaSave, FaTimes, FaUtensils, FaClock, FaCalendarAlt, FaSearch, FaSpinner, FaCheckCircle, FaExclamationTriangle, FaBrain, FaMagic, FaInfoCircle } from "react-icons/fa";

const FoodLog = () => {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [showModal, setShowModal] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [mealType, setMealType] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  // Mode toggle: 'manual' or 'ai'
  const [inputMode, setInputMode] = useState("manual");
  
  // AI Mode state
  const [aiDescription, setAiDescription] = useState("");
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  
  // Food logs state
  const [foodLogs, setFoodLogs] = useState([]);
  const [totals, setTotals] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  
  // Manual form state
  const [formData, setFormData] = useState({
    foodName: "",
    calories: "",
    protein: "",
    carbs: "",
    fat: "",
    mealType: "snack",
    notes: ""
  });


  // Fetch food logs for selected date
  const fetchFoodLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/api/food/date/${selectedDate}`, {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success) {
        setFoodLogs(response.data.data);
        setTotals(response.data.totals || { calories: 0, protein: 0, carbs: 0, fat: 0 });
      }
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Failed to load food logs");
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchFoodLogs();
  }, [fetchFoodLogs]);

  const mealTypes = [
    { value: "breakfast", label: "🍳 Breakfast", color: "orange", bgClass: "bg-orange-50", borderClass: "border-orange-500", btnClass: "bg-orange-500" },
    { value: "lunch", label: "🥗 Lunch", color: "green", bgClass: "bg-green-50", borderClass: "border-green-500", btnClass: "bg-green-500" },
    { value: "snack", label: "🍎 Snack", color: "blue", bgClass: "bg-blue-50", borderClass: "border-blue-500", btnClass: "bg-blue-500" },
    { value: "dinner", label: "🍽️ Dinner", color: "purple", bgClass: "bg-purple-50", borderClass: "border-purple-500", btnClass: "bg-purple-500" },
  ];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // AI Analysis
  const handleAIAnalyze = async () => {
    if (!aiDescription.trim()) {
      setError("Please describe what you ate");
      return;
    }
    
    setAiAnalyzing(true);
    setError("");
    
    try {
      const response = await api.post("/api/ai/analyze-food", {
        description: aiDescription
      }, {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success) {
        setAiResult(response.data.data);
      }
    } catch (err) {
      setError("AI analysis failed. Please try manual entry.");
    } finally {
      setAiAnalyzing(false);
    }
  };

  // Save AI analyzed food
  const saveAIFood = async () => {
    if (!aiResult) return;
    
    setLoading(true);
    try {
      await api.post("/api/food/add", {
        foodName: aiResult.foodName,
        calories: parseInt(aiResult.calories),
        protein: aiResult.protein ? parseInt(aiResult.protein) : null,
        carbs: aiResult.carbs ? parseInt(aiResult.carbs) : null,
        fat: aiResult.fat ? parseInt(aiResult.fat) : null,
        mealType: aiResult.mealType || "snack",
        source: "ai",
        originalDescription: aiDescription,
        date: selectedDate
      }, {
        headers: { "x-auth-token": getToken() }
      });
      
      setSuccess("Meal added successfully via AI!");
      setAiResult(null);
      setAiDescription("");
      setInputMode("manual");
      fetchFoodLogs();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError("Failed to save meal");
    } finally {
      setLoading(false);
    }
  };

  // Save Manual food
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    try {
      if (editingMeal) {
        await api.put(`/api/food/${editingMeal._id}`, {
          foodName: formData.foodName,
          calories: parseInt(formData.calories),
          protein: formData.protein ? parseInt(formData.protein) : null,
          carbs: formData.carbs ? parseInt(formData.carbs) : null,
          fat: formData.fat ? parseInt(formData.fat) : null,
          mealType: formData.mealType,
          notes: formData.notes || null
        }, {
          headers: { "x-auth-token": getToken() }
        });
        setSuccess("Meal updated successfully!");
      } else {
        await api.post("/api/food/add", {
          foodName: formData.foodName,
          calories: parseInt(formData.calories),
          protein: formData.protein ? parseInt(formData.protein) : null,
          carbs: formData.carbs ? parseInt(formData.carbs) : null,
          fat: formData.fat ? parseInt(formData.fat) : null,
          mealType: formData.mealType,
          notes: formData.notes || null,
          date: selectedDate
        }, {
          headers: { "x-auth-token": getToken() }
        });
        setSuccess("Meal added successfully!");
      }
      
      resetForm();
      fetchFoodLogs();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save meal");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (meal) => {
    setEditingMeal(meal);
    setFormData({
      foodName: meal.foodName,
      calories: meal.calories,
      protein: meal.protein || "",
      carbs: meal.carbs || "",
      fat: meal.fat || "",
      mealType: meal.mealType,
      notes: meal.notes || ""
    });
    setInputMode("manual");
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this meal?")) {
      setLoading(true);
      try {
        await api.delete(`/api/food/${id}`, {
          headers: { "x-auth-token": getToken() }
        });
        setSuccess("Meal deleted successfully!");
        fetchFoodLogs();
        setTimeout(() => setSuccess(""), 3000);
      } catch (err) {
        setError("Failed to delete meal");
      } finally {
        setLoading(false);
      }
    }
  };

  const resetForm = () => {
    setShowModal(false);
    setEditingMeal(null);
    setAiResult(null);
    setAiDescription("");
    setFormData({
      foodName: "",
      calories: "",
      protein: "",
      carbs: "",
      fat: "",
      mealType: "snack",
      notes: ""
    });
  };

  const filteredLogs = foodLogs.filter(log => {
    const matchesSearch = log.foodName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = mealType === "all" || log.mealType === mealType;
    return matchesSearch && matchesType;
  });

  const dailyGoal = 2000;
  const remainingCalories = dailyGoal - totals.calories;
  const percentage = Math.min(Math.round((totals.calories / dailyGoal) * 100), 100);

  const mealsByType = {
    breakfast: filteredLogs.filter(log => log.mealType === "breakfast"),
    lunch: filteredLogs.filter(log => log.mealType === "lunch"),
    snack: filteredLogs.filter(log => log.mealType === "snack"),
    dinner: filteredLogs.filter(log => log.mealType === "dinner"),
  };

  const getMealTypeStyles = (type) => {
    const styles = {
      breakfast: { bg: "bg-orange-50", border: "border-orange-500", text: "text-orange-600", badgeBg: "bg-orange-100" },
      lunch: { bg: "bg-green-50", border: "border-green-500", text: "text-green-600", badgeBg: "bg-green-100" },
      snack: { bg: "bg-blue-50", border: "border-blue-500", text: "text-blue-600", badgeBg: "bg-blue-100" },
      dinner: { bg: "bg-purple-50", border: "border-purple-500", text: "text-purple-600", badgeBg: "bg-purple-100" },
    };
    return styles[type] || styles.snack;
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
              <div className="flex items-center gap-2 cursor-pointer">
                <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-green-500 rounded-lg flex items-center justify-center">
                  <FaFire className="text-white text-sm" />
                </div>
                <h1 className="text-xl font-bold">
                  <span className="text-orange-500">Food</span>
                  <span className="text-green-600">Log</span>
                </h1>
              </div>
            </div>
            
            <button 
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-2 rounded-xl hover:shadow-lg transition-all"
            >
              <FaPlus /> Add Meal
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {/* Success/Error Messages */}
        {success && (
          <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-xl flex items-center gap-2">
            <FaCheckCircle /> {success}
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-xl flex items-center gap-2">
            <FaExclamationTriangle /> {error}
          </div>
        )}

        {/* DATE PICKER & SUMMARY BAR */}
        <div className="bg-white rounded-2xl shadow-lg p-5 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <FaCalendarAlt className="text-orange-500 text-xl" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
              />
            </div>
            
            <div className="flex flex-wrap gap-3">
              <div className="bg-orange-50 rounded-xl px-4 py-2 text-center">
                <p className="text-xs text-gray-500">Total Calories</p>
                <p className="text-xl font-bold text-orange-500">{totals.calories}</p>
              </div>
              <div className="bg-green-50 rounded-xl px-4 py-2 text-center">
                <p className="text-xs text-gray-500">Daily Goal</p>
                <p className="text-xl font-bold text-green-500">{dailyGoal}</p>
              </div>
              <div className={`rounded-xl px-4 py-2 text-center ${remainingCalories >= 0 ? 'bg-blue-50' : 'bg-red-50'}`}>
                <p className="text-xs text-gray-500">Remaining</p>
                <p className={`text-xl font-bold ${remainingCalories >= 0 ? 'text-blue-500' : 'text-red-500'}`}>
                  {remainingCalories >= 0 ? remainingCalories : 0}
                </p>
              </div>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-sm mb-1">
              <span>Daily Progress</span>
              <span>{percentage}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div 
                className="bg-gradient-to-r from-orange-500 to-green-500 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* SEARCH & FILTER */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex-1 relative">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search meals..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setMealType("all")}
              className={`px-4 py-2 rounded-xl transition whitespace-nowrap ${
                mealType === "all" 
                  ? "bg-orange-500 text-white shadow-md" 
                  : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              All
            </button>
            {mealTypes.map(type => (
              <button
                key={type.value}
                onClick={() => setMealType(type.value)}
                className={`px-4 py-2 rounded-xl transition whitespace-nowrap ${
                  mealType === type.value 
                    ? `${type.btnClass} text-white shadow-md` 
                    : "bg-white text-gray-600 hover:bg-gray-100"
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading && foodLogs.length === 0 ? (
          <div className="flex justify-center items-center py-20">
            <FaSpinner className="animate-spin text-3xl text-orange-500" />
          </div>
        ) : (
          /* MEAL SECTIONS */
          <div className="space-y-6">
            {mealTypes.map(type => {
              const meals = mealsByType[type.value];
              const styles = getMealTypeStyles(type.value);
              return meals.length > 0 && (
                <div key={type.value} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition">
                  <div className={`${styles.bg} px-5 py-3 border-l-4 ${styles.border}`}>
                    <h3 className="font-semibold text-gray-800">
                      {type.label} ({meals.length})
                    </h3>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {meals.map(meal => (
                      <MealItem 
                        key={meal._id} 
                        meal={meal} 
                        onEdit={handleEdit} 
                        onDelete={handleDelete}
                        getMealTypeStyles={getMealTypeStyles}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
            {Object.values(mealsByType).every(arr => arr.length === 0) && (
              <EmptyState onAdd={() => {
                resetForm();
                setShowModal(true);
              }} />
            )}
          </div>
        )}
      </div>

      {/* ADD/EDIT MODAL with AI Toggle */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-xl font-bold text-gray-800">
                {editingMeal ? "Edit Meal" : "Add New Meal"}
              </h2>
              <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
                <FaTimes />
              </button>
            </div>
            
            {/* Mode Toggle */}
            {!editingMeal && (
              <div className="flex border-b">
                <button
                  onClick={() => setInputMode("manual")}
                  className={`flex-1 py-3 font-semibold transition ${
                    inputMode === "manual" 
                      ? "text-orange-500 border-b-2 border-orange-500" 
                      : "text-gray-400"
                  }`}
                >
                  ✏️ Manual Entry
                </button>
                <button
                  onClick={() => setInputMode("ai")}
                  className={`flex-1 py-3 font-semibold transition ${
                    inputMode === "ai" 
                      ? "text-green-500 border-b-2 border-green-500" 
                      : "text-gray-400"
                  }`}
                >
                  🤖 AI Analyze
                </button>
              </div>
            )}

            <div className="p-5">
              {/* MANUAL MODE */}
              {(inputMode === "manual" || editingMeal) && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-gray-600 text-sm font-medium mb-1">Food Name *</label>
                    <input
                      type="text"
                      name="foodName"
                      value={formData.foodName}
                      onChange={handleChange}
                      placeholder="e.g., Grilled Chicken Salad"
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-gray-600 text-sm font-medium mb-1">Calories *</label>
                    <input
                      type="number"
                      name="calories"
                      value={formData.calories}
                      onChange={handleChange}
                      placeholder="e.g., 450"
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-gray-600 text-xs font-medium mb-1">Protein (g)</label>
                      <input
                        type="number"
                        name="protein"
                        value={formData.protein}
                        onChange={handleChange}
                        placeholder="0"
                        className="w-full px-2 py-2 border border-gray-200 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-600 text-xs font-medium mb-1">Carbs (g)</label>
                      <input
                        type="number"
                        name="carbs"
                        value={formData.carbs}
                        onChange={handleChange}
                        placeholder="0"
                        className="w-full px-2 py-2 border border-gray-200 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-600 text-xs font-medium mb-1">Fat (g)</label>
                      <input
                        type="number"
                        name="fat"
                        value={formData.fat}
                        onChange={handleChange}
                        placeholder="0"
                        className="w-full px-2 py-2 border border-gray-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-gray-600 text-sm font-medium mb-1">Meal Type</label>
                    <select
                      name="mealType"
                      value={formData.mealType}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                    >
                      {mealTypes.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-gray-600 text-sm font-medium mb-1">Notes (Optional)</label>
                    <textarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleChange}
                      placeholder="Any notes about this meal..."
                      rows="2"
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 resize-none"
                    />
                  </div>
                  
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-orange-500 to-orange-600 text-white py-2 rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50"
                  >
                    {loading ? <FaSpinner className="animate-spin inline mr-1" /> : <FaSave className="inline mr-1" />}
                    {editingMeal ? "Update" : "Save"} Meal
                  </button>
                </form>
              )}

              {/* AI MODE */}
              {inputMode === "ai" && !editingMeal && (
                <div>
                  <p className="text-gray-600 text-sm mb-3 flex items-center gap-2">
                    <FaMagic className="text-green-500" /> Describe what you ate and AI will analyze it
                  </p>
                  
                  <div className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={aiDescription}
                      onChange={(e) => setAiDescription(e.target.value)}
                      placeholder="e.g., I ate a large bowl of chicken biryani with raita"
                      className="flex-1 p-3 border border-gray-200 rounded-xl focus:outline-none focus:border-green-400"
                      onKeyPress={(e) => e.key === 'Enter' && handleAIAnalyze()}
                    />
                    <button
                      onClick={handleAIAnalyze}
                      disabled={aiAnalyzing}
                      className="bg-green-500 text-white px-4 rounded-xl hover:bg-green-600 transition disabled:opacity-50"
                    >
                      {aiAnalyzing ? <FaSpinner className="animate-spin" /> : <FaBrain />}
                    </button>
                  </div>
                  
                  {aiResult && (
                    <div className="mt-4 p-4 bg-gradient-to-r from-green-50 to-orange-50 rounded-xl">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-bold text-gray-800 text-lg">{aiResult.foodName}</p>
                          <div className="flex flex-wrap gap-3 text-sm mt-1">
                            <span className="text-orange-500">🔥 {aiResult.calories} kcal</span>
                            <span className="text-green-600">💪 {aiResult.protein}g protein</span>
                            <span className="text-blue-500">🍚 {aiResult.carbs}g carbs</span>
                            <span className="text-purple-500">🥑 {aiResult.fat}g fat</span>
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <select
                              value={aiResult.mealType}
                              onChange={(e) => setAiResult({ ...aiResult, mealType: e.target.value })}
                              className="text-xs px-2 py-1 border rounded-lg"
                            >
                              {mealTypes.map(type => (
                                <option key={type.value} value={type.value}>{type.label}</option>
                              ))}
                            </select>
                            <span className="text-xs text-gray-400">
                              Confidence: {aiResult.confidence}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={saveAIFood}
                          disabled={loading}
                          className="bg-green-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-green-600"
                        >
                          {loading ? <FaSpinner className="animate-spin" /> : <FaCheckCircle />} Add
                        </button>
                      </div>
                      <p className="text-xs text-gray-400 mt-2">
                        <FaInfoCircle className="inline mr-1" /> Based on "{aiDescription}"
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Meal Item Component
const MealItem = ({ meal, onEdit, onDelete, getMealTypeStyles }) => {
  const styles = getMealTypeStyles(meal.mealType);
  const date = new Date(meal.date);
  const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const getIcon = () => {
    const icons = { breakfast: "🍳", lunch: "🥗", snack: "🍎", dinner: "🍽️" };
    return icons[meal.mealType] || "🍽️";
  };

  const getLabel = () => {
    const labels = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snack", dinner: "Dinner" };
    return labels[meal.mealType] || "Meal";
  };

  return (
    <div className="flex items-center justify-between p-4 hover:bg-gray-50 transition group">
      <div className="flex items-center gap-3 flex-1">
        <div className={`w-10 h-10 ${styles.badgeBg} rounded-full flex items-center justify-center`}>
          <span className="text-lg">{getIcon()}</span>
        </div>
        <div className="flex-1">
          <p className="font-semibold text-gray-800">{meal.foodName}</p>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span className="flex items-center gap-1"><FaClock /> {timeString}</span>
            <span className={`px-2 py-0.5 rounded-full text-xs ${styles.badgeBg} ${styles.text}`}>
              {getLabel()}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <p className="font-semibold text-orange-500">{meal.calories} kcal</p>
        <button 
          onClick={() => onEdit(meal)}
          className="text-gray-400 hover:text-blue-500 transition opacity-0 group-hover:opacity-100"
        >
          <FaEdit />
        </button>
        <button 
          onClick={() => onDelete(meal._id)}
          className="text-gray-400 hover:text-red-500 transition opacity-0 group-hover:opacity-100"
        >
          <FaTrash />
        </button>
      </div>
    </div>
  );
};

// Empty State Component
const EmptyState = ({ onAdd }) => (
  <div className="bg-white rounded-2xl shadow-lg text-center py-12 text-gray-400">
    <FaUtensils className="text-4xl mx-auto mb-3" />
    <p>No meals logged for this day</p>
    <button 
      onClick={onAdd}
      className="mt-3 text-orange-500 hover:underline"
    >
      Add your first meal →
    </button>
  </div>
);

export default FoodLog;