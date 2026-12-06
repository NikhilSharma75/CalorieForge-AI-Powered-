const TOKEN_KEY = "token";

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token) => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable (private mode) - session will not persist */
  }
};

export const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
};

// Decodes the (unverified) JWT payload so we can tell client-side whether it has expired.
// The server remains the source of truth - this only avoids pointless round trips
// and stops users getting stuck on a page that will 401.
const decodePayload = (token) => {
  try {
    const part = token.split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
};

export const isTokenValid = (token = getToken()) => {
  if (!token) return false;
  const payload = decodePayload(token);
  if (!payload) return false;
  if (payload.exp && payload.exp * 1000 <= Date.now()) return false;
  return true;
};

// True only for a present, unexpired token. Clears stale tokens as a side effect.
export const isLoggedIn = () => {
  const token = getToken();
  if (!token) return false;
  if (isTokenValid(token)) return true;
  clearToken();
  return false;
};
