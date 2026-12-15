import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import AuthPage from "./components/AuthPage.jsx";
import { AuthProvider, useAuth } from "./auth.jsx";
import { firebaseConfigured } from "./firebase.js";
import "./styles.css";

function Root() {
  const { user, ready } = useAuth();
  if (!ready) return <div className="splash"><div className="welcome-orb" /></div>;
  // key={user.id} gives each signed-in user a fresh app state with their own chats.
  return user ? <App key={user.id} /> : <AuthPage configured={firebaseConfigured} />;
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <Root />
    </AuthProvider>
  </React.StrictMode>
);
