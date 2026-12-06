import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { getToken } from "../utils/auth";
import { 
  FaFire, FaArrowLeft, FaPlus, FaEdit, FaTrash, FaSave, 
  FaTimes, FaWeight, FaCalendarAlt, FaChartLine, FaSearch,
  FaArrowDown, FaArrowUp, FaMedal, FaClock, FaSpinner,
  FaCheckCircle, FaExclamationTriangle
} from "react-icons/fa";

const WeightLog = () => {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [filterDays, setFilterDays] = useState(30);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  const [weightEntries, setWeightEntries] = useState([]);
  const [stats, setStats] = useState({
    currentWeight: 0,
    totalLost: 0,
    totalLostPercent: 0,
    goalProgress: 0,
    averageWeeklyLoss: 0,
    startWeight: 0,
    goalWeight: 68
  });
  
  const [formData, setFormData] = useState({
    weight: "",
    date: new Date().toISOString().split('T')[0],
    notes: ""
  });


  // Fetch weight entries from API
  const fetchWeightEntries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/api/weight/history?days=${filterDays}`, {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success) {
        setWeightEntries(response.data.data);
        setStats(prev => ({
          ...prev,
          currentWeight: response.data.stats?.currentWeight || 0,
          totalLost: parseFloat(response.data.stats?.totalLost) || 0,
          startWeight: response.data.stats?.firstWeight || 0,
          totalEntries: response.data.stats?.totalEntries || 0
        }));
      }
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Failed to load weight entries");
    } finally {
      setLoading(false);
    }
  }, [filterDays]);

  // Fetch user profile for goal weight
  const fetchUserProfile = async () => {
    try {
      const response = await api.get("/api/auth/me", {
        headers: { "x-auth-token": getToken() }
      });
      if (response.data.success) {
        const user = response.data.user;
        setStats(prev => ({
          ...prev,
          startWeight: user.weight || prev.startWeight,
          goalWeight: user.goalWeight || 68,
          currentWeight: user.weight || prev.currentWeight
        }));
      }
    } catch (err) {
      console.error("Failed to fetch user profile");
    }
  };

  useEffect(() => {
    fetchWeightEntries();
    fetchUserProfile();
  }, [fetchWeightEntries]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Add or Update weight entry
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    try {
      if (editingEntry) {
        await api.put(`/api/weight/${editingEntry._id}`, {
          weight: parseFloat(formData.weight),
          notes: formData.notes || null,
          date: formData.date
        }, {
          headers: { "x-auth-token": getToken() }
        });
        setSuccess("Weight entry updated successfully!");
      } else {
        await api.post("/api/weight/add", {
          weight: parseFloat(formData.weight),
          notes: formData.notes || null,
          date: formData.date
        }, {
          headers: { "x-auth-token": getToken() }
        });
        setSuccess("Weight entry added successfully!");
      }
      
      resetForm();
      fetchWeightEntries();
      fetchUserProfile();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save weight entry");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (entry) => {
    setEditingEntry(entry);
    setFormData({
      weight: entry.weight,
      date: entry.date ? entry.date.split('T')[0] : new Date().toISOString().split('T')[0],
      notes: entry.notes || ""
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this weight entry?")) {
      setLoading(true);
      try {
        await api.delete(`/api/weight/${id}`, {
          headers: { "x-auth-token": getToken() }
        });
        setSuccess("Weight entry deleted successfully!");
        fetchWeightEntries();
        fetchUserProfile();
        setTimeout(() => setSuccess(""), 3000);
      } catch (err) {
        setError("Failed to delete weight entry");
      } finally {
        setLoading(false);
      }
    }
  };

  const resetForm = () => {
    setShowModal(false);
    setEditingEntry(null);
    setFormData({
      weight: "",
      date: new Date().toISOString().split('T')[0],
      notes: ""
    });
  };

  // Filter entries by search term
  const filteredEntries = weightEntries.filter(entry => 
    entry.notes?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    new Date(entry.date).toLocaleDateString().includes(searchTerm)
  );

  // Calculate statistics from filtered entries
  const latestWeight = filteredEntries[0]?.weight || stats.currentWeight;
  const oldestWeight = filteredEntries[filteredEntries.length - 1]?.weight || stats.startWeight;
  const totalLost = oldestWeight - latestWeight;
  const totalLostPercent = oldestWeight > 0 ? ((totalLost / oldestWeight) * 100).toFixed(1) : 0;
  const goalProgress = ((stats.startWeight - latestWeight) / (stats.startWeight - stats.goalWeight) * 100).toFixed(1);
  const averageWeeklyLoss = filteredEntries.length > 1 ? (totalLost / (filteredEntries.length / 2)).toFixed(1) : 0;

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
                  <span className="text-orange-500">Weight</span>
                  <span className="text-green-600">Log</span>
                </h1>
              </div>
            </div>
            
            <button 
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-2 rounded-xl hover:shadow-lg transition-all"
            >
              <FaPlus /> Add Weight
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

        {/* STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-5 text-white shadow-lg">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-blue-100 text-sm">Current Weight</p>
                <p className="text-3xl font-bold mt-1">{latestWeight || stats.currentWeight} <span className="text-lg">kg</span></p>
              </div>
              <FaWeight className="text-3xl text-blue-200" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-5 text-white shadow-lg">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-green-100 text-sm">Total Lost</p>
                <p className="text-3xl font-bold mt-1">
                  {totalLost > 0 ? `-${totalLost.toFixed(1)}` : totalLost < 0 ? `+${Math.abs(totalLost).toFixed(1)}` : '0'} <span className="text-lg">kg</span>
                </p>
                <p className="text-green-100 text-xs mt-1">{totalLostPercent}% body weight</p>
              </div>
              {totalLost > 0 ? <FaArrowDown className="text-3xl text-green-200" /> : totalLost < 0 ? <FaArrowUp className="text-3xl text-green-200" /> : <FaWeight className="text-3xl text-green-200" />}
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-5 text-white shadow-lg">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-orange-100 text-sm">Goal Progress</p>
                <p className="text-3xl font-bold mt-1">{Math.min(Math.max(goalProgress, 0), 100)}%</p>
                <p className="text-orange-100 text-xs mt-1">{stats.goalWeight} kg goal</p>
              </div>
              <FaMedal className="text-3xl text-orange-200" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-5 text-white shadow-lg">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-purple-100 text-sm">Weekly Avg Loss</p>
                <p className="text-3xl font-bold mt-1">{Math.abs(averageWeeklyLoss)} <span className="text-lg">kg</span></p>
                <p className="text-purple-100 text-xs mt-1">per week</p>
              </div>
              <FaChartLine className="text-3xl text-purple-200" />
            </div>
          </div>
        </div>

        {/* PROGRESS BAR TOWARD GOAL */}
        <div className="bg-white rounded-2xl shadow-lg p-5 mb-6">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-gray-800">Progress Toward Goal</h3>
            <span className="text-sm text-gray-500">{stats.startWeight}kg → {stats.goalWeight}kg</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div 
              className="bg-gradient-to-r from-orange-500 to-green-500 h-3 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(Math.max(goalProgress, 0), 100)}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-2">
            {latestWeight > stats.goalWeight ? `${(latestWeight - stats.goalWeight).toFixed(1)}kg to go` : "Goal achieved! 🎉"}
          </p>
        </div>

        {/* SEARCH & FILTER */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-xs">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by date or notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
            />
          </div>
          <div className="flex gap-2">
            {[7, 14, 30, 60, 90].map(days => (
              <button
                key={days}
                onClick={() => setFilterDays(days)}
                className={`px-3 py-1.5 rounded-lg transition ${
                  filterDays === days 
                    ? "bg-orange-500 text-white" 
                    : "bg-white text-gray-600 hover:bg-gray-100"
                }`}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading && weightEntries.length === 0 ? (
          <div className="flex justify-center items-center py-20 bg-white rounded-2xl">
            <FaSpinner className="animate-spin text-3xl text-orange-500" />
          </div>
        ) : (
          /* WEIGHT ENTRIES TABLE */
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-5 py-3 text-left text-sm font-semibold text-gray-600">Date</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold text-gray-600">Weight (kg)</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold text-gray-600">Change</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold text-gray-600">Notes</th>
                    <th className="px-5 py-3 text-center text-sm font-semibold text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredEntries.length > 0 ? (
                    filteredEntries.map((entry, index) => {
                      const prevWeight = filteredEntries[index + 1]?.weight || entry.weight;
                      const change = prevWeight - entry.weight;
                      const changePercent = prevWeight > 0 ? ((change / prevWeight) * 100).toFixed(1) : 0;
                      
                      return (
                        <tr key={entry._id} className="hover:bg-gray-50 transition group">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2">
                              <FaCalendarAlt className="text-gray-400 text-sm" />
                              <span className="text-gray-700">{new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <span className="font-semibold text-gray-800">{entry.weight}</span>
                          </td>
                          <td className="px-5 py-3">
                            {index < filteredEntries.length - 1 ? (
                              <span className={`flex items-center gap-1 text-sm ${change > 0 ? 'text-green-500' : change < 0 ? 'text-red-500' : 'text-gray-400'}`}>
                                {change > 0 ? <FaArrowDown /> : change < 0 ? <FaArrowUp /> : null}
                                {change !== 0 ? `${change > 0 ? '-' : '+'}${Math.abs(change).toFixed(1)}kg (${Math.abs(changePercent)}%)` : '—'}
                              </span>
                            ) : (
                              <span className="text-gray-400 text-sm">—</span>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <span className="text-gray-500 text-sm">{entry.notes || '—'}</span>
                          </td>
                          <td className="px-5 py-3 text-center">
                            <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition">
                              <button 
                                onClick={() => handleEdit(entry)}
                                className="text-gray-400 hover:text-blue-500 transition"
                              >
                                <FaEdit />
                              </button>
                              <button 
                                onClick={() => handleDelete(entry._id)}
                                className="text-gray-400 hover:text-red-500 transition"
                              >
                                <FaTrash />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-5 py-12 text-center text-gray-400">
                        <FaWeight className="text-4xl mx-auto mb-3" />
                        <p>No weight entries found</p>
                        <button 
                          onClick={() => setShowModal(true)}
                          className="mt-3 text-orange-500 hover:underline"
                        >
                          Add your first weight entry →
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TIPS SECTION */}
        <div className="mt-6 bg-gradient-to-r from-orange-50 to-green-50 rounded-2xl p-5">
          <h3 className="font-semibold text-gray-800 mb-3">💡 Weight Tracking Tips</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="flex items-center gap-2">
              <FaClock className="text-orange-500" />
              <span className="text-gray-600">Weigh yourself at the same time each day</span>
            </div>
            <div className="flex items-center gap-2">
              <FaWeight className="text-green-500" />
              <span className="text-gray-600">Use the same scale every time</span>
            </div>
            <div className="flex items-center gap-2">
              <FaChartLine className="text-blue-500" />
              <span className="text-gray-600">Focus on weekly trends, not daily fluctuations</span>
            </div>
          </div>
        </div>

      </div>

      {/* ADD/EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full">
            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-xl font-bold text-gray-800">
                {editingEntry ? "Edit Weight Entry" : "Add Weight Entry"}
              </h2>
              <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
                <FaTimes />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Weight (kg) *</label>
                <input
                  type="number"
                  step="0.1"
                  name="weight"
                  value={formData.weight}
                  onChange={handleChange}
                  placeholder="e.g., 70.5"
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                  required
                />
              </div>
              
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Date</label>
                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                  required
                />
              </div>
              
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Notes (Optional)</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Add a note about this entry..."
                  rows="2"
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 resize-none"
                />
              </div>
              
              <div className="flex gap-3 pt-3">
                <button
                  type="submit"
                  disabled={loading}
                  className={`flex-1 bg-gradient-to-r from-orange-500 to-orange-600 text-white py-2 rounded-xl font-semibold hover:shadow-lg transition ${loading ? "opacity-70 cursor-not-allowed" : ""}`}
                >
                  {loading ? <FaSpinner className="animate-spin inline mr-1" /> : <FaSave className="inline mr-1" />}
                  {editingEntry ? "Update" : "Save"} Entry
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

export default WeightLog;