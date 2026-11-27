// Small client for the Coy Discover API.
// Set NEXT_PUBLIC_API_URL to your Render URL in Vercel (e.g. https://coy-discover-api.onrender.com).

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");

const USER_KEY = "coy_discover_user";

// There is no login: one user per browser. A random id keeps each visitor's demo separate.
function getUserId() {
  try {
    let id = localStorage.getItem(USER_KEY);
    if (!id) {
      id = (crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`).replace(/[^A-Za-z0-9_-]/g, "");
      localStorage.setItem(USER_KEY, id);
    }
    return id;
  } catch {
    return "me";
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-User-Id": getUserId(),
      ...(options.headers || {}),
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const photoUrl = (photo) => (photo?.startsWith("http") ? photo : `${API_URL}${photo}`);

export const api = {
  feed: () => request("/feed"),
  swipe: (profileId, action) =>
    request("/swipe", { method: "POST", body: JSON.stringify({ profileId, action }) }),
  matches: () => request("/matches"),
  reset: () => request("/reset", { method: "POST" }),
};
