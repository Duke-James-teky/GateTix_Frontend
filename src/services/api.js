import axios from "axios";

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (
  configuredApiBaseUrl || "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

// Keep the short-lived access token for this browser tab only. The
// HttpOnly refresh cookie renews it when necessary; sessionStorage avoids
// persisting bearer credentials across browser restarts.
const TOKEN_KEY = "gatetix.access_token";
let accessToken = null;

try {
  accessToken = window.sessionStorage.getItem(TOKEN_KEY);
} catch {
  accessToken = null;
}

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token || null;
  try {
    if (token) window.sessionStorage.setItem(TOKEN_KEY, token);
    else window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage can be unavailable in private mode */
  }
}

export function clearAccessToken() {
  setAccessToken(null);
}

export function readErrorMessage(error) {
  const data = error.response?.data;
  const detail = data?.detail;

  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => (typeof item === "string" ? item : item?.msg))
      .filter(Boolean)
      .map((message) => message.replace(/^Value error,\s*/i, ""));
    if (messages.length) return messages.join(" ");
  }
  if (typeof data?.message === "string" && data.message.trim()) return data.message;

  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return "GateTix is taking longer than usual to respond. The server may be waking up after inactivity; please wait a moment and try again.";
  }
  if (!error.response) {
    return "Cannot reach the GateTix server. Check your connection and try again.";
  }
  if (error.response.status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (error.response.status === 502 || error.response.status === 503) {
    return "GateTix is waking up or temporarily unavailable. Please wait a moment and try again.";
  }
  return "Something went wrong. Please try again.";
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  // Render Free services can take about a minute to wake after inactivity.
  // Keep this above the documented cold-start window without replaying requests.
  timeout: 70000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

export const REFRESH_LOCK = { value: null };

export function refreshAccessToken() {
  if (!REFRESH_LOCK.value) {
    REFRESH_LOCK.value = axios
      .post(`${API_BASE_URL}/auth/refresh`, null, { withCredentials: true })
      .then((response) => {
        setAccessToken(response.data.access_token);
        return response.data.access_token;
      })
      .catch((error) => {
        clearAccessToken();
        throw error;
      })
      .finally(() => {
        REFRESH_LOCK.value = null;
      });
  }
  return REFRESH_LOCK.value;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    error.userMessage = readErrorMessage(error);
    error.status = error.response?.status;

    const config = error.config || {};
    const isAuthPath = String(config.url || "").includes("/auth/");
    const canRetry = error.response?.status === 401 && !config._retried && !isAuthPath;

    if (canRetry) {
      config._retried = true;
      try {
        const token = await refreshAccessToken();
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
        return api(config);
      } catch {
        /* fall through to the session-expired signal */
      }
    }

    const isSessionCall =
      String(config.url || "").includes("/auth/login") ||
      String(config.url || "").includes("/auth/refresh");

    if (error.response?.status === 401 && !isSessionCall) {
      window.dispatchEvent(new CustomEvent("gatetix:session-expired"));
    }

    return Promise.reject(error);
  },
);

export default api;
