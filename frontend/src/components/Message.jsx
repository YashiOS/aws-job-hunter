import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const formatTime = (t) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function Message({ message, onRetry }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const copy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className={`msg ${isUser ? "user" : "assistant"} ${message.error ? "error" : ""}`}>
      {!isUser && (
        <div className="avatar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z" /></svg>
        </div>
      )}
      <div className="msg-body">
        <div className="bubble">
          {message.typing ? (
            <div className="typing"><span /><span /><span /></div>
          ) : isUser ? (
            <p className="plain">{message.content}</p>
          ) : (
            <div className="markdown">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{ a: (props) => <a {...props} target="_blank" rel="noopener noreferrer" /> }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>
        {!message.typing && (
          <div className="msg-meta">
            <span>{formatTime(message.time)}</span>
            {!isUser && !message.error && (
              <button className="meta-btn" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
            )}
            {message.error && message.retry && (
              <button className="meta-btn" onClick={() => onRetry(message)}>Retry</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
