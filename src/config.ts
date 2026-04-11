export const CONFIG = {
  // Use the environment variable for production, fallback to local for development
  BACKEND_URL: import.meta.env.VITE_BACKEND_URL || `http://${window.location.hostname}:3001`,
};
