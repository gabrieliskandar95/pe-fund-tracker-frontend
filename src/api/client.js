const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export async function apiFetch(path, params = {}) {
  const url = new URL(BASE_URL + path);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      url.searchParams.set(k, v);
    }
  });
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`API error ${res.status}: ${path}`);
  return res.json();
}

export const getFunds = (params) => apiFetch("/funds", params);
export const getFund = (id) => apiFetch(`/funds/${encodeURIComponent(id)}`);
export const getStats = () => apiFetch("/stats");
export const getHealth = () => apiFetch("/health");
export const getMeta = () =>
  Promise.all([
    apiFetch("/meta/jurisdictions"),
    apiFetch("/meta/states"),
  ]).then(([jurisdictions, states]) => ({ jurisdictions, states }));
