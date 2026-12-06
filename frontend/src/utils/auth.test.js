import { getToken, setToken, clearToken, isTokenValid, isLoggedIn } from "./auth";

// Builds an unsigned JWT-shaped string; only the payload matters client-side.
const makeToken = (payload) => {
  const b64 = (o) => btoa(JSON.stringify(o)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64(payload)}.sig`;
};
const inSeconds = (s) => Math.floor(Date.now() / 1000) + s;

beforeEach(() => localStorage.clear());

test("stores, reads and clears the token", () => {
  expect(getToken()).toBeNull();
  setToken("abc");
  expect(getToken()).toBe("abc");
  clearToken();
  expect(getToken()).toBeNull();
});

test("accepts an unexpired token", () => {
  expect(isTokenValid(makeToken({ id: "1", exp: inSeconds(3600) }))).toBe(true);
});

test("rejects expired, malformed and missing tokens", () => {
  expect(isTokenValid(makeToken({ id: "1", exp: inSeconds(-10) }))).toBe(false);
  expect(isTokenValid("not-a-jwt")).toBe(false);
  expect(isTokenValid("")).toBe(false);
  expect(isTokenValid(null)).toBe(false);
});

test("isLoggedIn clears a stale token so users are not stuck on protected pages", () => {
  setToken(makeToken({ id: "1", exp: inSeconds(-10) }));
  expect(isLoggedIn()).toBe(false);
  expect(getToken()).toBeNull();

  setToken(makeToken({ id: "1", exp: inSeconds(3600) }));
  expect(isLoggedIn()).toBe(true);
});
