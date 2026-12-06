import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { getToken } from "../utils/auth";
import { FaFire, FaArrowLeft, FaPlus, FaEdit, FaTrash, FaSave, FaTimes, FaDumbbell, FaClock, FaCalendarAlt, FaHeartbeat, FaSpinner, FaCheckCircle, FaExclamationTriangle } from "react-icons/fa";

const WorkoutLog = () => {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [showModal, setShowModal] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  const [workouts, setWorkouts] = useState([]);
  const [stats, setStats] = useState({ totalWorkouts: 0, totalDuration: 0, totalCalories: 0 });
  
  const [formData, setFormData] = useState({
    workoutName: "",
    duration: "",
    caloriesBurned: "",
    intensity: "medium",
    workoutType: "strength",
    notes: ""
  });


  const fetchWorkouts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(`/api/workout/date/${selectedDate}`, {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success) {
        setWorkouts(response.data.data);
        setStats(response.data.stats);
      }
    } catch (err) {
      setError("Failed to load workouts");
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchWorkouts();
  }, [fetchWorkouts]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    try {
      if (editingWorkout) {
        await api.put(`/api/workout/${editingWorkout._id}`, {
          workoutName: formData.workoutName,
          duration: parseInt(formData.duration),
          caloriesBurned: formData.caloriesBurned ? parseInt(formData.caloriesBurned) : 0,
          intensity: formData.intensity,
          workoutType: formData.workoutType,
          notes: formData.notes || null
        }, {
          headers: { "x-auth-token": getToken() }
        });
        setSuccess("Workout updated successfully!");
      } else {
        await api.post("/api/workout/add", {
          workoutName: formData.workoutName,
          duration: parseInt(formData.duration),
          caloriesBurned: formData.caloriesBurned ? parseInt(formData.caloriesBurned) : 0,
          intensity: formData.intensity,
          workoutType: formData.workoutType,
          notes: formData.notes || null,
          date: selectedDate
        }, {
          headers: { "x-auth-token": getToken() }
        });
        setSuccess("Workout added successfully!");
      }
      
      resetForm();
      fetchWorkouts();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save workout");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (workout) => {
    setEditingWorkout(workout);
    setFormData({
      workoutName: workout.workoutName,
      duration: workout.duration,
      caloriesBurned: workout.caloriesBurned || "",
      intensity: workout.intensity,
      workoutType: workout.workoutType,
      notes: workout.notes || ""
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this workout?")) {
      setLoading(true);
      try {
        await api.delete(`/api/workout/${id}`, {
          headers: { "x-auth-token": getToken() }
        });
        setSuccess("Workout deleted successfully!");
        fetchWorkouts();
        setTimeout(() => setSuccess(""), 3000);
      } catch (err) {
        setError("Failed to delete workout");
      } finally {
        setLoading(false);
      }
    }
  };

  const resetForm = () => {
    setShowModal(false);
    setEditingWorkout(null);
    setFormData({
      workoutName: "",
      duration: "",
      caloriesBurned: "",
      intensity: "medium",
      workoutType: "strength",
      notes: ""
    });
  };

  const getIntensityIcon = (intensity) => {
    if (intensity === "low") return "🟢";
    if (intensity === "medium") return "🟡";
    return "🔴";
  };

  const getWorkoutTypeIcon = (type) => {
    const icons = {
      strength: "💪",
      cardio: "🏃",
      hiit: "⚡",
      yoga: "🧘",
      flexibility: "🤸",
      other: "🎯"
    };
    return icons[type] || "💪";
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins} min`;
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
                  <span className="text-orange-500">Workout</span>
                  <span className="text-green-600">Log</span>
                </h1>
              </div>
            </div>
            
            <button 
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-2 rounded-xl hover:shadow-lg transition-all"
            >
              <FaPlus /> Log Workout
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
                <p className="text-xs text-gray-500">Workouts</p>
                <p className="text-xl font-bold text-orange-500">{stats.totalWorkouts}</p>
              </div>
              <div className="bg-green-50 rounded-xl px-4 py-2 text-center">
                <p className="text-xs text-gray-500">Duration</p>
                <p className="text-xl font-bold text-green-500">{formatDuration(stats.totalDuration)}</p>
              </div>
              <div className="bg-blue-50 rounded-xl px-4 py-2 text-center">
                <p className="text-xs text-gray-500">Calories</p>
                <p className="text-xl font-bold text-blue-500">{stats.totalCalories}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && workouts.length === 0 ? (
          <div className="flex justify-center items-center py-20">
            <FaSpinner className="animate-spin text-3xl text-orange-500" />
          </div>
        ) : (
          /* WORKOUTS LIST */
          <div className="space-y-4">
            {workouts.length > 0 ? (
              workouts.map(workout => (
                <div key={workout._id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition group">
                  <div className="p-5">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center text-2xl">
                          {getWorkoutTypeIcon(workout.workoutType)}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-gray-800 text-lg">{workout.workoutName}</h3>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              workout.intensity === 'high' ? 'bg-red-100 text-red-600' :
                              workout.intensity === 'medium' ? 'bg-yellow-100 text-yellow-600' :
                              'bg-green-100 text-green-600'
                            }`}>
                              {getIntensityIcon(workout.intensity)} {workout.intensity}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500">
                            <span className="flex items-center gap-1"><FaClock /> {formatDuration(workout.duration)}</span>
                            <span className="flex items-center gap-1"><FaHeartbeat /> {workout.caloriesBurned || 0} kcal</span>
                            <span className="flex items-center gap-1 capitalize">{getWorkoutTypeIcon(workout.workoutType)} {workout.workoutType}</span>
                          </div>
                          {workout.notes && (
                            <p className="text-sm text-gray-400 mt-2">{workout.notes}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                        <button 
                          onClick={() => handleEdit(workout)}
                          className="p-2 text-gray-400 hover:text-blue-500 transition rounded-lg hover:bg-blue-50"
                        >
                          <FaEdit />
                        </button>
                        <button 
                          onClick={() => handleDelete(workout._id)}
                          className="p-2 text-gray-400 hover:text-red-500 transition rounded-lg hover:bg-red-50"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white rounded-2xl shadow-lg text-center py-12">
                <FaDumbbell className="text-4xl text-gray-300 mx-auto mb-3" />
                <p className="text-gray-400">No workouts logged for this day</p>
                <button 
                  onClick={() => setShowModal(true)}
                  className="mt-3 text-orange-500 hover:underline"
                >
                  Log your first workout →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ADD/EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-xl font-bold text-gray-800">
                {editingWorkout ? "Edit Workout" : "Log Workout"}
              </h2>
              <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
                <FaTimes />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Workout Name *</label>
                <input
                  type="text"
                  name="workoutName"
                  value={formData.workoutName}
                  onChange={handleChange}
                  placeholder="e.g., Morning Run, Upper Body Strength"
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                  required
                />
              </div>
              
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Duration (minutes) *</label>
                <input
                  type="number"
                  name="duration"
                  value={formData.duration}
                  onChange={handleChange}
                  placeholder="e.g., 45"
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                  required
                />
              </div>
              
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Calories Burned (approx)</label>
                <input
                  type="number"
                  name="caloriesBurned"
                  value={formData.caloriesBurned}
                  onChange={handleChange}
                  placeholder="e.g., 300"
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                />
              </div>
              
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Intensity</label>
                <div className="flex gap-2">
                  {["low", "medium", "high"].map(intensity => (
                    <button
                      key={intensity}
                      type="button"
                      onClick={() => setFormData({...formData, intensity})}
                      className={`flex-1 py-2 rounded-xl capitalize transition ${
                        formData.intensity === intensity
                          ? intensity === "low" ? "bg-green-500 text-white" :
                            intensity === "medium" ? "bg-yellow-500 text-white" : "bg-red-500 text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {intensity}
                    </button>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Workout Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {["strength", "cardio", "hiit", "yoga", "flexibility", "other"].map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFormData({...formData, workoutType: type})}
                      className={`px-2 py-2 rounded-xl text-sm capitalize transition ${
                        formData.workoutType === type
                          ? "bg-orange-500 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Notes (Optional)</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="How did it feel? Any achievements?"
                  rows="2"
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 resize-none"
                />
              </div>
              
              <div className="flex gap-3 pt-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 text-white py-2 rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50"
                >
                  {loading ? <FaSpinner className="animate-spin inline mr-1" /> : <FaSave className="inline mr-1" />}
                  {editingWorkout ? "Update" : "Save"} Workout
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 border border-gray-300 text-gray-600 py-2 rounded-xl hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkoutLog;