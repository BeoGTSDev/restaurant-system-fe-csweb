export const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:5000/api"
)
  .replace(/^NEXT_PUBLIC_API_BASE_URL=/, "")
  .replace(/\/$/, "");
