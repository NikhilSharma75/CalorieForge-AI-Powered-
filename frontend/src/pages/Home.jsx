import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { clearToken, isLoggedIn as hasValidSession } from "../utils/auth";
import { 
  FaFire, FaHome, FaTachometerAlt, FaUtensils, 
  FaWeight, FaDumbbell, FaBrain, FaChartLine, FaInfoCircle, 
  FaSignInAlt, FaUserPlus, FaAppleAlt, FaRobot, FaLock, 
  FaArrowRight, FaCheckCircle, FaUser, FaSignOutAlt
} from "react-icons/fa";

const Home = () => {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState("home");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Check login status
  useEffect(() => {
    setIsLoggedIn(hasValidSession());
  }, []);

  const handleLogout = () => {
    clearToken();
    setIsLoggedIn(false);
    navigate("/");
  };

  // Navigation items - conditional based on login status
  const getNavItems = () => {
    const publicItems = [
      { id: "home", name: "Home", icon: FaHome, path: "/" },
      { id: "about", name: "About Us", icon: FaInfoCircle, path: "/about" },
    ];
    
    const protectedItems = [
      { id: "dashboard", name: "Dashboard", icon: FaTachometerAlt, path: "/dashboard" },
      { id: "food-log", name: "Food Log", icon: FaUtensils, path: "/food-log" },
      { id: "weight-log", name: "Weight Log", icon: FaWeight, path: "/weight-log" },
      { id: "workouts", name: "Workouts", icon: FaDumbbell, path: "/workout-log" },
      { id: "ai-diet", name: "AI Diet", icon: FaBrain, path: "/ai-diet" },
      { id: "progress", name: "Progress", icon: FaChartLine, path: "/progress" },
    ];
    
    if (isLoggedIn) {
      return [...publicItems, ...protectedItems];
    }
    return publicItems;
  };

  const navItems = getNavItems();

  const handleNavClick = (id, path) => {
    setActiveNav(id);
    navigate(path);
  };

  return (
    <div className="min-h-screen bg-white">
      
      {/* HEADER - MODERN WITH SIDE SPACING */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Logo */}
            <div className="flex items-center gap-2 cursor-pointer shrink-0" onClick={() => navigate("/")}>
              <FaFire className="text-2xl text-orange-500" />
              <span className="text-2xl font-bold">
                <span className="text-black">Calorie</span>
                <span className="text-green-600">Forge</span>
              </span>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id, item.path)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                    activeNav === item.id
                      ? "bg-green-100 text-green-700"
                      : "text-gray-600 hover:bg-gray-100 hover:text-green-600"
                  }`}
                >
                  <item.icon className={`text-sm ${activeNav === item.id ? "text-green-600" : "text-gray-400"}`} />
                  {item.name}
                </button>
              ))}
            </nav>

            {/* Right Side - Auth Buttons */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {isLoggedIn ? (
                <>
                  <button 
                    onClick={() => navigate("/dashboard")}
                    className="hidden sm:flex items-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-1.5 rounded-full text-sm font-medium hover:shadow-md transition-all"
                  >
                    <FaUser size={12} /> Dashboard
                  </button>
                  <button 
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 text-red-600 hover:bg-red-50 px-2 sm:px-3 py-1.5 rounded-lg transition text-sm font-medium"
                  >
                    <FaSignOutAlt /> <span className="hidden sm:inline">Logout</span>
                  </button>
                </>
              ) : (
                <>
                  <button 
                    onClick={() => navigate("/login")}
                    className="flex items-center gap-1.5 text-green-600 hover:bg-green-50 px-2 sm:px-3 py-1.5 rounded-lg transition text-sm font-medium"
                  >
                    <FaSignInAlt /> <span className="hidden sm:inline">Log In</span>
                  </button>
                  <button 
                    onClick={() => navigate("/register")}
                    className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white px-3 sm:px-4 py-1.5 rounded-full transition text-sm font-medium shadow-sm"
                  >
                    <FaUserPlus /> <span className="hidden sm:inline">Sign Up</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation - Scrollable (only show if logged in or has items) */}
      {navItems.length > 1 && (
        <div className="lg:hidden bg-white border-b border-gray-100 sticky top-16 z-40">
          <div className="overflow-x-auto">
            <div className="flex gap-1 px-4 py-2 min-w-max">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id, item.path)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition ${
                    activeNav === item.id
                      ? "bg-green-100 text-green-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <item.icon className="text-sm text-gray-400" />
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* HERO SECTION */}
      <div className="text-center py-16 sm:py-20 px-4 sm:px-6 bg-gradient-to-b from-orange-50 to-white">
        <div className="max-w-4xl mx-auto">
          <p className="text-orange-500 font-semibold text-sm tracking-wider mb-3 flex items-center justify-center gap-1">
            <FaFire className="text-orange-500" /> AI-POWERED FITNESS PLATFORM
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
            Forge Your Best Body. <span className="text-orange-500">Every Day.</span>
          </h1>
          <p className="text-gray-500 max-w-2xl mx-auto mt-4 text-base sm:text-lg px-4">
            CalorieForge combines smart tracking, personalized nutrition and adaptive workouts — all powered by free-tier AI.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
            {!isLoggedIn && (
              <button 
                onClick={() => navigate("/register")}
                className="flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-full font-semibold transition shadow-md"
              >
                Start Your Journey <FaArrowRight />
              </button>
            )}
            <button 
              onClick={() => navigate("/about")}
              className="flex items-center justify-center gap-2 border-2 border-green-500 text-green-600 hover:bg-green-50 hover:border-green-600 px-6 py-2.5 rounded-full font-semibold transition"
            >
              Learn More
            </button>
          </div>

          <p className="text-gray-400 text-sm mt-8 flex items-center justify-center gap-1">
            <FaCheckCircle className="text-green-500" /> 🏆 10K+ Forgers Trust CalorieForge
          </p>
        </div>
      </div>

      {/* FEATURES GRID */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          
          <div 
            className="text-center p-6 rounded-xl hover:shadow-lg transition-all hover:-translate-y-1 group cursor-pointer" 
            onClick={() => isLoggedIn ? navigate("/food-log") : navigate("/login")}
          >
            <div className="w-12 h-12 bg-orange-100 group-hover:bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 transition">
              <FaAppleAlt className="text-xl text-orange-500 group-hover:text-green-600 transition" />
            </div>
            <h3 className="font-bold text-gray-800">Smart Calorie Tracking</h3>
            <p className="text-gray-500 text-sm mt-1">Log meals in seconds and get instant insights.</p>
          </div>

          <div 
            className="text-center p-6 rounded-xl hover:shadow-lg transition-all hover:-translate-y-1 group cursor-pointer" 
            onClick={() => isLoggedIn ? navigate("/ai-diet") : navigate("/login")}
          >
            <div className="w-12 h-12 bg-orange-100 group-hover:bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 transition">
              <FaBrain className="text-xl text-orange-500 group-hover:text-green-600 transition" />
            </div>
            <h3 className="font-bold text-gray-800">AI Diet Plans</h3>
            <p className="text-gray-500 text-sm mt-1">Personalized meal plans based on your goals.</p>
          </div>

          <div 
            className="text-center p-6 rounded-xl hover:shadow-lg transition-all hover:-translate-y-1 group cursor-pointer" 
            onClick={() => isLoggedIn ? navigate("/ai-workout") : navigate("/login")}
          >
            <div className="w-12 h-12 bg-orange-100 group-hover:bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 transition">
              <FaDumbbell className="text-xl text-orange-500 group-hover:text-green-600 transition" />
            </div>
            <h3 className="font-bold text-gray-800">Adaptive Workouts</h3>
            <p className="text-gray-500 text-sm mt-1">Workouts that adapt to your fitness level.</p>
          </div>

          <div 
            className="text-center p-6 rounded-xl hover:shadow-lg transition-all hover:-translate-y-1 group cursor-pointer" 
            onClick={() => isLoggedIn ? navigate("/progress") : navigate("/login")}
          >
            <div className="w-12 h-12 bg-orange-100 group-hover:bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 transition">
              <FaChartLine className="text-xl text-orange-500 group-hover:text-green-600 transition" />
            </div>
            <h3 className="font-bold text-gray-800">Progress Visualization</h3>
            <p className="text-gray-500 text-sm mt-1">Track your progress with beautiful charts.</p>
          </div>

          <div className="text-center p-6 rounded-xl hover:shadow-lg transition-all hover:-translate-y-1 group">
            <div className="w-12 h-12 bg-orange-100 group-hover:bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 transition">
              <FaRobot className="text-xl text-orange-500 group-hover:text-green-600 transition" />
            </div>
            <h3 className="font-bold text-gray-800">100% Free AI</h3>
            <p className="text-gray-500 text-sm mt-1">Powered by OpenRouter free-tier models.</p>
          </div>

          <div className="text-center p-6 rounded-xl hover:shadow-lg transition-all hover:-translate-y-1 group">
            <div className="w-12 h-12 bg-orange-100 group-hover:bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 transition">
              <FaLock className="text-xl text-orange-500 group-hover:text-green-600 transition" />
            </div>
            <h3 className="font-bold text-gray-800">Privacy First</h3>
            <p className="text-gray-500 text-sm mt-1">Your data stays private and secure.</p>
          </div>
        </div>
      </div>

     

      {/* BOTTOM CTA */}
      <div className="text-center py-12 sm:py-16 px-4 sm:px-6 border-t border-orange-200 bg-gradient-to-r from-orange-50 via-white to-green-50">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-3">Ready to Forge Your Best Body?</h2>
          <p className="text-gray-500 text-sm">Join 10,000+ forgers transforming their lives with AI-powered fitness.</p>
          {!isLoggedIn ? (
            <button 
              onClick={() => navigate("/register")}
              className="mt-6 flex items-center justify-center gap-2 mx-auto bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-6 sm:px-8 py-2.5 rounded-full font-semibold transition shadow-md"
            >
              Start Your Journey — It's Free <FaArrowRight />
            </button>
          ) : (
            <button 
              onClick={() => navigate("/dashboard")}
              className="mt-6 flex items-center justify-center gap-2 mx-auto bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-6 sm:px-8 py-2.5 rounded-full font-semibold transition shadow-md"
            >
              Go to Dashboard <FaArrowRight />
            </button>
          )}
        </div>
      </div>

    </div>
  );
};

export default Home;