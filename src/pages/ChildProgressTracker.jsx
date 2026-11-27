import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { getLessonsForCourse } from "../data/lessons";
import { supabase } from "../lib/supabase";
import CollaborationHub from "../components/CollaborationHub";
import "./ChildProgressTracker.css";

function courseProgress(courseRows, completedIds) {
  return courseRows.map((course) => {
    const lessons = getLessonsForCourse(course.course_id);
    const completed = lessons.filter((lesson) =>
      completedIds.includes(`${course.course_id}:${lesson.id}`)
    ).length;
    return {
      ...course,
      lessonsCount: lessons.length,
      completed,
      percentage: lessons.length ? Math.round((completed / lessons.length) * 100) : 0,
    };
  });
}

export default function ChildProgressTracker() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [children, setChildren] = useState([]);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadChildren = useCallback(async () => {
    const { data: links, error: linkError } = await supabase
      .from("parent_student_links")
      .select("student_id")
      .eq("parent_id", user.id);
    if (linkError) {
      console.error("Could not load linked students", linkError);
      setError("Could not load linked student accounts.");
      setLoading(false);
      return;
    }

    const ids = links.map((link) => link.student_id);
    if (!ids.length) {
      setChildren([]);
      setLoading(false);
      return;
    }

    const [profiles, progress, courses] = await Promise.all([
      supabase.from("profiles").select("id, display_name").in("id", ids),
      supabase.from("student_progress").select("student_id, xp, streak, completed_ids").in("student_id", ids),
      supabase.from("course_enrollments").select("student_id, course_id, course_name, course_color").in("student_id", ids).eq("status", "active"),
    ]);
    const failed = [profiles.error, progress.error, courses.error].find(Boolean);
    if (failed) {
      console.error("Could not load linked student progress", failed);
      setError("Could not load student progress. Please try again.");
      setLoading(false);
      return;
    }

    setChildren(ids.map((id) => {
      const profile = profiles.data.find((item) => item.id === id);
      const studentProgress = progress.data.find((item) => item.student_id === id);
      const studentCourses = courses.data.filter((item) => item.student_id === id);
      const completedIds = studentProgress?.completed_ids || [];
      const courseRows = courseProgress(studentCourses, completedIds);
      const lessonCount = courseRows.reduce((sum, course) => sum + course.lessonsCount, 0);
      const completedCount = courseRows.reduce((sum, course) => sum + course.completed, 0);

      return {
        id,
        name: profile?.display_name || "Student",
        xp: studentProgress?.xp || 0,
        streak: studentProgress?.streak || 0,
        completedCount,
        lessonCount,
        overall: lessonCount ? Math.round(completedCount / lessonCount * 100) : 0,
        courses: courseRows,
        completedLessons: courseRows.flatMap((course) =>
          getLessonsForCourse(course.course_id)
            .filter((lesson) => completedIds.includes(`${course.course_id}:${lesson.id}`))
            .map((lesson) => ({ course: course.course_name, title: lesson.title }))
        ),
      };
    }));
    setLoading(false);
  }, [user.id]);

  useEffect(() => {
    void Promise.resolve()
      .then(loadChildren)
      .catch((loadError) => {
        console.error("Could not load linked student data", loadError);
        setError("Could not load linked student data. Please try again.");
        setLoading(false);
      });
  }, [loadChildren]);

  const linkStudent = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    const normalizedCode = code.trim().toLowerCase();
    if (!/^[a-f0-9]{8}$/.test(normalizedCode)) {
      setError("Enter the 8-character linking code from the student account.");
      return;
    }

    setSaving(true);
    setLoading(true);
    const { error: linkError } = await supabase.rpc("claim_parent_link_code", {
      p_code: normalizedCode,
    });
    setSaving(false);
    if (linkError) {
      console.error("Could not link student account", linkError);
      setError(linkError.message.includes("expired") || linkError.message.includes("invalid")
        ? "That code is invalid, expired, or already used. Ask the student to generate a new one."
        : "Could not link the student account. Please try again.");
      return;
    }
    setCode("");
    setMessage("Student account linked successfully.");
    window.dispatchEvent(new Event("codebridge:relationships-changed"));
    await loadChildren();
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate("/parent-login", { replace: true });
    } catch (signOutError) {
      console.error("Could not sign out", signOutError);
      setError("Sign out failed. Please try again.");
    }
  };

  return (
    <main className="parent-dashboard">
      <div className="parent-dashboard-inner">
        <header className="parent-header">
          <div>
            <p className="parent-eyebrow">CODEBRIDGE · FAMILY</p>
            <h1>Learning, at a glance</h1>
            <p className="parent-intro">See what your child is learning and celebrate every step forward.</p>
          </div>
          <div className="parent-header-actions">
            <button type="button" className="parent-sign-out" onClick={handleSignOut}>Sign out</button>
          </div>
        </header>

        <section className="parent-link-panel">
          <div>
            <p className="parent-label">LINK A STUDENT ACCOUNT</p>
            <h2>Connect to your child’s progress</h2>
            <p>Ask your child to create a linking code from their learning dashboard, then enter it here. Codes expire after 30 minutes.</p>
          </div>
          <form onSubmit={linkStudent}>
            <label htmlFor="student-link-code">Student linking code</label>
            <div className="parent-link-form">
              <input id="student-link-code" value={code} maxLength={8} autoComplete="off" onChange={(event) => setCode(event.target.value.toLowerCase())} placeholder="8-character code" />
              <button type="submit" disabled={saving}>{saving ? "Linking…" : "Link account"}</button>
            </div>
          </form>
          {error && <p className="parent-form-error" role="alert">{error}</p>}
          {message && <p className="parent-form-success" role="status">{message}</p>}
        </section>

        <CollaborationHub role="parent" user={user} />

        <div className="parent-linked-heading">
          <div><p className="parent-label">FAMILY ACCOUNTS</p><h2>Linked students</h2></div>
          <span>{children.length} {children.length === 1 ? "student" : "students"}</span>
        </div>

        {loading ? (
          <p className="parent-loading">Loading linked student progress…</p>
        ) : error && !children.length ? (
          <p className="parent-load-error" role="alert">{error}</p>
        ) : children.length ? (
          <div className="parent-child-list">
            {children.map((child) => (
              <section className="parent-child-card" key={child.id}>
                <header className="parent-child-heading">
                  <div className="parent-avatar" aria-hidden="true">{child.name.slice(0, 1).toUpperCase()}</div>
                  <div><p className="parent-label">STUDENT</p><h2>{child.name}</h2><span>{child.overall}% overall progress</span></div>
                  <div className="parent-child-stats"><strong>{child.xp} XP</strong><strong>{child.streak} streak</strong></div>
                </header>

                <div className="parent-stat-grid">
                  <article className="parent-stat-card"><span className="parent-stat-icon parent-icon-violet">✓</span><div><strong>{child.completedCount}<small> / {child.lessonCount}</small></strong><span>Lessons completed</span></div></article>
                  <article className="parent-stat-card"><span className="parent-stat-icon parent-icon-amber">★</span><div><strong>{child.xp}</strong><span>Experience points</span></div></article>
                  <article className="parent-stat-card"><span className="parent-stat-icon parent-icon-green">↗</span><div><strong>{child.streak}</strong><span>Current streak</span></div></article>
                </div>

                <div className="parent-content-grid">
                  <section className="parent-panel parent-courses">
                    <div className="parent-panel-heading"><div><p className="parent-label">LEARNING PATH</p><h2>Course progress</h2></div></div>
                    {child.courses.length ? (
                      <div className="parent-course-list">
                        {child.courses.map((course) => (
                          <article className="parent-course" key={course.course_id}>
                            <div className="parent-course-mark" style={{ backgroundColor: course.course_color || "#5872d8" }}>{course.course_name.slice(0, 1)}</div>
                            <div className="parent-course-info">
                              <div className="parent-course-heading"><h3>{course.course_name}</h3><span>{course.completed} of {course.lessonsCount} lessons</span></div>
                              <div className="parent-progress-track" role="progressbar" aria-label={`${course.course_name} progress`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={course.percentage}><span style={{ width: `${course.percentage}%`, backgroundColor: course.course_color || "#5872d8" }} /></div>
                              <div className="parent-course-foot"><span>{course.percentage === 100 ? "Course complete" : course.percentage ? "In progress" : "Ready to begin"}</span><strong>{course.percentage}%</strong></div>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : <p className="parent-milestone-empty">No course enrollments yet.</p>}
                  </section>
                  <section className="parent-panel parent-milestones">
                    <div className="parent-panel-heading"><div><p className="parent-label">MOMENTS TO CELEBRATE</p><h2>Completed lessons</h2></div></div>
                    {child.completedLessons.length ? (
                      <ul className="parent-milestone-list">
                        {child.completedLessons.slice(-5).reverse().map((lesson, index) => (
                          <li key={`${lesson.course}-${lesson.title}-${index}`}><span className="parent-milestone-check">✓</span><span><strong>{lesson.title}</strong><small>{lesson.course}</small></span></li>
                        ))}
                      </ul>
                    ) : <div className="parent-milestone-empty"><p>Finished lessons will show up here. Every new skill is worth celebrating!</p></div>}
                  </section>
                </div>
              </section>
            ))}
          </div>
        ) : (
          <section className="parent-empty-state">
            <span aria-hidden="true">✦</span>
            <h3>No linked students yet</h3>
            <p>Enter a linking code from your child’s account to see their progress.</p>
          </section>
        )}
      </div>
    </main>
  );
}
