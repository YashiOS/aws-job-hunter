const SUGGESTIONS = [
  { icon: "🐍", title: "Python roles", text: "Find me remote Python developer jobs open to candidates in India" },
  { icon: "⚛️", title: "Frontend jobs", text: "Show me 5 remote React frontend jobs with salary info" },
  { icon: "☁️", title: "Cloud & DevOps", text: "Any remote AWS DevOps engineer openings right now?" },
  { icon: "🧠", title: "ML / AI", text: "Find remote machine learning engineer roles" },
];

export default function Welcome({ onPick, name }) {
  return (
    <div className="welcome">
      <div className="welcome-orb" />
      {name && <div className="welcome-hi">Hi {name} 👋</div>}
      <h1>
        Find your next <span className="gradient-text">remote role</span>
      </h1>
      <p>Tell me your skills, the role you want and where you're based. I'll search current remote listings for you.</p>
      <div className="suggestions">
        {SUGGESTIONS.map((s) => (
          <button key={s.title} className="suggestion" onClick={() => onPick(s.text)}>
            <span className="suggestion-icon">{s.icon}</span>
            <span>
              <span className="suggestion-title">{s.title}</span>
              <span className="suggestion-text">{s.text}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
