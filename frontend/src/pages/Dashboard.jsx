import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { clearToken, getToken } from "../utils/auth";
import { FaFire, FaUser, FaUtensils, FaWeight, FaChartLine, FaDumbbell, FaAppleAlt, FaHeartbeat, FaBrain, FaArrowRight, FaTrophy, FaChartBar, FaSpinner, FaSignOutAlt, FaHistory, FaLeaf, FaHome, FaInfoCircle, FaRobot, FaStar } from "react-icons/fa";

const Dashboard = () => {
  const navigate = useNavigate();
  const [greeting, setGreeting] = useState("");
  const [activePage, setActivePage] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Dashboard data state
  const [dashboardData, setDashboardData] = useState({
    today: { calories: 0, protein: 0, carbs: 0, fat: 0, dailyGoal: 2000, remaining: 2000, percentage: 0, weight: null, mealsCount: 0 },
    weekly: { totalCalories: 0, avgDailyCalories: 0, data: [] },
    weight: { current: 0, start: 0, change: 0, changePercent: 0 },
    goal: { progress: 0, message: "", target: 0, current: 0 },
    streak: { current: 0, message: "" },
    ai: { confidence: 0, message: "" },
    user: { name: "", height: 0, weight: 0, goal: "" },
    recentMeals: []
  });


  // Navigation items for header
  const navItems = [
    { id: "dashboard", name: "Dashboard", icon: FaHome, path: "/dashboard" },
    { id: "food-log", name: "Food Log", icon: FaUtensils, path: "/food-log" },
    { id: "weight-log", name: "Weight Log", icon: FaWeight, path: "/weight-log" },
    { id: "workouts", name: "Workouts", icon: FaDumbbell, path: "/workout-log" },
    { id: "ai-diet", name: "AI Diet", icon: FaBrain, path: "/ai-diet" },
    { id: "ai-workout", name: "AI Workout", icon: FaRobot, path: "/ai-workout" },
    { id: "progress", name: "Progress", icon: FaChartLine, path: "/progress" },
    { id: "saved-plans", name: "Saved Plans", icon: FaStar, path: "/saved-plans" },
    { id: "about", name: "About", icon: FaInfoCircle, path: "/about" },
  ];

  // Fetch dashboard stats
  const fetchDashboardStats = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/dashboard/stats", {
        headers: { "x-auth-token": getToken() }
      });
      
      if (response.data.success) {
        setDashboardData(response.data.data);
      }
    } catch (err) {
      console.error("Dashboard error:", err);
      setError("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good Morning");
    else if (hour < 18) setGreeting("Good Afternoon");
    else setGreeting("Good Evening");
    
    fetchDashboardStats();
  }, []);

  const handleLogout = () => {
    clearToken();
    navigate("/login");
  };

  const handleNavClick = (id, path) => {
    setActivePage(id);
    navigate(path);
  };

  // Stats cards data
  const stats = [
    { 
      title: "Current Weight", 
      value: dashboardData.weight.current?.toFixed(1) || "—", 
      unit: "kg", 
      change: dashboardData.weight.change > 0 ? `+${dashboardData.weight.change}` : dashboardData.weight.change,
      changeType: dashboardData.weight.change < 0 ? "loss" : "gain", 
      icon: FaWeight, 
      color: "orange" 
    },
    { 
      title: "Goal Progress", 
      value: Math.round(dashboardData.goal.progress), 
      unit: "%", 
      change: `${Math.round(dashboardData.goal.progress)}% complete`,
      changeType: "gain", 
      icon: FaTrophy, 
      color: "green" 
    },
    { 
      title: "Daily Calories", 
      value: dashboardData.today.calories.toLocaleString(), 
      unit: "kcal", 
      target: `${dashboardData.today.dailyGoal}`, 
      icon: FaAppleAlt, 
      color: "orange" 
    },
    { 
      title: "AI Confidence", 
      value: dashboardData.ai.confidence, 
      unit: "%", 
      status: dashboardData.ai.confidence > 85 ? "Excellent" : dashboardData.ai.confidence > 70 ? "Good" : "Building",
      icon: FaBrain, 
      color: "blue" 
    },
  ];

  const recentMeals = dashboardData.recentMeals?.slice(0, 4).map(meal => ({
    name: meal.name,
    calories: meal.calories,
    
    type: meal.mealType,
    icon: meal.mealType === "breakfast" ? "" : meal.mealType === "lunch" ? "" : meal.mealType === "snack" ? "" : ""
  })) || [];

  const quickStats = {
    todayCalories: dashboardData.today.calories,
    todayPercentage: dashboardData.today.percentage,
    currentWeight: dashboardData.weight.current
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      
      {/* MODERN HEADER WITH ALL NAVIGATION */}
      <header className="bg-white/95 backdrop-blur-md shadow-md sticky top-0 z-50 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Top row - Logo and User Actions */}
          <div className="flex justify-between items-center py-3">
            {/* Logo */}
            <div className="flex items-center gap-2 cursor-pointer group" onClick={() => navigate("/")}>
              <FaFire className="text-2xl text-orange-500 group-hover:text-orange-600 transition-colors" />
              <h1 className="text-xl font-bold">
                <span className="text-gray-900">Calorie</span>
                <span className="text-green-600">Forge</span>
              </h1>
            </div>
            
            {/* User Actions */}
            <div className="flex items-center gap-3">
              <button 
                onClick={() => navigate("/profile")}
                className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-3 py-1.5 rounded-xl hover:bg-orange-50 hover:border-orange-200 hover:text-orange-600 transition-all duration-200"
              >
                <FaUser className="text-sm" />
                <span className="hidden sm:inline text-sm font-medium">Profile</span>
              </button>
              <button 
                onClick={handleLogout}
                className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 px-3 py-1.5 rounded-xl hover:bg-red-100 hover:border-red-300 transition-all duration-200"
              >
                <FaSignOutAlt className="text-sm" />
                <span className="hidden sm:inline text-sm font-medium">Logout</span>
              </button>
            </div>
          </div>
          
          {/* Navigation Bar - All pages */}
          <div className="border-t border-gray-100">
            <nav className="flex overflow-x-auto py-2 gap-1 scrollbar-hide">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id, item.path)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                    activePage === item.id
                      ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md"
                      : "text-gray-600 hover:bg-gray-100 hover:text-orange-500"
                  }`}
                >
                  <item.icon className="text-sm" />
                  {item.name}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {/* GREETING SECTION */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">
                {greeting}, <span className="bg-gradient-to-r from-blue-500 to-green-300 bg-clip-text text-transparent">{dashboardData.user?.name || "Fitness Enthusiast"}</span> 👋
              </h2>
              <p className="text-gray-500 mt-1">Let's forge your best body today!</p>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => navigate("/food-log")}
                className="flex items-center gap-2 bg-blue-400 hover:from-green-600 hover:to-green-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg"
              >
                <FaUtensils /> Log Food
              </button>
              <button 
                onClick={() => navigate("/weight-log")}
                className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg"
              >
                <FaWeight /> Log Weight
              </button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <FaSpinner className="animate-spin text-3xl text-orange-500" />
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl text-center">
            {error}
          </div>
        ) : (
          <>
            {/* STATS CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
              {stats.map((stat, idx) => (
                <div key={idx} className="group relative overflow-hidden bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                  <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-orange-500 to-green-500"></div>
                  <div className="p-5">
                    <div className="flex justify-between items-start mb-3">
                      <p className="text-gray-500 text-sm font-medium">{stat.title}</p>
                      <stat.icon className={`text-xl text-${stat.color}-500`} />
                    </div>
                    <div className="flex items-baseline gap-1">
                      <h3 className="text-3xl font-bold text-gray-800">{stat.value}</h3>
                      <span className="text-gray-500 text-sm">{stat.unit}</span>
                      {stat.target && <span className="text-gray-400 text-sm ml-1">/ {stat.target}</span>}
                    </div>
                    {stat.change && (
                      <p className={`text-sm mt-2 ${stat.changeType === 'loss' ? 'text-green-500' : 'text-orange-500'} font-medium`}>
                        {stat.changeType === 'loss' ? '↓' : '↑'} {stat.change} this week
                      </p>
                    )}
                    {stat.status && <p className="text-sm text-green-500 mt-2 font-medium">{stat.status}</p>}
                  </div>
                  {stat.title === "Goal Progress" && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-100">
                      <div className="h-full bg-gradient-to-r from-orange-500 to-green-500 rounded-full" style={{ width: `${stat.value}%` }}></div>
                    </div>
                  )}
                  {stat.title === "Daily Calories" && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-100">
                      <div className="h-full bg-gradient-to-r from-orange-500 to-green-500 rounded-full" style={{ width: `${quickStats.todayPercentage}%` }}></div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* MAIN CONTENT GRID */}
            <div className="grid lg:grid-cols-3 gap-6 mb-8">
              
              {/* MEAL PLAN SECTION */}
              <div className="lg:col-span-2 bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition-all">
                <div className="bg-blue-400 px-6 py-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <FaUtensils className="text-white text-xl" />
                      <h3 className="text-white font-semibold text-lg">Today's Meals</h3>
                    </div>
                    <button 
                      onClick={() => navigate("/food-log")}
                      className="text-white/90 text-sm hover:text-white flex items-center gap-1 transition"
                    >
                      View All <FaArrowRight className="text-xs" />
                    </button>
                  </div>
                </div>
                <div className="p-5 divide-y divide-gray-100">
                  {recentMeals.length > 0 ? (
                    recentMeals.map((meal, idx) => (
                      <div key={idx} className="flex items-center justify-between py-3 first:pt-0 last:pb-0 group hover:bg-gray-50 px-2 rounded-lg transition">
                        <div className="flex items-center gap-3">
                          <div className="text-2xl">{meal.icon}</div>
                          <div>
                            <p className="font-semibold text-gray-800">{meal.name}</p>
                            <div className="flex items-center gap-3 text-xs text-gray-400">
                              <span className="capitalize">{meal.type}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-orange-500">{meal.calories} kcal</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-400">
                      <FaUtensils className="text-4xl mx-auto mb-3 opacity-50" />
                      <p>No meals logged today</p>
                      <button 
                        onClick={() => navigate("/food-log")}
                        className="mt-2 text-orange-500 hover:underline text-sm"
                      >
                        Log your first meal →
                      </button>
                    </div>
                  )}
                </div>
                <div className="bg-gray-50 px-5 py-3 flex justify-between items-center border-t border-gray-100">
                  <span className="text-gray-600 font-medium">Total Calories</span>
                  <span className="text-xl font-bold text-gray-800">{dashboardData.today.calories} <span className="text-sm text-gray-400">/ {dashboardData.today.dailyGoal} kcal</span></span>
                </div>
              </div>

              {/* STREAK & MOTIVATION SECTION */}
              <div className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition-all">
                <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4">
                  <div className="flex items-center gap-2">
                    <FaFire className="text-white text-xl" />
                    <h3 className="text-white font-semibold text-lg">Your Streak</h3>
                  </div>
                </div>
                <div className="p-5 text-center">
                  <div className="text-5xl font-bold text-orange-500 mb-2">{dashboardData.streak.current}</div>
                  <p className="text-gray-600">days in a row!</p>
                  <p className="text-sm text-gray-400 mt-2">{dashboardData.streak.message}</p>
                  
                  <div className="mt-5 p-4 bg-gradient-to-r from-orange-50 to-green-50 rounded-xl">
                    <FaHeartbeat className="text-orange-500 text-xl mx-auto mb-2" />
                    <p className="text-gray-700 text-sm italic">"Small daily improvements are the key to staggering long-term results."</p>
                    <p className="text-xs text-gray-400 mt-2">Keep pushing! 🔥</p>
                  </div>
                </div>
              </div>
            </div>

            {/* BOTTOM GRID - WEIGHT CHART + AI INSIGHTS */}
            <div className="grid lg:grid-cols-2 gap-6">
              
              {/* WEIGHT CHART */}
              <div className="bg-white rounded-2xl shadow-md p-5 hover:shadow-lg transition-all">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <FaChartLine className="text-orange-500 text-xl" />
                    <h3 className="font-semibold text-gray-800">Weight Progress</h3>
                  </div>
                  <button 
                    onClick={() => navigate("/progress")}
                    className="text-sm text-orange-500 hover:text-orange-600 flex items-center gap-1"
                  >
                    <FaHistory /> History
                  </button>
                </div>
                <div className="h-64 flex items-center justify-center bg-gradient-to-br from-gray-50 to-orange-50 rounded-xl">
                  {dashboardData.weight.history?.values?.length > 0 ? (
                    <div className="w-full p-4">
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Start: {dashboardData.weight.start}kg</span>
                          <span>Current: {dashboardData.weight.current}kg</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div 
                            className="bg-gradient-to-r from-orange-500 to-green-500 h-3 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.max(0, ((dashboardData.weight.start - dashboardData.weight.current) / dashboardData.weight.start) * 100))}%` }}
                          />
                        </div>
                        <p className="text-center text-sm text-gray-500 mt-2">
                          {dashboardData.weight.change > 0 ? `+${dashboardData.weight.change}kg` : dashboardData.weight.change < 0 ? `${dashboardData.weight.change}kg` : "No change"}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <FaChartBar className="text-4xl text-orange-300 mx-auto mb-2" />
                      <p className="text-gray-400 text-sm">📊 Weight Chart</p>
                      <p className="text-xs text-gray-400 mt-1">Log weight to see progress</p>
                    </div>
                  )}
                </div>
              </div>

              {/* AI INSIGHTS */}
              <div className="bg-white rounded-2xl shadow-md p-5 hover:shadow-lg transition-all">
                <div className="flex items-center gap-2 mb-4">
                  <FaBrain className="text-blue-400 text-xl" />
                  <h3 className="font-semibold text-gray-800">AI Insights</h3>
                </div>
                
                <div className="bg-gradient-to-r from-orange-50 to-green-50 rounded-xl p-4 mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">AI Confidence Score</span>
                    <span className="text-xl font-bold text-green-600">{dashboardData.ai.confidence}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-gradient-to-r from-blue-400 to-green-500 h-2 rounded-full" style={{ width: `${dashboardData.ai.confidence}%` }}></div>
                  </div>
                  <p className="text-sm text-gray-700 mt-3">{dashboardData.ai.message}</p>
                </div>

                <div className="flex items-center gap-3">
                  <FaLeaf className="text-green-500 text-lg" />
                  <p className="text-sm text-gray-600">
                    {dashboardData.today.calories > dashboardData.today.dailyGoal 
                      ? "Today's intake is above target. Consider lighter dinner options."
                      : dashboardData.today.calories === 0
                      ? "Start logging your meals to get personalized recommendations!"
                      : "You're on track! Keep up the good work!"}
                  </p>
                </div>
              </div>
            </div>

            {/* QUICK ACTION BANNER */}
            <div className="mt-8 bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-6 text-white shadow-xl">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center">
                    <FaBrain className="text-white text-xl" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-lg">Need a Personalized Plan?</h4>
                    <p className="text-gray-300 text-sm">Get AI-generated diet and workout plans tailored to your goals</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => navigate("/ai-diet")}
                    className="bg-blue-400 hover:bg-orange-600 px-5 py-2 rounded-xl transition text-sm font-medium"
                  >
                    Diet Plan
                  </button>
                  <button 
                    onClick={() => navigate("/ai-workout")}
                    className="bg-green-500 hover:bg-green-600 px-5 py-2 rounded-xl transition text-sm font-medium"
                  >
                    Workout Plan
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Dashboard;