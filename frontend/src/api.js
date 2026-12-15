const BASE = import.meta.env.VITE_API_URL || "/api";

export async function sendMessage(message, sessionId, idToken) {
  const res = await fetch(`${BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ message, session_id: sessionId }),
  });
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

// Call after every successful Firebase sign-in: the backend verifies the ID token,
// upserts the user and opens a new chat session.
export async function login(idToken) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch {}
    throw new Error(`Backend login failed: ${detail}`);
  }
  return res.json(); // { user_id, name, session_id }
}

export async function checkHealth() {
  try {
    const res = await fetch(`${BASE}/health`);
    return res.ok;
  } catch {
    return false;
  }
}
