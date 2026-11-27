import { useState } from "react";
import { Link } from "react-router-dom";
import Lesson from "../components/Lesson";
import { cleanCode, lessons } from "../data/lessons";
import "./DemoExperience.css";

export default function DemoExperience() {
  const lesson = lessons[0];
  const [stage, setStage] = useState("explanation");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);

  const checkAnswer = () => {
    const correct = lesson.check(cleanCode(answer));
    setFeedback({
      correct,
      text: correct ? "Correct! You completed the CodeBridge demo." : lesson.hint,
    });
  };

  return (
    <main className="demo-experience">
      <header className="demo-experience-nav">
        <Link className="demo-brand" to="/">
          <span>&lt;/&gt;</span> CODEBRIDGE
        </Link>
        <div>
          <span className="demo-progress-label">FREE DEMO</span>
          <Link to="/auth">Sign in</Link>
        </div>
      </header>

      <section className="demo-experience-content">
        <aside>
          <p>JAVA FUNDAMENTALS</p>
          <h1>Try a first lesson</h1>
          <ol>
            <li className={stage === "explanation" ? "active" : "complete"}><span>1</span><div><strong>Variables</strong><small>Introduction</small></div></li>
            <li className={stage === "question" && !feedback?.correct ? "active" : feedback?.correct ? "complete" : ""}><span>2</span><div><strong>First challenge</strong><small>{feedback?.correct ? "Completed" : "Try the question"}</small></div></li>
            <li><span>3</span><div><strong>Full learning path</strong><small>Sign up to continue</small></div></li>
          </ol>
        </aside>

        <div className="demo-lesson-panel">
          <div className="demo-step-label">{stage === "explanation" ? "STEP 1 OF 2" : "STEP 2 OF 2"}</div>
          <Lesson
            lesson={lesson}
            stage={stage}
            value={answer}
            feedback={feedback}
            onChange={setAnswer}
            onContinue={() => setStage("question")}
            onSubmit={checkAnswer}
            onNextLesson={() => {}}
            nextLabel=""
            hideNext
          />
          {feedback?.correct && (
            <div className="demo-signup-card">
              <span>★</span>
              <div>
                <strong>Ready for the rest?</strong>
                <p>Sign up or sign in to unlock guided lessons, saved progress, courses, and parent or teacher connections.</p>
              </div>
              <Link to="/auth">Create an account →</Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
