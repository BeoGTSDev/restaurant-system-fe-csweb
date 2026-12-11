export const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://restaurant-system-backend-production-ac28.up.railway.app/api"
)
  .replace(/^NEXT_PUBLIC_API_BASE_URL=/, "")
  .replace(/\/$/, "");
