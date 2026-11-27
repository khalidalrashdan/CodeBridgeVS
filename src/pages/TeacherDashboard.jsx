import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { getLessonsForCourse } from "../data/lessons";
import { supabase } from "../lib/supabase";
import CollaborationHub from "../components/CollaborationHub";
import "./TeacherDashboard.css";

const EMPTY_LIST = [];

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const [students, setStudents] = useState(EMPTY_LIST);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [creatingCode, setCreatingCode] = useState(false);

  useEffect(() => {
    let active = true;

    const loadRoster = async () => {
      setLoading(true);
      setError("");
      const { data: links, error: linksError } = await supabase
        .from("teacher_student_links")
        .select("student_id")
        .eq("teacher_id", user.id);

      if (linksError) throw linksError;
      const studentIds = (links || []).map((link) => link.student_id);
      if (!studentIds.length) {
        if (active) setStudents([]);
        return;
      }

      const [profilesResult, progressResult, coursesResult] = await Promise.all([
        supabase.from("profiles").select("id, display_name").in("id", studentIds),
        supabase.from("student_progress").select("student_id, xp, streak, completed_ids").in("student_id", studentIds),
        supabase.from("course_enrollments").select("student_id, course_id, course_name, course_color").in("student_id", studentIds).eq("status", "active"),
      ]);
      const failedResult = [profilesResult, progressResult, coursesResult].find((result) => result.error);
      if (failedResult?.error) throw failedResult.error;

      const roster = studentIds.map((studentId) => {
        const studentProfile = profilesResult.data.find((item) => item.id === studentId);
        const progress = progressResult.data.find((item) => item.student_id === studentId);
        const completedIds = Array.isArray(progress?.completed_ids) ? progress.completed_ids : [];
        const courses = coursesResult.data
          .filter((item) => item.student_id === studentId)
          .map((course) => {
            const lessons = getLessonsForCourse(course.course_id);
            return {
              ...course,
              lessonTotal: lessons.length,
              lessonDone: lessons.filter((lesson) => completedIds.includes(`${course.course_id}:${lesson.id}`)).length,
            };
          });
        const lessonCount = courses.reduce((total, course) => total + course.lessonTotal, 0);
        const completedCount = courses.reduce((total, course) => total + course.lessonDone, 0);
        return {
          id: studentId,
          name: studentProfile?.display_name || "Student",
          xp: progress?.xp || 0,
          streak: progress?.streak || 0,
          completedCount,
          lessonCount,
          courses,
          percentage: lessonCount ? Math.round(completedCount * 100 / lessonCount) : 0,
        };
      }).sort((a, b) => a.name.localeCompare(b.name));

      if (active) setStudents(roster);
    };

    void loadRoster().catch((loadError) => {
      console.error("Could not load teacher roster", loadError);
      if (active) setError("Couldn't load your class roster. Check your connection and try again.");
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => { active = false; };
  }, [user.id]);

  const createInviteCode = async () => {
    setCreatingCode(true);
    setInviteError("");
    try {
      const { data, error: rpcError } = await supabase.rpc("create_teacher_link_code");
      if (rpcError) throw rpcError;
      setInviteCode(data);
    } catch (codeError) {
      console.error("Could not create teacher invite code", codeError);
      setInviteError("Couldn't create an invite code. Please try again.");
    } finally {
      setCreatingCode(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate("/auth", { replace: true });
    } catch (signOutError) {
      console.error("Could not sign out", signOutError);
      setError("Couldn't sign out. Please try again.");
    }
  };

  const courseCount = students.reduce((total, student) => total + student.courses.length, 0);
  const completedCount = students.reduce((total, student) => total + student.completedCount, 0);

  return (
    <div className="teacher-dashboard">
      <header className="teacher-header">
        <div>
          <p className="teacher-eyebrow">CODEBRIDGE · TEACHER SPACE</p>
          <h1>Classroom dashboard</h1>
          <p className="teacher-subtitle">Track learning progress for students who have joined your class.</p>
        </div>
        <div className="teacher-header-actions">
          <span>{profile?.display_name}</span>
          <button type="button" onClick={handleSignOut}>Sign out</button>
        </div>
      </header>

      {error && <p className="teacher-error" role="alert">{error}</p>}

      <CollaborationHub role="teacher" user={user} />

      <section className="teacher-invite">
        <div>
          <p className="teacher-eyebrow">BUILD YOUR CLASS</p>
          <h2>Invite a student</h2>
          <p>Generate a one-time code and share it with a student. They choose whether to join your roster. Codes expire after 30 minutes.</p>
        </div>
        <div className="teacher-invite-actions">
          {inviteCode && <output className="teacher-code" aria-label="Student invite code">{inviteCode}</output>}
          <button type="button" onClick={createInviteCode} disabled={creatingCode}>
            {creatingCode ? "Generating…" : inviteCode ? "Generate new code" : "Generate invite code"}
          </button>
          {inviteError && <p className="teacher-error" role="alert">{inviteError}</p>}
        </div>
      </section>

      <section className="teacher-stat-grid" aria-label="Class overview">
        <article><span>Students</span><strong>{students.length}</strong></article>
        <article><span>Active course enrollments</span><strong>{courseCount}</strong></article>
        <article><span>Lessons completed</span><strong>{completedCount}</strong></article>
      </section>

      <section className="teacher-roster">
        <div className="teacher-roster-heading">
          <div><p className="teacher-eyebrow">YOUR CLASS</p><h2>Student progress</h2></div>
          <span>{students.length} {students.length === 1 ? "student" : "students"}</span>
        </div>
        {loading ? <p className="teacher-empty">Loading your class…</p> : students.length ? (
          <div className="teacher-student-list">
            {students.map((student) => (
              <article className="teacher-student-card" key={student.id}>
                <header>
                  <div className="teacher-avatar" aria-hidden="true">{student.name.slice(0, 1).toUpperCase()}</div>
                  <div className="teacher-student-name"><h3>{student.name}</h3><span>{student.courses.length} active {student.courses.length === 1 ? "course" : "courses"}</span></div>
                  <div className="teacher-student-xp"><strong>{student.xp} XP</strong><span>{student.streak} day streak</span></div>
                </header>
                <div className="teacher-progress">
                  <div><span>Course lesson progress</span><strong>{student.completedCount} / {student.lessonCount} · {student.percentage}%</strong></div>
                  <div className="teacher-progress-track" role="progressbar" aria-label={`${student.name} lesson progress`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={student.percentage}>
                    <span style={{ width: `${student.percentage}%` }} />
                  </div>
                </div>
                {student.courses.length ? (
                  <ul className="teacher-course-list">
                    {student.courses.map((course) => {
                      return <li key={course.course_id}><span className="teacher-course-dot" style={{ backgroundColor: course.course_color }} />{course.course_name}<span>{course.lessonDone} / {course.lessonTotal} lessons</span></li>;
                    })}
                  </ul>
                ) : <p className="teacher-no-courses">No active courses yet.</p>}
              </article>
            ))}
          </div>
        ) : (
          <div className="teacher-empty">
            <h3>Your class is ready to grow</h3>
            <p>Generate an invite code above and share it with students to see their learning progress here.</p>
          </div>
        )}
      </section>
    </div>
  );
}
