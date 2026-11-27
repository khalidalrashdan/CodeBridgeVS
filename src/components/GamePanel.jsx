const BADGES = [
  { id: "beginner", label: "🌱 Beginner" },
  { id: "first", label: "💻 First Code" },
  { id: "fire", label: "🔥 On Fire" },
  { id: "master", label: "🏆 Java Master" },
];

export default function GamePanel({ xp, level, score, streak, completed, total }) {
  const levelXP = xp % 100;
  const unlocked = {
    beginner: xp >= 10,
    first: score >= 1,
    fire: streak >= 3,
    master: completed === total,
  };

  return (
    <div>
      <div className="game-panel">
        <Stat icon="⭐" value={xp} label="XP" />
        <Stat icon="🏆" value={level} label="LEVEL" />
        <Stat icon="🎯" value={score} label="SCORE" />
        <Stat icon="🔥" value={streak} label="STREAK" />
      </div>

      <div className="xp-container">
        <strong>⭐ Level Progress</strong>
        <div className="xp-bar">
          <div className="xp-fill" style={{ width: `${levelXP}%` }} />
        </div>
        <p>{levelXP} / 100 XP to next level</p>
      </div>

      <div className="badge-container">
        {BADGES.map((b) => (
          <div key={b.id} className={`badge ${unlocked[b.id] ? "unlocked" : ""}`}>{b.label}</div>
        ))}
      </div>
    </div>
  );
}

function Stat({ icon, value, label }) {
  return (
    <div className="stat">
      <div className="stat-icon">{icon}</div>
      <div className="stat-number">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}