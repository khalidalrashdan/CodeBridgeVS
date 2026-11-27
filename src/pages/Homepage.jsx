import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Lesson from "../components/Lesson";
import { getLessonsForCourse } from "../data/lessons";
import { Leaderboard } from "./Gamification";
import { useAuth } from "../auth/useAuth";
import { supabase } from "../lib/supabase";
import CollaborationHub from "../components/CollaborationHub";

const EMPTY_COURSES = [];
const STUDIED_LESSONS_KEY = "codebridgeStudiedLessons";
const DEMO_LEADERBOARD = async () => [
  { id: "maya", name: "Maya", xp: 420 },
  { id: "liam", name: "Liam", xp: 350 },
  { id: "noor", name: "Noor", xp: 280 },
];

const dashboardCss = `
.dashboard{--db-ink:#17243a;--db-muted:#68758b;--db-border:#dce3ec;--db-paper:#fff;--db-bg:#f2f5f8;color:var(--db-ink);font-family:"Aptos", "Segoe UI", sans-serif}
.dashboard *{box-sizing:border-box}
.dashboard-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding-bottom:24px;border-bottom:1px solid var(--db-border)}
.dashboard-actions{display:flex;align-items:center;gap:9px}
.dashboard .sign-out-button{margin:0;padding:8px 12px;border:1px solid var(--db-border);border-radius:6px;background:#fff;color:var(--db-ink);font-size:.85rem}
.student-link-card{margin-top:20px;padding:18px;border:1px solid var(--db-border);border-radius:8px;background:#fff}
.student-link-card h2{margin:0 0 5px;color:var(--db-ink);font-size:1rem}
.student-link-card p{margin:0;color:var(--db-muted);font-size:.86rem;line-height:1.55}
.student-link-actions{display:flex;align-items:center;gap:9px;margin-top:12px}
.student-link-code{padding:8px 12px;border:1px dashed #bd531d;border-radius:6px;color:var(--db-ink);font-family:monospace;font-size:1.1rem;letter-spacing:.12em}
.student-link-card button{margin:0;padding:8px 12px;border-radius:6px;font-size:.82rem}
.student-link-error{margin-top:10px!important;color:#b42332!important}
.teacher-code-label{font-size:.82rem;font-weight:650}
.dashboard .teacher-code-input{width:150px;margin:0;padding:8px 10px;border:1px solid var(--db-border);border-radius:6px;background:#fff!important;color:var(--db-ink)!important;-webkit-text-fill-color:var(--db-ink)!important;font:inherit;font-size:.9rem;letter-spacing:.06em}
.teacher-link-success{margin-top:10px!important;color:#18794e!important;font-size:.86rem}
.dashboard-kicker{margin:0 0 6px;color:#bd531d;font-size:.75rem;font-weight:800;letter-spacing:.08em}
.dashboard h1{margin:0;text-align:left;color:var(--db-ink);font-size:clamp(1.65rem,3vw,2.2rem)}
.dashboard-sub{margin:8px 0 0;color:var(--db-muted)}
.dashboard-layout{display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:24px;align-items:start;padding-top:24px}
.dashboard-main{min-width:0}
.dashboard-sidebar{position:sticky;top:20px}
.dashboard-section-title{margin:0 0 14px;font-size:1.05rem}
.paid-courses{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}
.paid-course{min-height:180px;display:flex;flex-direction:column;align-items:flex-start;padding:17px;background:var(--db-paper);border:1px solid var(--db-border);border-top:4px solid var(--course-color,#bd531d);border-radius:8px;text-align:left;color:var(--db-ink);cursor:pointer}
.paid-course:hover{border-color:var(--course-color,#bd531d);box-shadow:0 5px 16px #17243a12}
.paid-course .course-name{margin:0 0 7px;font-size:1.15rem;font-weight:750}
.paid-course .course-desc{margin:0;color:var(--db-muted);font-size:.9rem;line-height:1.5}
.course-progress{margin-top:auto;padding-top:16px;color:var(--db-muted);font-size:.8rem}
.dashboard .gm.card{border-radius:8px;box-shadow:none}
.course-nav{display:flex;align-items:center;gap:12px;margin-bottom:20px}
.course-nav button,.lesson button{margin:0;border-radius:6px;background:#253e50;color:#fff;font-size:.9rem}
.course-nav button{padding:9px 13px}
.course-heading{margin:0;color:var(--db-ink);font-size:1.5rem}
.dashboard .lesson{margin:0;padding:clamp(18px,3vw,28px);border:1px solid var(--db-border);border-left:5px solid #bd531d;border-radius:8px;background:#fff;box-shadow:0 8px 24px #17243a0b}
.lesson-stage{margin:0 0 8px;color:#bd531d;font-size:.72rem;font-weight:800;letter-spacing:.1em}
.dashboard .lesson h2{margin:0 0 18px;color:var(--db-ink);font-size:1.35rem}
.lesson-explanation,.lesson-question{line-height:1.7}
.lesson-explanation pre{white-space:pre-wrap}
.dashboard .lesson button{padding:11px 16px}
.answer-label{display:block;margin:18px 0 0;font-weight:700}
.dashboard .lesson textarea{display:block;min-height:150px;margin:8px 0 14px;background:#111827!important;color:#fff!important}
.lesson-complete{padding:26px;background:#fff;border:1px solid var(--db-border);border-radius:8px}
.lesson-complete h2{margin-top:0}
.lesson-complete button{margin:0;border-radius:6px;background:#253e50;color:#fff}
.empty-courses{padding:20px;border:1px dashed var(--db-border);border-radius:8px;color:var(--db-muted)}
@media(max-width:850px){.dashboard-layout{grid-template-columns:minmax(0,1fr) 250px;gap:16px}}
@media(max-width:700px){.dashboard-layout{grid-template-columns:1fr}.dashboard-sidebar{position:static;grid-row:2}.dashboard-head{padding-bottom:18px}}
`;

function readStudiedLessons() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STUDIED_LESSONS_KEY) || "[]");
    return Array.isArray(saved) ? saved : EMPTY_COURSES;
  } catch {
    return EMPTY_COURSES;
  }
}

function ParentLinkCard() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const createCode = async () => {
    setBusy(true);
    setError("");
    const { data, error: rpcError } = await supabase.rpc("create_parent_link_code");
    setBusy(false);
    if (rpcError) {
      console.error("Could not create parent linking code", rpcError);
      setError("Could not create a linking code. Please try again.");
      return;
    }
    setCode(data);
  };

  return (
    <section className="student-link-card">
      <h2>Connect a parent account</h2>
      <p>Generate a one-time code and share it with your parent. It expires in 30 minutes.</p>
      <div className="student-link-actions">
        {code && <output className="student-link-code" aria-label="Parent linking code">{code}</output>}
        <button type="button" onClick={createCode} disabled={busy}>{busy ? "Generating…" : code ? "Generate new code" : "Generate linking code"}</button>
      </div>
      {error && <p className="student-link-error" role="alert">{error}</p>}
    </section>
  );
}

function TeacherLinkCard() {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const joinTeacher = async (event) => {
    event.preventDefault();
    if (!code.trim()) {
      setError("Enter the invite code your teacher shared.");
      return;
    }

    setBusy(true);
    setMessage("");
    setError("");
    try {
      const { error: rpcError } = await supabase.rpc("claim_teacher_link_code", { p_code: code.trim() });
      if (rpcError) throw rpcError;
      setCode("");
      setMessage("You joined your teacher's class. Your progress is now shared with them.");
      window.dispatchEvent(new Event("codebridge:relationships-changed"));
    } catch (linkError) {
      console.error("Could not join teacher roster", linkError);
      setError(linkError.message?.includes("invalid") || linkError.message?.includes("expired")
        ? "That invite code is invalid, expired, or already used. Ask your teacher for a new one."
        : "Could not join the class. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="student-link-card">
      <h2>Join your teacher's class</h2>
      <p>Enter a one-time invite code from your teacher. Your course progress will be shared with them.</p>
      <form className="student-link-actions" onSubmit={joinTeacher}>
        <label className="teacher-code-label" htmlFor="teacher-invite-code">Teacher invite code</label>
        <input
          id="teacher-invite-code"
          className="teacher-code-input"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          autoComplete="off"
          maxLength={32}
          aria-describedby={error ? "teacher-link-error" : undefined}
        />
        <button type="submit" disabled={busy}>{busy ? "Joining…" : "Join class"}</button>
      </form>
      {message && <p className="teacher-link-success" role="status">{message}</p>}
      {error && <p id="teacher-link-error" className="student-link-error" role="alert">{error}</p>}
    </section>
  );
}

export default function Home({ xp, score, streak, answers, setAnswers, feedback, setFeedback, completedIds, onSubmit, courses: enrolledCourses, onSignOut }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, profile, user } = useAuth();
  const courses = location.state?.courses || enrolledCourses || EMPTY_COURSES;
  const [activeCourseId, setActiveCourseId] = useState(null);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [stage, setStage] = useState("explanation");
  const [studiedLessons, setStudiedLessons] = useState(readStudiedLessons);
  const activeCourse = courses.find((course) => course.id === activeCourseId);
  const courseLessons = activeCourse ? getLessonsForCourse(activeCourse.id) : EMPTY_COURSES;
  const lesson = courseLessons[lessonIndex];
  const answerKey = lesson ? `${activeCourseId}:${lesson.id}` : "";
  const lessonFeedback = feedback[answerKey];

  const openCourse = (course) => {
    const lessons = getLessonsForCourse(course.id);
    const firstIncomplete = lessons.findIndex((item) => !completedIds.includes(`${course.id}:${item.id}`));
    const resumeIndex = firstIncomplete === -1 ? lessons.length : firstIncomplete;
    const resumeLesson = lessons[resumeIndex];
    const resumeKey = resumeLesson ? `${course.id}:${resumeLesson.id}` : "";
    const resumeToQuestion = studiedLessons.includes(resumeKey);

    setActiveCourseId(course.id);
    setLessonIndex(resumeIndex);
    setStage(resumeToQuestion ? "question" : "explanation");
    if (resumeToQuestion) {
      setAnswers((items) => ({ ...items, [resumeKey]: "" }));
    }
  };

  const handleSubmit = () => {
    if (!lesson) return false;
    return onSubmit(lesson, answers[answerKey] || "", answerKey);
  };

  const startNextLesson = () => {
    const nextIndex = lessonIndex + 1;
    const nextLesson = courseLessons[nextIndex];
    const nextKey = nextLesson ? `${activeCourseId}:${nextLesson.id}` : "";
    const resumeToQuestion = studiedLessons.includes(nextKey);

    setLessonIndex(nextIndex);
    setStage(resumeToQuestion ? "question" : "explanation");
    if (resumeToQuestion) {
      setAnswers((items) => ({ ...items, [nextKey]: "" }));
    }
  };

  const continueToQuestion = () => {
    setStudiedLessons((items) => {
      if (items.includes(answerKey)) return items;
      const updated = [...items, answerKey];
      try {
        window.localStorage.setItem(STUDIED_LESSONS_KEY, JSON.stringify(updated));
      } catch {
        return updated;
      }
      return updated;
    });
    setAnswers((items) => ({ ...items, [answerKey]: "" }));
    setFeedback((items) => ({ ...items, [answerKey]: undefined }));
    setStage("question");
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      onSignOut();
    } catch (error) {
      console.error("Could not sign out", error);
    }
  };

  return (
    <div className="dashboard">
      <style>{dashboardCss}</style>
      <header className="dashboard-head">
        <div>
          <p className="dashboard-kicker">CODEBRIDGE · LEARNING</p>
          <h1>{activeCourse ? activeCourse.name : "Your dashboard"}</h1>
          <p className="dashboard-sub">{activeCourse ? "Keep building your skills, one lesson at a time." : "Your enrolled courses and learning progress."}</p>
        </div>
        <div className="dashboard-actions">
          <span>{profile?.display_name}</span>
          {activeCourse && <button type="button" onClick={() => navigate("/courses")}>Add courses</button>}
          <button type="button" className="sign-out-button" onClick={handleSignOut}>Sign out</button>
        </div>
      </header>

      <CollaborationHub role="student" user={user} />

      <div className="dashboard-layout">
        <main className="dashboard-main">
          {!activeCourse ? (
            <>
              <h2 className="dashboard-section-title">Your paid courses</h2>
              {courses.length ? (
                <div className="paid-courses">
                  {courses.map((course) => {
                    const courseLessonsForCard = getLessonsForCourse(course.id);
                    const done = courseLessonsForCard.filter((item) => completedIds.includes(`${course.id}:${item.id}`)).length;
                    return (
                      <button key={course.id} type="button" className="paid-course" style={{ "--course-color": course.color }} onClick={() => openCourse(course)}>
                        <span className="course-name">{course.name}</span>
                        <span className="course-desc">{course.desc}</span>
                        <span className="course-progress">{done} of {courseLessonsForCard.length} lessons complete</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-courses">No paid courses are available for this account.</div>
              )}
              <ParentLinkCard />
              <TeacherLinkCard />
            </>
          ) : lesson ? (
            <>
              <div className="course-nav">
                <button type="button" onClick={() => setActiveCourseId(null)}>← Dashboard</button>
                <p className="course-heading">{activeCourse.name} · Lesson {lessonIndex + 1}</p>
              </div>
              <Lesson
                lesson={lesson}
                stage={stage}
                value={answers[answerKey] || ""}
                feedback={lessonFeedback}
                onChange={(value) => setAnswers((items) => ({ ...items, [answerKey]: value }))}
                onContinue={continueToQuestion}
                onSubmit={handleSubmit}
                onNextLesson={startNextLesson}
                nextLabel={lessonIndex === courseLessons.length - 1 ? "Finish course" : "Next lesson"}
              />
            </>
          ) : (
            <section className="lesson-complete">
              <p className="dashboard-kicker">COURSE COMPLETE</p>
              <h2>You finished {activeCourse.name}</h2>
              <p>Your progress has been saved. Revisit the course dashboard any time.</p>
              <button type="button" onClick={() => setActiveCourseId(null)}>Return to dashboard</button>
            </section>
          )}
        </main>

        <aside className="dashboard-sidebar" aria-label="Learning stats and leaderboard">
          <Leaderboard load={DEMO_LEADERBOARD} meId="you" />
          <section className="gm card dashboard-stats">
            <h2>Learning stats</h2>
            <p><strong>{xp}</strong> XP earned</p>
            <p><strong>{score}</strong> questions correct</p>
            <p><strong>{streak}</strong> current streak</p>
          </section>
        </aside>
      </div>
    </div>
  );
}