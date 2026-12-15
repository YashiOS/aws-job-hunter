import { useState } from "react";
import { useAuth, authErrorMessage } from "../auth.jsx";

const FEATURES = [
  { icon: "🔎", title: "Live remote listings", text: "Searches current remote jobs by your skills and location." },
  { icon: "💬", title: "Your chats, saved", text: "Pick up any conversation right where you left off." },
  { icon: "⚡", title: "Ask anything", text: "Job hunting first, but happy to answer other questions too." },
];

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

export default function AuthPage({ configured }) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } = useAuth();
  const [mode, setMode] = useState("signin"); // signin | signup | reset
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(null); // "google" | "email" | null
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const isSignup = mode === "signup";
  const isReset = mode === "reset";
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const switchMode = (m) => {
    setMode(m);
    setError("");
    setNotice("");
  };

  async function run(kind, fn) {
    setBusy(kind);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    const email = form.email.trim();
    if (isReset) {
      return run("email", async () => {
        await resetPassword(email);
        setNotice(`If an account exists for ${email}, a reset link is on its way.`);
      });
    }
    if (isSignup) return run("email", () => signUpWithEmail(form.name.trim(), email, form.password));
    return run("email", () => signInWithEmail(email, form.password));
  }

  const title = isReset ? "Reset your password" : isSignup ? "Create your account" : "Welcome back";
  const subtitle = isReset
    ? "Enter your email and we'll send you a link to choose a new password."
    : isSignup
      ? "Start finding remote roles that fit you."
      : "Sign in to pick up where you left off.";

  return (
    <div className="auth">
      <section className="auth-hero">
        <div className="auth-hero-inner">
          <div className="brand">
            <div className="brand-logo">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
            </div>
            <div className="brand-name">Job Agent</div>
          </div>
          <h1>Your AI co-pilot for <span className="gradient-text">remote work</span></h1>
          <ul className="auth-features">
            {FEATURES.map((f) => (
              <li key={f.title}>
                <span className="auth-feature-icon">{f.icon}</span>
                <span>
                  <strong>{f.title}</strong>
                  <span>{f.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          {!isReset && (
            <div className="auth-tabs" role="tablist">
              <button role="tab" aria-selected={!isSignup} className={!isSignup ? "active" : ""} onClick={() => switchMode("signin")}>Sign in</button>
              <button role="tab" aria-selected={isSignup} className={isSignup ? "active" : ""} onClick={() => switchMode("signup")}>Sign up</button>
              <span className="auth-tab-indicator" style={{ transform: `translateX(${isSignup ? 100 : 0}%)` }} />
            </div>
          )}

          <h2>{title}</h2>
          <p className="auth-sub">{subtitle}</p>

          {!configured ? (
            <div className="auth-warning" style={{ marginTop: 24 }}>
              Firebase isn't set up yet. Fill in the <code>VITE_FIREBASE_*</code> values in <code>frontend/.env</code> and restart the dev server.
            </div>
          ) : (
            <>
              {!isReset && (
                <>
                  <button className="btn-google" onClick={() => run("google", signInWithGoogle)} disabled={!!busy}>
                    {busy === "google" ? <span className="spinner" /> : <GoogleIcon />}
                    {isSignup ? "Sign up with Google" : "Continue with Google"}
                  </button>
                  <div className="auth-divider"><span>or with email</span></div>
                </>
              )}

              <form className="auth-form" onSubmit={onSubmit} noValidate={false}>
                {isSignup && (
                  <label className="field">
                    <span>Full name</span>
                    <input type="text" autoComplete="name" placeholder="Yash Saxena" value={form.name} onChange={set("name")} required />
                  </label>
                )}
                <label className="field">
                  <span>Email</span>
                  <input type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set("email")} required />
                </label>
                {!isReset && (
                  <label className="field">
                    <span className="field-row">
                      Password
                      {!isSignup && (
                        <button type="button" className="link-btn" onClick={() => switchMode("reset")}>Forgot password?</button>
                      )}
                    </span>
                    <span className="input-wrap">
                      <input
                        type={showPassword ? "text" : "password"}
                        autoComplete={isSignup ? "new-password" : "current-password"}
                        placeholder={isSignup ? "At least 6 characters" : "Your password"}
                        minLength={6}
                        value={form.password}
                        onChange={set("password")}
                        required
                      />
                      <button type="button" className="input-toggle" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? "Hide password" : "Show password"}>
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </span>
                  </label>
                )}

                {error && <div className="auth-error">{error}</div>}
                {notice && <div className="auth-notice">{notice}</div>}

                <button type="submit" className="btn-primary" disabled={!!busy}>
                  {busy === "email" && <span className="spinner light" />}
                  {isReset ? "Send reset link" : isSignup ? "Create account" : "Sign in"}
                </button>
              </form>
            </>
          )}

          <p className="auth-switch">
            {isReset ? (
              <button onClick={() => switchMode("signin")}>← Back to sign in</button>
            ) : (
              <>
                {isSignup ? "Already have an account?" : "New here?"}{" "}
                <button onClick={() => switchMode(isSignup ? "signin" : "signup")}>{isSignup ? "Sign in" : "Create an account"}</button>
              </>
            )}
          </p>
        </div>
      </section>
    </div>
  );
}
