import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { setToken } from "../utils/auth";
import { 
  FaEnvelope, FaLock, FaEye, FaEyeSlash, FaUser, FaRuler, FaWeight, FaBullseye, FaFire,
  FaArrowLeft
} from "react-icons/fa";

const Auth = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    height: "",
    weight: "",
    goal: "maintain",
    goalWeight: "",
    healthNotes: ""
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  // Register User
  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await api.post("/api/auth/register", {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        height: parseFloat(formData.height),
        weight: parseFloat(formData.weight),
        goal: formData.goal,
        goalWeight: formData.goalWeight ? parseFloat(formData.goalWeight) : null,
        healthNotes: formData.healthNotes || null
      });

      if (response.data.success) {
        setToken(response.data.token);
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Login User
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await api.post("/api/auth/login", {
        email: formData.email,
        password: formData.password
      });

      if (response.data.success) {
        setToken(response.data.token);
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    if (isLogin) {
      handleLogin(e);
    } else {
      handleRegister(e);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setShowPassword(false);
    setError("");
    // Reset form when toggling
    setFormData({
      name: "",
      email: "",
      password: "",
      height: "",
      weight: "",
      goal: "maintain",
      goalWeight: "",
      healthNotes: ""
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-green-50 flex flex-col">
      
      {/* Header Navigation */}
      <div className="bg-white/80 backdrop-blur-sm shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
              <FaFire className="text-2xl text-orange-500" />
              <h1 className="text-2xl font-bold">
                <span className="text-black">Calorie</span>
                <span className="text-green-600">Forge</span>
              </h1>
            </div>
            <button 
              onClick={() => navigate("/")}
              className="flex items-center gap-2 text-gray-600 hover:text-orange-500 transition text-sm font-medium"
            >
              <FaArrowLeft /> Back to Home
            </button>
          </div>
        </div>
      </div>

      {/* Main Content - Centered with proper spacing */}
    <div className="flex-1 flex items-start justify-center px-4 sm:px-6 lg:px-8 pt-8 pb-12">
        <div className="w-full max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row items-start justify-between gap-8 lg:gap-12">
            
            {/* Left Side - Welcome Message */}
            <div className="lg:w-1/2 w-full">
              <div className="max-w-md mx-auto lg:mx-0 text-center lg:text-left">
                <h2 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-4">
                  {isLogin ? (
                    <>Welcome Back to <span className="text-orange-500">CalorieForge</span></>
                  ) : (
                    <>Join <span className="text-green-600">CalorieForge</span> Today</>
                  )}
                </h2>
                <p className="text-gray-500 text-base sm:text-lg mb-8">
                  {isLogin 
                    ? "Log in to continue your fitness journey and track your progress."
                    : "Create your account and start your AI-powered fitness journey."
                  }
                </p>
                <div className="hidden lg:block space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-white/50 rounded-xl">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-green-600 text-sm">✓</span>
                    </div>
                    <span className="text-gray-700 text-sm">Get personalized AI diet plans</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-white/50 rounded-xl">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-green-600 text-sm">✓</span>
                    </div>
                    <span className="text-gray-700 text-sm">Adaptive workouts tailored to you</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-white/50 rounded-xl">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-green-600 text-sm">✓</span>
                    </div>
                    <span className="text-gray-700 text-sm">Track progress with beautiful charts</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side - Auth Card */}
         <div className="lg:w-1/2 w-full max-w-md mx-auto lg:mx-0 lg:-mt-4">
              <div className="bg-white rounded-2xl shadow-xl p-5 sm:p-6">
                
                {/* Toggle Buttons */}
                <div className="flex gap-2 p-1 bg-gray-100 rounded-xl mb-8">
                  <button
                    onClick={() => setIsLogin(true)}
                    className={`flex-1 py-2.5 rounded-lg font-semibold transition-all duration-200 ${
                      isLogin 
                        ? "bg-orange-500 text-white shadow-md" 
                        : "text-gray-500 hover:text-orange-500"
                    }`}
                  >
                    Login
                  </button>
                  <button
                    onClick={() => setIsLogin(false)}
                    className={`flex-1 py-2.5 rounded-lg font-semibold transition-all duration-200 ${
                      !isLogin 
                        ? "bg-green-500 text-white shadow-md" 
                        : "text-gray-500 hover:text-green-500"
                    }`}
                  >
                    Sign Up
                  </button>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="mb-6 p-3 bg-red-100 text-red-600 rounded-xl text-sm">
                    {error}
                  </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit}>
                  
                  {/* Register Only Fields - Compact Version */}
                  {!isLogin && (
                    <div className="space-y-3 mb-4 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                      <div>
                        <label className="block text-gray-600 text-xs font-medium mb-1">Full Name</label>
                        <div className="relative">
                          <FaUser className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs" />
                          <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Enter Your Full Name"
                            className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
                            required
                          />
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <div className="flex-1">
                          <label className="block text-gray-600 text-xs font-medium mb-1">Height (cm)</label>
                          <div className="relative">
                            <FaRuler className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs" />
                            <input
                              type="number"
                              name="height"
                              value={formData.height}
                              onChange={handleChange}
                              placeholder="175"
                              className="w-full pl-9 pr-2 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
                              required
                            />
                          </div>
                        </div>
                        <div className="flex-1">
                          <label className="block text-gray-600 text-xs font-medium mb-1">Weight (kg)</label>
                          <div className="relative">
                            <FaWeight className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs" />
                            <input
                              type="number"
                              name="weight"
                              value={formData.weight}
                              onChange={handleChange}
                              placeholder="70"
                              className="w-full pl-9 pr-2 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
                              required
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-gray-600 text-xs font-medium mb-1">Fitness Goal</label>
                        <div className="relative">
                          <FaBullseye className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs" />
                          <select
                            name="goal"
                            value={formData.goal}
                            onChange={handleChange}
                            className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition appearance-none bg-white"
                          >
                            <option value="lose">🔥 Lose Weight</option>
                            <option value="maintain">💪 Maintain Weight</option>
                            <option value="gain">🍗 Gain Weight / Muscle</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-gray-600 text-xs font-medium mb-1">Goal Weight (kg - Optional)</label>
                        <input
                          type="number"
                          name="goalWeight"
                          value={formData.goalWeight}
                          onChange={handleChange}
                          placeholder="e.g., 65"
                          className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
                        />
                      </div>

                      <div>
                        <label className="block text-gray-600 text-xs font-medium mb-1">Health Notes (Optional)</label>
                        <textarea
                          name="healthNotes"
                          value={formData.healthNotes}
                          onChange={handleChange}
                          placeholder="e.g., Lower back pain, Vitamin D deficiency..."
                          rows="2"
                          className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition resize-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Email Field */}
                  <div className={!isLogin ? "mb-4" : "mb-5"}>
                    <label className="block text-gray-600 text-sm font-medium mb-1.5">Email</label>
                    <div className="relative">
                      <FaEnvelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm" />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="Enter Your Email"
                        className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 transition"
                        required
                      />
                    </div>
                  </div>

                  {/* Password Field */}
                  <div className={!isLogin ? "mb-6" : "mb-7"}>
                    <label className="block text-gray-600 text-sm font-medium mb-1.5">Password</label>
                    <div className="relative">
                      <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm" />
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder={isLogin ? "Enter Your Password" : "Create a Password (min 6 characters)"}
                        className="w-full pl-10 pr-12 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 transition"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-orange-500"
                      >
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                    {!isLogin && (
                      <p className="text-xs text-gray-400 mt-1.5">Password must be at least 6 characters</p>
                    )}
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-3.5 rounded-xl font-semibold transition shadow-md ${
                      isLogin 
                        ? "bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white"
                        : "bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white"
                    } ${loading ? "opacity-70 cursor-not-allowed" : ""}`}
                  >
                    {loading ? "Processing..." : (isLogin ? "Login" : "Sign Up")}
                  </button>
                </form>

                {/* Toggle Link at Bottom */}
                <div className="mt-8 text-center pt-5 border-t border-gray-100">
                  <p className="text-gray-500 text-sm">
                    {isLogin ? "Don't have an account?" : "Already have an account?"}
                    <button
                      onClick={toggleMode}
                      className={`ml-1.5 font-semibold hover:underline transition ${
                        isLogin ? "text-green-500 hover:text-green-600" : "text-orange-500 hover:text-orange-600"
                      }`}
                    >
                      {isLogin ? "Sign up" : "Log in"}
                    </button>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center py-6 text-gray-400 text-sm">
        <p>© 2026 CalorieForge. All rights reserved.</p>
      </footer>

      {/* Custom Scrollbar Styles */}
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #c1c1c1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #a8a8a8;
        }
      `}</style>
    </div>
  );
};

export default Auth;