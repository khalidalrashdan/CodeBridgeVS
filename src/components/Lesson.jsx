export default function Lesson({ lesson, stage, value, feedback, onChange, onContinue, onSubmit, onNextLesson, nextLabel, hideNext = false }) {
  return (
    <div className="lesson">
      <p className="lesson-stage">{stage === "explanation" ? "EXPLANATION" : "QUESTION"}</p>
      <h2>{lesson.title}</h2>
      {stage === "explanation" ? (
        <>
          <div className="lesson-explanation">{lesson.body}</div>
          <button type="button" onClick={onContinue}>Continue to question</button>
        </>
      ) : (
        <>
          <div className="lesson-question">{lesson.question}</div>
          <label className="answer-label" htmlFor="lesson-answer">Your answer</label>
          <textarea
            id="lesson-answer"
            rows={lesson.rows || 6}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
          />
          <button type="button" onClick={onSubmit}>Check answer</button>
          <p className={`feedback ${feedback?.correct ? "correct" : feedback ? "incorrect" : ""}`}>
            {feedback?.text}
          </p>
          {feedback?.correct && !hideNext && <button type="button" onClick={onNextLesson}>{nextLabel}</button>}
        </>
      )}
    </div>
  );
}
