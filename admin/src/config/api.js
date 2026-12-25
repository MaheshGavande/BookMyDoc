export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function api(path, method = "GET", body) {
  const form = body instanceof FormData;
  const res = await fetch(`${API_URL}/api${path}`, {
    method, credentials: "include",
    headers: body && !form ? { "Content-Type": "application/json" } : undefined,
    body: form ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.message || "Request failed");
    error.status = res.status;
    throw error;
  }
  return data;
}
export const when = (d) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
