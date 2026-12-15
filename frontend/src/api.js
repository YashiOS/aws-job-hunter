const BASE = import.meta.env.VITE_API_URL || "/api";

export async function sendMessage(message) {
  const params = new URLSearchParams({ message });
  const res = await fetch(`${BASE}/chat?${params}`, { method: "POST" });
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch {}
    throw new Error(detail);
  }
  const data = await res.json();
  return typeof data === "string" ? data : data?.reply ?? JSON.stringify(data, null, 2);
}

export async function checkHealth() {
  try {
    const res = await fetch(`${BASE}/health`);
    return res.ok;
  } catch {
    return false;
  }
}
