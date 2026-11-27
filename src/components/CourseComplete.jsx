export default function CourseComplete({ name, xp, score, total, level }) {
  return (
    <div className="complete">
      <div className="complete-icon">🎓🏆</div>
      <h2>Course Complete!</h2>
      <h3>🎉 Congratulations!</h3>
      <p>You completed all {total} Java challenges.</p>
      <p>👤 <strong>Player:</strong> <span>{name || "Player"}</span></p>
      <p>⭐ <strong>Total XP:</strong> <span>{xp}</span></p>
      <p>🏆 <strong>Final Score:</strong> <span>{score} / {total}</span></p>
      <p>📈 <strong>Final Level:</strong> <span>{level}</span></p>
      <p className="celebration">🎉🥳 Amazing work! 🥳🎉</p>
      <p>You completed the CodeBridge Coding Fundamentals course!</p>
      <p>☕💻 Keep coding and keep learning! 🚀</p>
      <p>Thank you for using <strong>CodeBridge</strong>! ❤️</p>
    </div>
  );
}
