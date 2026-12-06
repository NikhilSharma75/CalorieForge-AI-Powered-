import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { getToken } from "../utils/auth";
import { 
  FaFire, FaArrowLeft, FaTrash, FaStar, FaRegStar,
  FaDumbbell, FaUtensils, FaEye, FaSpinner, FaCheckCircle,
  FaExclamationTriangle, FaFilter
} from "react-icons/fa";

const SavedPlans = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


  const fetchSavedPlans = useCallback(async () => {
    setLoading(true);
    try {
      const url = filter === "all" 
        ? "/api/saved-plans"
        : `/api/saved-plans?type=${filter}`;
      
      const response = await api.get(url, {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success) {
        setPlans(response.data.data);
      }
    } catch (err) {
      setError("Failed to load saved plans");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchSavedPlans();
  }, [fetchSavedPlans]);

  const toggleFavorite = async (planId, currentFavorite) => {
    try {
      await api.put(`/api/saved-plans/${planId}`, {
        isFavorite: !currentFavorite
      }, {
        headers: { "x-auth-token": getToken() }
      });
      fetchSavedPlans();
      setSuccess(currentFavorite ? "Removed from favorites" : "Added to favorites");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError("Failed to update favorite");
    }
  };

  const deletePlan = async (planId) => {
    if (window.confirm("Are you sure you want to delete this saved plan?")) {
      try {
        await api.delete(`/api/saved-plans/${planId}`, {
          headers: { "x-auth-token": getToken() }
        });
        fetchSavedPlans();
        setSuccess("Plan deleted successfully");
        setTimeout(() => setSuccess(""), 3000);
      } catch (err) {
        setError("Failed to delete plan");
      }
    }
  };

  const viewPlan = (plan) => {
    if (plan.type === "workout") {
      navigate("/ai-workout", { state: { savedPlan: plan.planData } });
    } else {
      navigate("/ai-diet", { state: { savedPlan: plan.planData } });
    }
  };

  const getTypeIcon = (type) => {
    return type === "workout" ? <FaDumbbell className="text-orange-500" /> : <FaUtensils className="text-green-500" />;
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
                  <span className="text-orange-500">Saved</span>
                  <span className="text-green-600">Plans</span>
                </h1>
              </div>
            </div>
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

        {/* Filter Buttons */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-2 rounded-xl font-semibold transition flex items-center gap-2 ${
              filter === "all" 
                ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md" 
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            <FaFilter /> All Plans
          </button>
          <button
            onClick={() => setFilter("workout")}
            className={`px-4 py-2 rounded-xl font-semibold transition flex items-center gap-2 ${
              filter === "workout" 
                ? "bg-orange-500 text-white shadow-md" 
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            <FaDumbbell /> Workouts
          </button>
          <button
            onClick={() => setFilter("diet")}
            className={`px-4 py-2 rounded-xl font-semibold transition flex items-center gap-2 ${
              filter === "diet" 
                ? "bg-green-500 text-white shadow-md" 
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            <FaUtensils /> Diet Plans
          </button>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <FaSpinner className="animate-spin text-3xl text-orange-500" />
          </div>
        ) : plans.length === 0 ? (
          /* Empty State */
          <div className="bg-white rounded-2xl shadow-lg text-center py-16">
            <div className="text-6xl mb-4">📁</div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No Saved Plans Yet</h3>
            <p className="text-gray-500 mb-6">Generate and save workout or diet plans to see them here</p>
            <div className="flex gap-4 justify-center">
              <button 
                onClick={() => navigate("/ai-workout")}
                className="bg-orange-500 text-white px-5 py-2 rounded-xl hover:bg-orange-600 transition"
              >
                Generate Workout Plan
              </button>
              <button 
                onClick={() => navigate("/ai-diet")}
                className="bg-green-500 text-white px-5 py-2 rounded-xl hover:bg-green-600 transition"
              >
                Generate Diet Plan
              </button>
            </div>
          </div>
        ) : (
          /* Plans Grid */
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {plans.map((plan) => (
              <div key={plan._id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition group">
                {/* Header */}
                <div className={`p-4 ${plan.type === 'workout' ? 'bg-orange-50' : 'bg-green-50'} border-b`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getTypeIcon(plan.type)}
                      <span className="text-sm font-semibold capitalize text-gray-600">{plan.type} Plan</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => toggleFavorite(plan._id, plan.isFavorite)}
                        className="p-1 hover:scale-110 transition"
                      >
                        {plan.isFavorite ? (
                          <FaStar className="text-yellow-500 text-lg" />
                        ) : (
                          <FaRegStar className="text-gray-400 text-lg hover:text-yellow-500" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
                
                {/* Body */}
                <div className="p-4">
                  <h3 className="font-bold text-gray-800 text-lg mb-2 line-clamp-1">{plan.title}</h3>
                  <p className="text-sm text-gray-500 mb-3">
                    Saved on {new Date(plan.createdAt).toLocaleDateString()}
                  </p>
                  {plan.notes && (
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{plan.notes}</p>
                  )}
                  
                  {/* Preview */}
                  <div className="text-xs text-gray-400 mb-4">
                    {plan.type === 'workout' ? (
                      <div className="flex gap-3">
                        <span>{plan.planData?.summary?.workoutDaysPerWeek || '?'} days/week</span>
                        <span>{plan.planData?.summary?.workoutDuration || '?'} min</span>
                      </div>
                    ) : (
                      <div className="flex gap-3">
                        <span>{plan.planData?.summary?.dailyCalories || '?'} kcal/day</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => viewPlan(plan)}
                      className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-xl hover:bg-gray-200 transition flex items-center justify-center gap-2"
                    >
                      <FaEye /> View
                    </button>
                    <button
                      onClick={() => deletePlan(plan._id)}
                      className="px-4 py-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SavedPlans;