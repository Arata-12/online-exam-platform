// Centralized frontend runtime configuration
const DEV_STATIC_ORIGINS = [
  "http://127.0.0.1:5500",
  "http://localhost:5500",
  "http://127.0.0.1:5501",
  "http://localhost:5501",
];

window.API_BASE_URL =
  window.API_BASE_URL ||
  (DEV_STATIC_ORIGINS.includes(window.location.origin) ||
  window.location.protocol === "file:"
    ? "http://localhost:3000"
    : window.location.origin);

window.GEO_API_URL = window.GEO_API_URL || "https://ipapi.co/json/";
