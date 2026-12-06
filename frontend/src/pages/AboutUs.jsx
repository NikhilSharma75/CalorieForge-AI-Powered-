import React from "react";
import { useNavigate } from "react-router-dom";
import { FaFire, FaArrowLeft, FaRocket, FaHeart, FaUsers, FaStar, FaQuoteLeft, FaBullseye, FaLightbulb, FaShieldAlt, FaHandshake, FaCode, FaMobileAlt, FaCloud, FaRobot, FaGithub, FaLinkedin, FaTwitter, FaEnvelope } from "react-icons/fa";

// Social links only show when configured (REACT_APP_GITHUB_URL, ...) - no dead "#" links.
const SOCIAL_LINKS = [
  { label: "GitHub", href: process.env.REACT_APP_GITHUB_URL, className: "text-gray-400 hover:text-orange-500", Icon: FaGithub },
  { label: "LinkedIn", href: process.env.REACT_APP_LINKEDIN_URL, className: "text-gray-400 hover:text-blue-500", Icon: FaLinkedin },
  { label: "Twitter", href: process.env.REACT_APP_TWITTER_URL, className: "text-gray-400 hover:text-blue-400", Icon: FaTwitter },
  { label: "Email", href: process.env.REACT_APP_CONTACT_EMAIL ? `mailto:${process.env.REACT_APP_CONTACT_EMAIL}` : undefined, className: "text-gray-400 hover:text-red-500", Icon: FaEnvelope },
].filter((l) => l.href);

const AboutUs = () => {
  const navigate = useNavigate();

  // Real values - no fake numbers
  const stats = [
    { value: "Active", label: "Growing Community", icon: FaUsers },
    { value: "Free", label: "100% Free AI", icon: FaStar },
    { value: "Secure", label: "Privacy First", icon: FaShieldAlt },
    { value: "Smart", label: "AI-Powered", icon: FaRobot }
  ];

  const values = [
    { icon: FaHeart, title: "Passion for Health", desc: "We genuinely care about your fitness journey", color: "orange" },
    { icon: FaRobot, title: "AI-Powered", desc: "Cutting-edge technology for personalized plans", color: "green" },
    { icon: FaShieldAlt, title: "Privacy First", desc: "Your data is always secure and private", color: "blue" },
    { icon: FaHandshake, title: "Community Driven", desc: "Built with feedback from real users", color: "purple" }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      
      {/* HEADER */}
      <div className="bg-white/95 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate("/dashboard")}
                className="flex items-center gap-2 text-gray-600 hover:text-orange-500 transition px-3 py-1.5 rounded-lg hover:bg-orange-50"
              >
                <FaArrowLeft /> Back
              </button>
              <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
                <div className="w-8 h-8  rounded-lg flex items-center justify-center">
                  <FaFire className="text-orange-500 text-2xl" />
                </div>
                <h1 className="text-2xl font-bold">
                  <span className="text-black">About</span>
                  <span className="text-green-600">Us</span>
                </h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {/* HERO SECTION */}
        <div className="text-center mb-12">
          <div className="w-24 h-24 bg-gradient-to-r from-orange-500 to-green-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <FaRocket className="text-white text-4xl" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-800 mb-4">
            Our Mission: <span className="text-orange-500">Forge Your Best Self</span>
          </h1>
          <p className="text-gray-500 max-w-2xl mx-auto text-lg">
            CalorieForge combines cutting-edge AI technology with fitness knowledge to help you achieve your health goals — completely free.
          </p>
        </div>

        {/* STATS SECTION - No fake numbers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-12">
          {stats.map((stat, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-5 text-center shadow-md hover:shadow-lg transition">
              <stat.icon className="text-3xl text-orange-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* OUR STORY */}
        <div className="bg-white rounded-2xl shadow-md p-6 sm:p-8 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <FaQuoteLeft className="text-orange-500 text-2xl" />
            <h2 className="text-xl font-bold text-gray-800">Our Story</h2>
          </div>
          <div className="space-y-4 text-gray-600 leading-relaxed">
            <p>
              CalorieForge was created to solve a simple problem: <strong className="text-orange-500">fitness guidance shouldn't be expensive or generic</strong>. Personal trainers and nutritionists are costly, and most free apps don't adapt to individual needs.
            </p>
            <p>
              We built CalorieForge as an AI-powered platform that creates <strong className="text-green-500">customized diet and workout plans</strong> based on your unique metrics, goals, and preferences. It's powered by OpenRouter's free-tier AI models, making it accessible to everyone.
            </p>
            <p>
              Our goal is simple: help you track, improve, and achieve your fitness goals with intelligent, personalized guidance — without any cost.
            </p>
          </div>
        </div>

        {/* MISSION & VISION */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl p-6">
            <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center mb-4">
              <FaBullseye className="text-white text-xl" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">Our Mission</h3>
            <p className="text-gray-600">To make personalized, AI-powered fitness guidance accessible to everyone, everywhere — completely free.</p>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6">
            <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mb-4">
              <FaLightbulb className="text-white text-xl" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">Our Vision</h3>
            <p className="text-gray-600">A world where technology and fitness merge seamlessly, empowering everyone to live healthier lives.</p>
          </div>
        </div>

        {/* OUR VALUES */}
        <div className="mb-12">
          <h2 className="text-xl font-bold text-gray-800 text-center mb-6">Our Core Values</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {values.map((value, idx) => {
              const colorClasses = {
                orange: "bg-orange-100 text-orange-600",
                green: "bg-green-100 text-green-600",
                blue: "bg-blue-100 text-blue-600",
                purple: "bg-purple-100 text-purple-600"
              };
              const bgColors = {
                orange: "hover:border-orange-200",
                green: "hover:border-green-200",
                blue: "hover:border-blue-200",
                purple: "hover:border-purple-200"
              };
              return (
                <div key={idx} className={`bg-white rounded-xl p-5 text-center shadow-sm border border-gray-100 hover:shadow-md transition ${bgColors[value.color]}`}>
                  <div className={`w-12 h-12 ${colorClasses[value.color]} rounded-full flex items-center justify-center mx-auto mb-3`}>
                    <value.icon className="text-xl" />
                  </div>
                  <h4 className="font-semibold text-gray-800">{value.title}</h4>
                  <p className="text-xs text-gray-500 mt-1">{value.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* TECHNOLOGY STACK - Real tech used */}
        <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-6 sm:p-8 text-white mb-8">
          <h2 className="text-xl font-bold text-center mb-6">Built With Modern Technology</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="flex flex-col items-center gap-2">
              <FaCode className="text-orange-400 text-3xl" />
              <span className="text-sm">MERN Stack</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <FaRobot className="text-green-400 text-3xl" />
              <span className="text-sm">OpenRouter AI</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <FaMobileAlt className="text-blue-400 text-3xl" />
              <span className="text-sm">Mobile Responsive</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <FaCloud className="text-purple-400 text-3xl" />
              <span className="text-sm">Cloud Hosted</span>
            </div>
          </div>
        </div>

        {/* CALL TO ACTION */}
        <div className="bg-gradient-to-r from-orange-500 to-green-500 rounded-2xl p-8 text-center text-white">
          <h2 className="text-2xl font-bold mb-3">Start Your Journey Today</h2>
          <p className="text-white/90 mb-6">Join CalorieForge and take control of your fitness with AI-powered guidance.</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <button 
              onClick={() => navigate("/register")}
              className="bg-white text-orange-500 px-6 py-2 rounded-xl font-semibold hover:shadow-lg transition"
            >
              Sign Up Free
            </button>
            <button 
              onClick={() => navigate("/dashboard")}
              className="border-2 border-white text-white px-6 py-2 rounded-xl font-semibold hover:bg-white/10 transition"
            >
              Explore Features
            </button>
          </div>
        </div>

      </div>

      {/* FOOTER */}
      <footer className="bg-white border-t border-gray-200 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <FaFire className="text-orange-500 text-xl" />
                <span className="font-bold text-gray-800">CalorieForge</span>
              </div>
              <p className="text-gray-500 text-sm">AI-powered fitness platform helping you forge your best body.</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Quick Links</h4>
              <ul className="space-y-2 text-sm text-gray-500">
                <li><button onClick={() => navigate("/")} className="hover:text-orange-500">Home</button></li>
                <li><button onClick={() => navigate("/dashboard")} className="hover:text-orange-500">Dashboard</button></li>
                <li><button onClick={() => navigate("/profile")} className="hover:text-orange-500">Profile</button></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Features</h4>
              <ul className="space-y-2 text-sm text-gray-500">
                <li><button onClick={() => navigate("/ai-diet")} className="hover:text-orange-500">AI Diet Plans</button></li>
                <li><button onClick={() => navigate("/ai-workout")} className="hover:text-orange-500">AI Workouts</button></li>
                <li><button onClick={() => navigate("/food-log")} className="hover:text-orange-500">Food Tracking</button></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Connect</h4>
              <div className="flex gap-3">
                {SOCIAL_LINKS.map(({ label, href, className, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={className}>
                    <Icon size={20} />
                  </a>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-4">© 2026 CalorieForge</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AboutUs;