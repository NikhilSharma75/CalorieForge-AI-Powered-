import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { clearToken, getToken } from "../utils/auth";
import { FaFire, FaArrowLeft, FaUser, FaEnvelope, FaLock, FaRuler, FaWeight, FaBullseye, FaSave, FaCamera, FaCheckCircle, FaTimes, FaExclamationTriangle, FaTrash, FaAppleAlt, FaDumbbell, FaChartLine, FaSpinner } from "react-icons/fa";

const ProfileSettings = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("profile");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  
  // Profile state
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    height: "",
    weight: "",
    goal: "maintain",
    goalWeight: "",
    healthNotes: ""
  });

  // Password state
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  // Stats from API
  const [stats, setStats] = useState({
    totalMeals: 0,
    totalWorkouts: 0,
    daysActive: 0
  });


  // Fetch user profile
  const fetchUserProfile = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/auth/me", {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success) {
        const user = response.data.user;
        setProfile({
          name: user.name || "",
          email: user.email || "",
          height: user.height || "",
          weight: user.weight || "",
          goal: user.goal || "maintain",
          goalWeight: user.goalWeight || "",
          healthNotes: user.healthNotes || ""
        });
      }
    } catch (err) {
      console.error("Fetch profile error:", err);
      if (err.response?.status === 401) {
        navigate("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  // Fetch user stats
  const fetchUserStats = async () => {
    try {
      const response = await api.get("/api/dashboard/stats", {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success) {
        setStats({
          totalMeals: response.data.data.weekly?.mealsCount || 0,
          totalWorkouts: 0, // Will be added when workout API is ready
          daysActive: response.data.data.streak?.current || 0
        });
      }
    } catch (err) {
      console.error("Fetch stats error:", err);
    }
  };

  useEffect(() => {
    fetchUserProfile();
    fetchUserStats();
  }, [fetchUserProfile]);

  const handleProfileChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
    setSaveError("");
  };

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  // Update profile
  const saveProfile = async () => {
    setUpdating(true);
    setSaveError("");
    
    try {
      const response = await api.put("/api/auth/profile", {
        name: profile.name,
        height: parseFloat(profile.height),
        weight: parseFloat(profile.weight),
        goal: profile.goal,
        goalWeight: profile.goalWeight ? parseFloat(profile.goalWeight) : null,
        healthNotes: profile.healthNotes || null
      }, {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err) {
      setSaveError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setUpdating(false);
    }
  };

  // Update password
  const updatePassword = async () => {
    if (!passwordData.currentPassword) {
      setSaveError("Please enter your current password");
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setSaveError("Passwords don't match!");
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setSaveError("Password must be at least 6 characters!");
      return;
    }
    
    setUpdating(true);
    try {
      const response = await api.put("/api/auth/password", {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      }, {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success) {
        setShowPasswordModal(false);
        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err) {
      setSaveError(err.response?.data?.message || "Failed to update password");
    } finally {
      setUpdating(false);
    }
  };

  // Delete account
  const deleteAccount = async () => {
    if (!deletePassword) {
      setSaveError("Enter your password to confirm");
      return;
    }
    setUpdating(true);
    try {
      await api.delete("/api/auth/account", { data: { password: deletePassword } });
      clearToken();
      navigate("/");
    } catch (err) {
      setSaveError(err.response?.data?.message || "Failed to delete account");
    } finally {
      setUpdating(false);
      setDeletePassword("");
      setShowDeleteModal(false);
    }
  };

  const getGoalLabel = (goal) => {
    const labels = {
      lose: "🔥 Lose Weight",
      maintain: "💪 Maintain Weight",
      gain: "🍗 Gain Weight / Muscle"
    };
    return labels[goal] || "Maintain Weight";
  };

  // Calculate BMI
  const bmi = profile.height && profile.weight 
    ? (profile.weight / ((profile.height / 100) ** 2)).toFixed(1)
    : null;
  
  const getBMICategory = (bmi) => {
    if (!bmi) return "Unknown";
    if (bmi < 18.5) return { text: "Underweight", color: "text-blue-500" };
    if (bmi < 25) return { text: "Normal weight", color: "text-green-500" };
    if (bmi < 30) return { text: "Overweight", color: "text-orange-500" };
    return { text: "Obese", color: "text-red-500" };
  };

  const bmiCategory = getBMICategory(bmi);
  const bmiPercent = bmi ? Math.min(100, Math.max(0, ((bmi - 15) / 25) * 100)) : 50;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <FaSpinner className="animate-spin text-3xl text-orange-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      
      {/* HEADER */}
      <div className="bg-white/95 backdrop-blur-md shadow-md sticky top-0 z-50 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate("/dashboard")}
                className="flex items-center gap-2 text-gray-600 hover:text-orange-500 transition px-3 py-1.5 rounded-lg hover:bg-orange-50"
              >
                <FaArrowLeft /> Back
              </button>
              <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
                <FaFire className="text-2xl text-orange-500" />
                <h1 className="text-xl font-bold">
                  <span className="text-gray-900">Profile</span>
                  <span className="text-green-600">Settings</span>
                </h1>
              </div>
            </div>
            
            <button 
              onClick={saveProfile}
              disabled={updating}
              className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 text-white px-4 py-2 rounded-xl hover:shadow-lg transition disabled:opacity-50"
            >
              {updating ? <FaSpinner className="animate-spin" /> : <FaSave />} Save Changes
            </button>
          </div>
        </div>
      </div>

      {/* Success/Error Toast */}
      {saveSuccess && (
        <div className="fixed top-20 right-4 z-50 bg-green-500 text-white px-4 py-2 rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <FaCheckCircle /> Profile saved successfully!
        </div>
      )}
      {saveError && (
        <div className="fixed top-20 right-4 z-50 bg-red-500 text-white px-4 py-2 rounded-xl shadow-lg flex items-center gap-2">
          <FaExclamationTriangle /> {saveError}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {/* Profile Header */}
        <div className="bg-white rounded-2xl shadow-md p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative">
              <div className="w-24 h-24 bg-gradient-to-r from-orange-500 to-green-500 rounded-full flex items-center justify-center text-white text-3xl font-bold">
                {profile.name?.charAt(0) || "U"}
              </div>
              <button className="absolute bottom-0 right-0 bg-orange-500 p-1.5 rounded-full text-white hover:bg-orange-600 transition">
                <FaCamera size={12} />
              </button>
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-xl font-bold text-gray-800">{profile.name || "User"}</h2>
              <p className="text-gray-500 text-sm">Member since 2026</p>
              <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
                <span className="bg-green-100 text-green-600 text-xs px-2 py-1 rounded-full">Active Member</span>
                <span className="bg-orange-100 text-orange-600 text-xs px-2 py-1 rounded-full">AI Powered</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-200 pb-2">
          {[
            { id: "profile", label: "👤 Personal Info" },
            { id: "fitness", label: "💪 Fitness Data" },
            { id: "security", label: "🔒 Security" }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl font-semibold transition ${
                activeTab === tab.id 
                  ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md" 
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-2xl shadow-md p-6 sm:p-8">
          
          {/* PERSONAL INFO TAB */}
          {activeTab === "profile" && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Personal Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Full Name</label>
                  <div className="relative">
                    <FaUser className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      name="name"
                      value={profile.name}
                      onChange={handleProfileChange}
                      className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Email</label>
                  <div className="relative">
                    <FaEnvelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="email"
                      name="email"
                      value={profile.email}
                      disabled
                      className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl bg-gray-50 text-gray-500"
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-gray-600 text-sm font-medium mb-1">Health Notes</label>
                  <textarea
                    name="healthNotes"
                    value={profile.healthNotes || ""}
                    onChange={handleProfileChange}
                    placeholder="e.g., Lower back pain, Vitamin D deficiency, Knee injury..."
                    rows="3"
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 resize-none"
                  />
                  <p className="text-xs text-gray-400 mt-1">Used by AI for personalized recommendations</p>
                </div>
              </div>
            </div>
          )}

          {/* FITNESS DATA TAB */}
          {activeTab === "fitness" && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Fitness & Health Metrics</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Height (cm)</label>
                  <div className="relative">
                    <FaRuler className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="number"
                      name="height"
                      value={profile.height}
                      onChange={handleProfileChange}
                      placeholder="e.g., 175"
                      className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Current Weight (kg)</label>
                  <div className="relative">
                    <FaWeight className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="number"
                      name="weight"
                      value={profile.weight}
                      onChange={handleProfileChange}
                      placeholder="e.g., 70"
                      className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Goal Weight (kg)</label>
                  <div className="relative">
                    <FaBullseye className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="number"
                      name="goalWeight"
                      value={profile.goalWeight}
                      onChange={handleProfileChange}
                      placeholder="e.g., 65"
                      className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-gray-600 text-sm font-medium mb-1">Fitness Goal</label>
                  <select
                    name="goal"
                    value={profile.goal}
                    onChange={handleProfileChange}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                  >
                    <option value="lose">🔥 Lose Weight</option>
                    <option value="maintain">💪 Maintain Weight</option>
                    <option value="gain">🍗 Gain Weight / Muscle</option>
                  </select>
                </div>
              </div>

              {/* BMI Display */}
              {bmi && (
                <div className="mt-6 p-4 bg-gradient-to-r from-orange-50 to-green-50 rounded-xl">
                  <div className="flex justify-between items-center flex-wrap gap-3">
                    <div>
                      <p className="text-sm text-gray-500">Your BMI</p>
                      <p className="text-2xl font-bold text-gray-800">{bmi}</p>
                      <p className={`text-xs ${bmiCategory.color}`}>{bmiCategory.text} ✓</p>
                    </div>
                    <div className="w-48">
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>Under</span>
                        <span>Normal</span>
                        <span>Over</span>
                        <span>Obese</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-gradient-to-r from-blue-500 via-green-500 to-red-500 h-2 rounded-full" style={{ width: `${bmiPercent}%` }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECURITY TAB */}
          {activeTab === "security" && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Security Settings</h3>
              
              {/* Change Password Button */}
              <div className="mb-6">
                <button
                  onClick={() => setShowPasswordModal(true)}
                  className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-xl hover:bg-orange-600 transition"
                >
                  <FaLock /> Change Password
                </button>
              </div>

              {/* Delete Account Section */}
              <div className="border-t border-red-200 pt-4">
                <h4 className="font-medium text-red-600 mb-2">Danger Zone</h4>
                <p className="text-sm text-gray-500 mb-3">Once you delete your account, all data will be permanently lost.</p>
                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="flex items-center gap-2 border border-red-500 text-red-500 px-4 py-2 rounded-xl hover:bg-red-50 transition"
                >
                  <FaTrash /> Delete Account
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Account Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <div className="bg-white rounded-xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
              <FaAppleAlt className="text-orange-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400">Total Meals Logged</p>
              <p className="text-xl font-bold text-gray-800">{stats.totalMeals}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <FaDumbbell className="text-green-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400">Current Streak</p>
              <p className="text-xl font-bold text-gray-800">{stats.daysActive} days</p>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <FaChartLine className="text-blue-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400">Goal</p>
              <p className="text-xl font-bold text-gray-800">{getGoalLabel(profile.goal)}</p>
            </div>
          </div>
        </div>

      </div>

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full">
            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-xl font-bold text-gray-800">Change Password</h2>
              <button onClick={() => setShowPasswordModal(false)} className="text-gray-400 hover:text-gray-600">
                <FaTimes />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Current Password</label>
                <input
                  type="password"
                  name="currentPassword"
                  autoComplete="current-password"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">New Password</label>
                <input
                  type="password"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">Confirm New Password</label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordChange}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400"
                />
              </div>
              <button
                onClick={updatePassword}
                disabled={updating}
                className="w-full bg-gradient-to-r from-orange-500 to-orange-600 text-white py-2 rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50"
              >
                {updating ? <FaSpinner className="animate-spin inline mr-1" /> : null}
                Update Password
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full">
            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-xl font-bold text-red-600">Delete Account</h2>
              <button onClick={() => setShowDeleteModal(false)} className="text-gray-400 hover:text-gray-600">
                <FaTimes />
              </button>
            </div>
            <div className="p-5">
              <div className="flex items-center gap-3 mb-4 p-3 bg-red-50 rounded-xl">
                <FaExclamationTriangle className="text-red-500 text-xl" />
                <p className="text-sm text-gray-700">This action cannot be undone. All your data will be permanently deleted.</p>
              </div>
              <label className="block text-gray-600 text-sm font-medium mb-1">Confirm with your password</label>
              <input
                type="password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="w-full px-4 py-2 mb-4 border border-gray-200 rounded-xl focus:outline-none focus:border-red-400"
              />
              <div className="flex gap-3">
                <button
                  onClick={deleteAccount}
                  disabled={updating}
                  className="flex-1 bg-red-500 text-white py-2 rounded-xl font-semibold hover:bg-red-600 transition disabled:opacity-50"
                >
                  {updating ? <FaSpinner className="animate-spin inline mr-1" /> : null}
                  Yes, Delete
                </button>
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 border border-gray-300 text-gray-600 py-2 rounded-xl hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ProfileSettings;