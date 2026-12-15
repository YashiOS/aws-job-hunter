export default function Sidebar({ chats, activeId, open, online, user, onLogout, onSelect, onNew, onDelete, onClose }) {
  return (
    <>
      <div className={`backdrop ${open ? "show" : ""}`} onClick={onClose} />
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-logo">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
          </div>
          <div>
            <div className="brand-name">Job Agent</div>
            <div className="brand-sub">Remote job hunting, assisted</div>
          </div>
        </div>

        <button className="new-chat" onClick={onNew}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          New chat
        </button>

        <div className="chat-list-label">Recent</div>
        <nav className="chat-list">
          {chats.map((c) => (
            <div key={c.id} className={`chat-item ${c.id === activeId ? "active" : ""}`} onClick={() => onSelect(c.id)}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
              <span className="chat-item-title">{c.title}</span>
              <button
                className="chat-item-delete"
                aria-label="Delete chat"
                onClick={(e) => { e.stopPropagation(); onDelete(c.id); }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /></svg>
              </button>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className={`dot ${online === false ? "off" : online ? "on" : ""}`} />
          {online === null ? "Checking backend…" : online ? "Backend connected" : "Backend unreachable"}
        </div>

        <div className="user-card">
          {user.picture ? (
            <img className="user-avatar" src={user.picture} alt="" referrerPolicy="no-referrer" />
          ) : (
            <div className="user-avatar fallback">{user.name?.[0] ?? "?"}</div>
          )}
          <div className="user-info">
            <div className="user-name">{user.name}</div>
            <div className="user-email">{user.email}</div>
          </div>
          <button className="icon-btn" onClick={onLogout} aria-label="Sign out" title="Sign out">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
          </button>
        </div>
      </aside>
    </>
  );
}
