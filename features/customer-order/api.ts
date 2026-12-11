import { API_BASE } from "../../config/api";

// Transport only: callers retain endpoint-specific status and response handling.
export function customerRequest(path: string, options?: RequestInit) {
  return fetch(`${API_BASE}${path}`, options);
}
