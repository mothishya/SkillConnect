import axios from "axios";

// VITE_API_URL: the backend origin. Set it to an empty value to call the API on the
// same origin (the Vercel /api rewrite in vercel.json), which keeps cookies first-party.
const configured = import.meta.env.VITE_API_URL;
export const API_URL = (configured === undefined ? "http://localhost:5000" : configured).replace(/\/$/, "");
// Socket.IO must reach the backend directly (Vercel rewrites don't proxy WebSockets).
export const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || API_URL || window.location.origin).replace(/\/$/, "");

const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  withCredentials: true, // sends the HttpOnly auth cookie
  timeout: 30000,
});

// CSRF: the token lives in memory only and is echoed on every mutating request.
let csrfToken = null;
let csrfPromise = null;
export async function fetchCsrf(force = false) {
  if (csrfToken && !force) return csrfToken;
  if (!csrfPromise || force) {
    csrfPromise = axios
      .get(`${API_URL}/api/v1/auth/csrf`, { withCredentials: true })
      .then((r) => (csrfToken = r.data.csrfToken))
      .finally(() => (csrfPromise = null));
  }
  return csrfPromise;
}

api.interceptors.request.use(async (config) => {
  if (!["get", "head", "options"].includes((config.method || "get").toLowerCase())) {
    config.headers["X-CSRF-Token"] = await fetchCsrf();
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { config, response } = error;
    // Refresh an expired CSRF token once and retry.
    if (response?.status === 403 && /security token/i.test(response.data?.message || "") && !config._csrfRetry) {
      config._csrfRetry = true;
      config.headers["X-CSRF-Token"] = await fetchCsrf(true);
      return api(config);
    }
    if (response?.status === 401 && !config.url.includes("/auth/")) {
      window.dispatchEvent(new CustomEvent("auth:expired"));
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (err, fallback = "Something went wrong. Please try again.") => {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === "ERR_NETWORK") return "Can't reach the server. Check your connection or that the API is running.";
  if (err?.code === "ECONNABORTED") return "The request took too long. Please try again.";
  return fallback;
};

export default api;
