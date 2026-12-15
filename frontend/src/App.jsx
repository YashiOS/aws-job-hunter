import { useEffect, useMemo, useRef, useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import Message from "./components/Message.jsx";
import Composer from "./components/Composer.jsx";
import Welcome from "./components/Welcome.jsx";
import { sendMessage, checkHealth, login } from "./api.js";
import { useAuth } from "./auth.jsx";

const newId = () => crypto.randomUUID?.() ?? String(Date.now() + Math.random());
const newChat = () => ({ id: newId(), title: "New chat", messages: [], createdAt: Date.now() });

function loadChats(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {}
  return [newChat()];
}

export default function App() {
  const { user, logout } = useAuth();
  const storageKey = `job-agent-chats:${user.id}`;
  const [chats, setChats] = useState(() => loadChats(storageKey));
  const [activeId, setActiveId] = useState(() => chats[0].id);
  const [pendingChatId, setPendingChatId] = useState(null);
  const [online, setOnline] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef(null);

  const active = useMemo(() => chats.find((c) => c.id === activeId) ?? chats[0], [chats, activeId]);
  const loading = pendingChatId === active.id;

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(chats));
  }, [chats, storageKey]);

  useEffect(() => {
    const ping = () => checkHealth().then(setOnline);
    ping();
    const t = setInterval(ping, 15000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [active.messages.length, loading]);

  // Each chat keeps its own backend session (saved with the chat, so memory survives reloads).
  // A chat without one takes the session opened at sign-in, if no chat has used it yet;
  // otherwise a new session is opened through /auth/login.
  async function sessionFor(chat, token) {
    if (chat.sessionId) return chat.sessionId;
    let sessionId = user.sessionId;
    if (!sessionId || chats.some((c) => c.sessionId === sessionId)) {
      sessionId = (await login(token)).session_id;
    }
    updateChat(chat.id, (c) => ({ ...c, sessionId }));
    return sessionId;
  }

  const updateChat = (id, fn) => setChats((cs) => cs.map((c) => (c.id === id ? fn(c) : c)));

  async function handleSend(text) {
    const chatId = active.id;
    const userMsg = { id: newId(), role: "user", content: text, time: Date.now() };
    updateChat(chatId, (c) => ({
      ...c,
      title: c.messages.length ? c.title : text.slice(0, 40) + (text.length > 40 ? "…" : ""),
      messages: [...c.messages, userMsg],
    }));
    setPendingChatId(chatId);
    try {
      const token = await user.getToken();
      const sessionId = await sessionFor(active, token);
      const reply = await sendMessage(text, sessionId, token);
      updateChat(chatId, (c) => ({
        ...c,
        messages: [...c.messages, { id: newId(), role: "assistant", content: reply, time: Date.now() }],
      }));
    } catch (err) {
      updateChat(chatId, (c) => ({
        ...c,
        messages: [
          ...c.messages,
          { id: newId(), role: "assistant", content: `Something went wrong: ${err.message}`, error: true, retry: text, retryOf: userMsg.id, time: Date.now() },
        ],
      }));
    } finally {
      setPendingChatId(null);
    }
  }

  function handleRetry(msg) {
    updateChat(active.id, (c) => ({ ...c, messages: c.messages.filter((m) => m.id !== msg.id && m.id !== msg.retryOf) }));
    handleSend(msg.retry);
  }

  function handleNewChat() {
    if (!active.messages.length) return setSidebarOpen(false);
    const c = newChat();
    setChats((cs) => [c, ...cs]);
    setActiveId(c.id);
    setSidebarOpen(false);
  }

  function handleDelete(id) {
    setChats((cs) => {
      const rest = cs.filter((c) => c.id !== id);
      const next = rest.length ? rest : [newChat()];
      if (id === activeId) setActiveId(next[0].id);
      return next;
    });
  }

  return (
    <div className="app">
      <Sidebar
        chats={chats}
        activeId={active.id}
        open={sidebarOpen}
        online={online}
        user={user}
        onLogout={logout}
        onSelect={(id) => { setActiveId(id); setSidebarOpen(false); }}
        onNew={handleNewChat}
        onDelete={handleDelete}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="main">
        {user.provider === "password" && !user.emailVerified && (
          <div className="verify-banner">We sent a verification link to {user.email}. Check your inbox.</div>
        )}
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div className="topbar-title">{active.messages.length ? active.title : "Job Agent"}</div>
          <span className={`status-pill ${online === false ? "off" : online ? "on" : ""}`}>
            <span className="dot" />
            {online === null ? "Connecting" : online ? "Online" : "Offline"}
          </span>
        </header>

        <div className="messages" ref={scrollRef}>
          {active.messages.length === 0 ? (
            <Welcome onPick={handleSend} name={user.name?.split(" ")[0]} />
          ) : (
            <div className="messages-inner">
              {active.messages.map((m) => (
                <Message key={m.id} message={m} onRetry={handleRetry} />
              ))}
              {loading && <Message message={{ role: "assistant", typing: true }} />}
            </div>
          )}
        </div>

        <Composer onSend={handleSend} disabled={loading} />
      </main>
    </div>
  );
}
