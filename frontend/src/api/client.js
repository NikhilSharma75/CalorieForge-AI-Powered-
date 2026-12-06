import axios from "axios";
import { getToken, clearToken, isTokenValid } from "../utils/auth";

// Set REACT_APP_API_URL for deployments; defaults to the local backend.
const baseURL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const api = axios.create({ baseURL, timeout: 130000 }); // AI plan generation can take a while

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && isTokenValid(token)) {
    config.headers["x-auth-token"] = token;
  }
  return config;
});

const AUTH_ENDPOINTS = ["/api/auth/login", "/api/auth/register"];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    // A 401 on a protected call means the session is gone: drop the token and
    // send the user to login (wrong-password 401s from login/register are normal).
    if (status === 401 && !AUTH_ENDPOINTS.some((p) => url.includes(p))) {
      clearToken();
      if (!["/login", "/register"].includes(window.location.pathname)) {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  }
);

export default api;
