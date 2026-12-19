const configuredBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export const API_BASE = configuredBase.replace(/\/$/, "");
