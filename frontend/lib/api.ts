import { supabase } from "./supabase";

// Base URL of the backend. Set NEXT_PUBLIC_API_URL to point at another
// deployment (for example http://localhost:8000 during development).
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://teacher-growth-hub-api-njxg.onrender.com"
).replace(/\/+$/, "");

// Every AI request carries the teacher's login token so the server can
// check who is asking. With `required`, a missing session throws instead of
// sending an unauthenticated request.
export async function authHeaders({ required = false } = {}) {
  const { data, error } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (required && (error || !token)) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export function errorText(detail: unknown, fallback: string) {
  return typeof detail === "string" && detail ? detail : fallback;
}
