export const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:5000/api"
)
  .replace(/^NEXT_PUBLIC_API_BASE_URL=/, "")
  .replace(/\/$/, "");

// Menu images are served by the API host, outside its /api path. Older rows may
// hold a Windows path, and imported menus may hold a full URL.
export const resolveImageUrl = (value?: string | null) =>
  value ? new URL(value.replace(/\\/g, "/"), `${new URL(API_BASE).origin}/`).href : null;
