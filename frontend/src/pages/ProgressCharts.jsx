import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { getToken } from "../utils/auth";
import { FaFire, FaArrowLeft, FaChartLine, FaCalendarAlt, FaDownload, FaWeight, FaAppleAlt, FaTrophy, FaHeartbeat, FaCalendarWeek, FaChartPie, FaDumbbell, FaSpinner, FaCheckCircle, FaExclamationTriangle, FaLightbulb, FaClock, FaBullseye, FaBrain } from "react-icons/fa";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler, ArcElement } from "chart.js";
import { Line, Bar, Pie } from "react-chartjs-2";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
);

const ProgressCharts = () => {
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState("30");
  const [chartType, setChartType] = useState("weight");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Data state
  const [weightData, setWeightData] = useState({ labels: [], weights: [], trendMessage: "", totalLost: 0, avgWeeklyLoss: 0 });
  const [calorieData, setCalorieData] = useState({ labels: [], consumed: [], target: [], avgConsumed: 0, onTargetDays: 0, totalDays: 0 });
  const [macroData, setMacroData] = useState({ protein: 0, carbs: 0, fat: 0, proteinPercent: 0, carbsPercent: 0, fatPercent: 0 });
  const [workoutData, setWorkoutData] = useState({ labels: [], completed: [], planned: [], totalWorkouts: 0, completionRate: 0 });
  const [achievements, setAchievements] = useState([]);
  const [insights, setInsights] = useState([]);


  // Fetch all progress data
  const fetchAllProgress = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const days = parseInt(dateRange);
      // Values used for achievements/insights come from this fetch, not from (stale) state.
      let totalLostKg = 0, totalDaysTracked = 0, onTargetDaysCount = 0, workoutsDone = 0, proteinPct = 0;
      
      // Fetch weight progress
      const weightRes = await api.get(`/api/progress/weight?days=${days}`, {
        headers: { "x-auth-token": getToken() }
      });
      
      // Fetch calorie progress
      const calorieRes = await api.get(`/api/progress/calories?days=${days}`, {
        headers: { "x-auth-token": getToken() }
      });
      
      // Fetch macro distribution
      const macroRes = await api.get(`/api/progress/macros?days=${days}`, {
        headers: { "x-auth-token": getToken() }
      });
      
      // Fetch workout progress
      const workoutRes = await api.get(`/api/progress/workouts?weeks=4`, {
        headers: { "x-auth-token": getToken() }
      });
      
      if (weightRes.data.success) {
        const data = weightRes.data.data;
        const weights = data.weights || [];
        const labels = data.labels || [];
        const startWeight = weights[0] || 0;
        const currentWeight = weights[weights.length - 1] || 0;
        const totalLost = startWeight - currentWeight;
        totalLostKg = totalLost > 0 ? totalLost : 0;
        const avgWeeklyLoss = (totalLost / (days / 7)).toFixed(1);
        
        setWeightData({
          labels,
          weights,
          trendMessage: data.trendMessage || "",
          totalLost: totalLost > 0 ? totalLost : 0,
          avgWeeklyLoss: avgWeeklyLoss > 0 ? avgWeeklyLoss : 0
        });
      }
      
      if (calorieRes.data.success) {
        const data = calorieRes.data.data;
        const consumed = data.calories || [];
        const target = Array(consumed.length).fill(data.targetCalories || 2000);
        const onTargetDays = consumed.filter((c, i) => Math.abs(c - target[i]) <= 100).length;
        onTargetDaysCount = onTargetDays;
        totalDaysTracked = consumed.length;
        
        setCalorieData({
          labels: data.labels || [],
          consumed,
          target,
          avgConsumed: data.avgCalories || 0,
          onTargetDays,
          totalDays: consumed.length
        });
      }
      
      if (macroRes.data.success) {
        const data = macroRes.data.data;
        proteinPct = data.protein?.percent || 0;
        setMacroData({
          protein: data.protein?.grams || 0,
          carbs: data.carbs?.grams || 0,
          fat: data.fat?.grams || 0,
          proteinPercent: data.protein?.percent || 0,
          carbsPercent: data.carbs?.percent || 0,
          fatPercent: data.fat?.percent || 0
        });
      }
      
      if (workoutRes.data.success) {
        const data = workoutRes.data.data || [];
        const completed = data.map(w => w.workouts);
        const planned = data.map(w => w.workouts);
        const totalCompleted = completed.reduce((a, b) => a + b, 0);
        const totalPlanned = data.length * 4;
        workoutsDone = workoutRes.data.totalWorkouts || 0;
        const completionRate = totalPlanned > 0 ? Math.round((totalCompleted / totalPlanned) * 100) : 0;
        
        setWorkoutData({
          labels: data.map(w => w.label),
          completed,
          planned,
          totalWorkouts: workoutRes.data.totalWorkouts || 0,
          completionRate
        });
      }
      
      // Set achievements
      setAchievements([
        { icon: "🎯", title: "Goal Progress", desc: `${Math.min(100, Math.round((totalLostKg / 10) * 100))}% to goal`, progress: Math.min(100, Math.round((totalLostKg / 10) * 100)) },
        { icon: "🔥", title: "Consistency", desc: `${totalDaysTracked} days tracked`, progress: Math.min(100, Math.round((totalDaysTracked / 30) * 100)) },
        { icon: "💪", title: "Workout Streak", desc: `${workoutsDone} workouts done`, progress: Math.min(100, Math.round((workoutsDone / 20) * 100)) },
        { icon: "🥗", title: "Nutrition Score", desc: proteinPct > 25 ? "Good balance" : "Improving", progress: proteinPct || 50 }
      ]);
      
      // Set insights
      setInsights([
        totalLostKg > 0 ? `✓ You've lost ${totalLostKg.toFixed(1)} kg in the last ${days} days` : "✓ Start logging weight to track progress",
        onTargetDaysCount > totalDaysTracked / 2 ? "✓ Your calorie intake is consistently on target" : "✓ Try to stay within your calorie target for better results",
        workoutsDone > 10 ? "✓ Great consistency with your workouts!" : "✓ Try to workout 3-4 times per week"
      ]);
      
    } catch (err) {
      console.error("Progress fetch error:", err);
      setError("Failed to load progress data");
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    fetchAllProgress();
  }, [fetchAllProgress]);

  // Chart configurations
  const weightChartData = {
    labels: weightData.labels,
    datasets: [
      {
        label: "Weight (kg)",
        data: weightData.weights,
        borderColor: "#f97316",
        backgroundColor: "rgba(249, 115, 22, 0.1)",
        borderWidth: 3,
        pointRadius: 4,
        pointBackgroundColor: "#22c55e",
        pointBorderColor: "white",
        pointBorderWidth: 2,
        pointHoverRadius: 6,
        tension: 0.3,
        fill: true
      }
    ]
  };

  const weightChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top", labels: { font: { size: 12, weight: "bold" } } },
      tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.raw} kg` } }
    },
    scales: {
      y: { title: { display: true, text: "Weight (kg)" }, grid: { color: "#e5e7eb" } },
      x: { title: { display: true, text: "Date" }, grid: { display: false } }
    }
  };

  const calorieChartData = {
    labels: calorieData.labels,
    datasets: [
      {
        label: "Calories Consumed",
        data: calorieData.consumed,
        borderColor: "#f97316",
        backgroundColor: "rgba(249, 115, 22, 0.1)",
        borderWidth: 2,
        pointRadius: 2,
        tension: 0.2,
        fill: true
      },
      {
        label: "Daily Target",
        data: calorieData.target,
        borderColor: "#22c55e",
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 0,
        fill: false
      }
    ]
  };

  const calorieChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: "top" }, tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.raw} kcal` } } },
    scales: { y: { title: { display: true, text: "Calories (kcal)" } }, x: { title: { display: true, text: "Date" } } }
  };

  const macroChartData = {
    labels: ["Protein", "Carbs", "Fats"],
    datasets: [{
      data: [macroData.proteinPercent, macroData.carbsPercent, macroData.fatPercent],
      backgroundColor: ["#f97316", "#22c55e", "#3b82f6"],
      borderWidth: 0,
      borderRadius: 8
    }]
  };

  const macroChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: "bottom" }, tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw}%` } } }
  };

  const workoutChartData = {
    labels: workoutData.labels,
    datasets: [
      {
        label: "Workouts Completed",
        data: workoutData.completed,
        backgroundColor: "rgba(249, 115, 22, 0.7)",
        borderRadius: 8
      }
    ]
  };

  const workoutChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: "top" } },
    scales: { y: { title: { display: true, text: "Number of Workouts" }, stepSize: 1 } }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      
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
              <div className="flex items-center gap-2 cursor-pointer">
                <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-green-500 rounded-lg flex items-center justify-center">
                  <FaFire className="text-white text-sm" />
                </div>
                <h1 className="text-xl font-bold">
                  <span className="text-orange-500">Progress</span>
                  <span className="text-green-600">Charts</span>
                </h1>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button className="flex items-center gap-2 border border-gray-200 text-gray-600 px-3 py-1.5 rounded-xl hover:bg-gray-50 transition text-sm">
                <FaDownload /> Export
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {/* Chart Type Selector */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: "weight", label: "Weight", icon: FaWeight, color: "orange" },
            { id: "calories", label: "Calories", icon: FaAppleAlt, color: "green" },
            { id: "macros", label: "Macros", icon: FaChartPie, color: "blue" },
            { id: "workouts", label: "Workouts", icon: FaDumbbell, color: "purple" }
          ].map(type => (
            <button
              key={type.id}
              onClick={() => setChartType(type.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold transition-all duration-200 ${
                chartType === type.id 
                  ? `bg-${type.color}-500 text-white shadow-md` 
                  : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              <type.icon /> {type.label}
            </button>
          ))}
        </div>

        {/* Date Range Selector */}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div className="flex items-center gap-2 bg-white rounded-xl px-4 py-2 shadow-sm border border-gray-100">
            <FaCalendarAlt className="text-orange-500" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="bg-transparent focus:outline-none text-gray-600 text-sm font-medium"
            >
              <option value="7">Last 7 Days</option>
              <option value="14">Last 14 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="60">Last 60 Days</option>
              <option value="90">Last 90 Days</option>
            </select>
          </div>
          
          {chartType === "weight" && weightData.totalLost > 0 && (
            <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-xl shadow-sm">
              <span className="font-semibold text-green-500">↓ {weightData.totalLost.toFixed(1)} kg</span> total lost
            </div>
          )}
          
          {chartType === "calories" && calorieData.onTargetDays > 0 && (
            <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-xl shadow-sm">
              <span className="font-semibold text-green-500">{calorieData.onTargetDays}/{calorieData.totalDays} days</span> on target
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex justify-center items-center py-20 bg-white rounded-2xl shadow-sm">
            <FaSpinner className="animate-spin text-3xl text-orange-500" />
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl text-center">
            <FaExclamationTriangle className="inline mr-2" /> {error}
          </div>
        ) : (
          <>
            {/* Main Chart Area */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-6">
              <div className="h-80 md:h-96">
                {chartType === "weight" && <Line data={weightChartData} options={weightChartOptions} />}
                {chartType === "calories" && <Line data={calorieChartData} options={calorieChartOptions} />}
                {chartType === "macros" && <Pie data={macroChartData} options={macroChartOptions} />}
                {chartType === "workouts" && <Bar data={workoutChartData} options={workoutChartOptions} />}
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {chartType === "weight" && (
                <>
                  <StatCard icon={FaWeight} label="Current" value={`${weightData.weights[weightData.weights.length - 1] || 0} kg`} color="orange" />
                  <StatCard icon={FaTrophy} label="Total Lost" value={`${weightData.totalLost.toFixed(1)} kg`} color="green" />
                  <StatCard icon={FaChartLine} label="Avg Weekly" value={`${weightData.avgWeeklyLoss} kg`} color="blue" />
                  <StatCard icon={FaHeartbeat} label="Trend" value={weightData.totalLost > 0 ? "Down 📉" : "Stable ➡️"} color="purple" />
                </>
              )}

              {chartType === "calories" && (
                <>
                  <StatCard icon={FaAppleAlt} label="Avg Daily" value={`${calorieData.avgConsumed} kcal`} color="orange" />
                  <StatCard icon={FaBullseye} label="On Target" value={`${calorieData.onTargetDays}/${calorieData.totalDays} days`} color="green" />
                  <StatCard icon={FaClock} label="Tracked Days" value={`${calorieData.totalDays} days`} color="blue" />
                  <StatCard icon={FaFire} label="Consistency" value={`${Math.round((calorieData.onTargetDays / calorieData.totalDays) * 100)}%`} color="purple" />
                </>
              )}

              {chartType === "macros" && (
                <>
                  <StatCard icon={FaFire} label="Protein" value={`${macroData.proteinPercent}%`} sub={`${macroData.protein}g`} color="orange" />
                  <StatCard icon={FaFire} label="Carbs" value={`${macroData.carbsPercent}%`} sub={`${macroData.carbs}g`} color="green" />
                  <StatCard icon={FaFire} label="Fats" value={`${macroData.fatPercent}%`} sub={`${macroData.fat}g`} color="blue" />
                  <StatCard icon={FaHeartbeat} label="Balance" value={macroData.proteinPercent > 25 ? "Good" : "Adjust"} color="purple" />
                </>
              )}

              {chartType === "workouts" && (
                <>
                  <StatCard icon={FaDumbbell} label="Total Workouts" value={`${workoutData.totalWorkouts}`} color="orange" />
                  <StatCard icon={FaCalendarWeek} label="Completion" value={`${workoutData.completionRate}%`} color="green" />
                  <StatCard icon={FaFire} label="This Week" value={`${workoutData.completed[workoutData.completed.length - 1] || 0}`} color="blue" />
                  <StatCard icon={FaTrophy} label="Best Week" value={`${Math.max(...workoutData.completed, 0)}`} color="purple" />
                </>
              )}
            </div>

            {/* Achievements & Insights */}
            <div className="grid lg:grid-cols-2 gap-6">
              
              {/* Achievements */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <FaTrophy className="text-yellow-500" /> Recent Achievements
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {achievements.map((ach, idx) => (
                    <div key={idx} className="bg-gradient-to-r from-gray-50 to-white rounded-xl p-3 border border-gray-100">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xl">{ach.icon}</span>
                        <span className="font-semibold text-gray-800 text-sm">{ach.title}</span>
                      </div>
                      <p className="text-xs text-gray-500 mb-2">{ach.desc}</p>
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div className="bg-gradient-to-r from-orange-500 to-green-500 h-1.5 rounded-full" style={{ width: `${ach.progress}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI Insights */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <FaBrain className="text-green-500" /> AI Insights
                </h3>
                <div className="space-y-3">
                  {insights.map((insight, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-sm">
                      <FaCheckCircle className="text-green-500 text-sm mt-0.5" />
                      <span className="text-gray-600">{insight}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 bg-gradient-to-r from-orange-50 to-green-50 rounded-xl">
                  <div className="flex items-center gap-2">
                    <FaLightbulb className="text-yellow-500" />
                    <span className="text-sm font-medium text-gray-700">Recommendation</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    {chartType === "weight" && weightData.totalLost === 0 
                      ? "Start logging your weight regularly to see trends"
                      : chartType === "calories" && calorieData.onTargetDays < calorieData.totalDays / 2
                      ? "Try meal prepping to stay within your calorie target"
                      : "Keep up the great work! Consistency is key to achieving your goals"}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// Stat Card Component
const StatCard = ({ icon: Icon, label, value, sub, color }) => {
  const colors = {
    orange: "from-orange-50 to-orange-100 border-orange-200 text-orange-600",
    green: "from-green-50 to-green-100 border-green-200 text-green-600",
    blue: "from-blue-50 to-blue-100 border-blue-200 text-blue-600",
    purple: "from-purple-50 to-purple-100 border-purple-200 text-purple-600"
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color]} rounded-xl p-4 border shadow-sm`}>
      <div className="flex justify-between items-start">
        <div>
          <p className="text-gray-500 text-xs">{label}</p>
          <p className="text-xl font-bold text-gray-800 mt-1">{value}</p>
          {sub && <p className="text-xs text-gray-400">{sub}</p>}
        </div>
        <Icon className={`text-xl ${colors[color].split(' ')[2]}`} />
      </div>
    </div>
  );
};

export default ProgressCharts;