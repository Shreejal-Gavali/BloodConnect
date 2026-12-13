export function getToken() {
  return localStorage.getItem("bc_token");
}

export function setToken(token) {
  if (token) localStorage.setItem("bc_token", token);
  else localStorage.removeItem("bc_token");
}

export async function api(path, options = {}) {
  const token = getToken();
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}
