import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AuthRoute from './components/AuthRoute';
import { ToastProvider } from './context/ToastContext';

// Import pages
import Home from './pages/Home';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import FoodLog from './pages/Foodlog';
import WeightLog from './pages/Weightlog';
import WorkoutLog from './pages/WorkoutLog';
import AIDietPlan from './pages/AIDietPlan';
import AIWorkoutPlan from './pages/AIWorkoutPlan';
import ProgressCharts from './pages/ProgressCharts';
import ProfileSettings from './pages/ProfileSettings';
import SavedPlans from './pages/SavedPlans';
import AboutUs from './pages/AboutUs';

function App() {
  return (
    <Router>
      <ToastProvider>
        <Routes>
          {/* Public Routes - Anyone can access */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<AboutUs />} />
          
          {/* Auth Routes - Redirect to dashboard if already logged in */}
          <Route path="/login" element={
            <AuthRoute>
              <Auth />
            </AuthRoute>
          } />
          <Route path="/register" element={
            <AuthRoute>
              <Auth />
            </AuthRoute>
          } />
          
          {/* Protected Routes - Require login */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/food-log" element={
            <ProtectedRoute>
              <FoodLog />
            </ProtectedRoute>
          } />
          
          <Route path="/weight-log" element={
            <ProtectedRoute>
              <WeightLog />
            </ProtectedRoute>
          } />
          
          <Route path="/workout-log" element={
            <ProtectedRoute>
              <WorkoutLog />
            </ProtectedRoute>
          } />
          
          <Route path="/ai-diet" element={
            <ProtectedRoute>
              <AIDietPlan />
            </ProtectedRoute>
          } />
          
          <Route path="/ai-workout" element={
            <ProtectedRoute>
              <AIWorkoutPlan />
            </ProtectedRoute>
          } />
          
          <Route path="/progress" element={
            <ProtectedRoute>
              <ProgressCharts />
            </ProtectedRoute>
          } />
          
          <Route path="/profile" element={
            <ProtectedRoute>
              <ProfileSettings />
            </ProtectedRoute>
          } />
          
          <Route path="/saved-plans" element={
            <ProtectedRoute>
              <SavedPlans />
            </ProtectedRoute>
          } />
        </Routes>
      </ToastProvider>
    </Router>
  );
}

export default App;