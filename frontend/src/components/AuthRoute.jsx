import React from "react";
import { Navigate } from "react-router-dom";
import { isLoggedIn } from "../utils/auth";

// Keeps signed-in users away from /login and /register.
const AuthRoute = ({ children }) => {
  if (isLoggedIn()) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default AuthRoute;
