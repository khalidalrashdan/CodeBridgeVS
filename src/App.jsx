import { useEffect, useState } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import "./styles.css";
import { cleanCode } from "./data/lessons";
import Home from "./pages/Homepage";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import CourseSelection from "./pages/CourseSelection";
import PaymentPage from "./pages/PaymentPage";
import ChildProgressTracker from "./pages/ChildProgressTracker";
import ParentSignIn from "./pages/ParentSignIn";
import TeacherDashboard from "./pages/TeacherDashboard";
import CommercialSite from "./pages/CommercialSite";
import DemoExperience from "./pages/DemoExperience";
import { AuthProvider } from "./auth/AuthProvider";
import { useAuth } from "./auth/useAuth";
import { supabase } from "./lib/supabase";

function RequireRole({ role, children }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <p className="app-status">Loading your account…</p>;
  if (!user) return <Navigate to={role === "parent" ? "/parent-login" : "/auth"} replace />;
  if (!profile) return <p className="app-status">Your account profile is not available. Contact support.</p>;
  if (profile.role !== role) return <Navigate to={profile.role === "parent" ? "/parents" : profile.role === "teacher" ? "/teachers" : "/learn"} replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

function AppRoutes() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, loading: authLoading } = useAuth();
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answers, setAnswers] = useState({});
  const [feedback, setFeedback] = useState({});
  const [completedIds, setCompletedIds] = useState([]);
  const [courses, setCourses] = useState([]);
  const [progressLoading, setProgressLoading] = useState(true);
  const [progressUserId, setProgressUserId] = useState(null);
  const [progressError, setProgressError] = useState("");

  const score = completedIds.length;

  useEffect(() => {
    let cancelled = false;

    const loadStudentData = async () => {
      if (authLoading) return;
      if (!user || profile?.role !== "student") {
        setProgressUserId(null);
        setProgressError("");
        setProgressLoading(false);
        return;
      }

      setProgressLoading(true);
      setProgressUserId(null);
      setProgressError("");
      const [progressResult, coursesResult] = await Promise.all([
        supabase.from("student_progress").select("xp, streak, completed_ids").eq("student_id", user.id).maybeSingle(),
        supabase.from("course_enrollments").select("course_id, course_name, course_color").eq("student_id", user.id).eq("status", "active"),
      ]);

      if (cancelled) return;
      if (progressResult.error || coursesResult.error) {
        const error = progressResult.error || coursesResult.error;
        console.error("Could not load student data", error);
        setProgressError("Couldn't load saved learning data. Check your connection and try again.");
      } else {
        setXp(progressResult.data?.xp || 0);
        setStreak(progressResult.data?.streak || 0);
        setCompletedIds(progressResult.data?.completed_ids || []);
        setProgressUserId(user.id);
        setCourses((coursesResult.data || []).map((course) => ({
          id: course.course_id,
          name: course.course_name,
          color: course.course_color,
        })));
      }
      setProgressLoading(false);
    };

    void loadStudentData().catch((error) => {
      if (cancelled) return;
      console.error("Could not request student data", error);
      setProgressError("Couldn't load saved learning data. Check your connection and try again.");
      setProgressLoading(false);
    });
    return () => { cancelled = true; };
  }, [authLoading, profile?.role, user]);

  useEffect(() => {
    if (!user || profile?.role !== "student" || progressLoading || progressUserId !== user.id) return;
    const saveProgress = async () => {
      const { error } = await supabase.rpc("save_student_progress", {
        p_xp: xp,
        p_streak: streak,
        p_completed_ids: completedIds,
      });
      if (error) {
        console.error("Could not save student progress", error);
        setProgressError("Your progress could not be saved. Check your connection and retry.");
      } else {
        setProgressError("");
      }
    };
    void saveProgress();
  }, [completedIds, progressLoading, progressUserId, profile?.role, streak, user, xp]);

  const handleSubmit = (lesson, answer, answerKey) => {
    const correct = lesson.check(cleanCode(answer || ""));
    setFeedback((f) => ({
      ...f,
      [answerKey]: { correct, text: correct ? "🎉 Correct! ⭐ +25 XP!" : lesson.hint },
    }));

    if (!correct) {
      setStreak(0);
      return false;
    }

    if (!completedIds.includes(answerKey)) {
      setCompletedIds((ids) => [...ids, answerKey]);
      setStreak((s) => s + 1);
      setXp((x) => x + 25);
    }
    return true;
  };

  return (
    <div className={`container${location.pathname === "/" ? " commercial-container" : ""}${location.pathname === "/demo" ? " demo-container" : ""}${location.pathname === "/learn" ? " learn-container" : ""}${location.pathname === "/parents" ? " parent-container" : ""}${location.pathname === "/parent-login" ? " parent-login-container" : ""}${location.pathname === "/teachers" ? " teacher-container" : ""}`}>
      {!["/", "/demo", "/learn", "/parents", "/parent-login", "/teachers"].includes(location.pathname) && <>
        <h1>💻 CODEBRIDGE</h1>
        <h2 className="main-title">🚀 Coding Fundamentals</h2>
      </>}

      
<Routes>
  <Route path="/" element={<CommercialSite />} />
  <Route path="/demo" element={<DemoExperience />} />

  <Route path="/auth" element={authLoading ? <p className="app-status">Checking your account…</p> : user ? <Navigate to={profile?.role === "parent" ? "/parents" : profile?.role === "teacher" ? "/teachers" : "/learn"} replace /> : <Auth />} />
  <Route
    path="/courses"
    element={
      <RequireRole role="student">
      <CourseSelection
        onConfirm={(courses) => navigate("/payment", { state: { courses } })}
      />
      </RequireRole>
    }
  />
  <Route path="/payment" element={<RequireRole role="student"><PaymentPage /></RequireRole>} />
  <Route path="/parent-login" element={authLoading ? <p className="app-status">Checking your account…</p> : user ? <Navigate to={profile?.role === "parent" ? "/parents" : profile?.role === "teacher" ? "/teachers" : "/learn"} replace /> : <ParentSignIn />} />
  <Route
    path="/parents"
    element={
      <RequireRole role="parent">
        <ChildProgressTracker
          userId={user?.id}
        />
      </RequireRole>
    }
  />
  <Route path="/teachers" element={<RequireRole role="teacher"><TeacherDashboard /></RequireRole>} />

  <Route
    path="/learn"
    element={
      <RequireRole role="student">
      {progressLoading ? <p className="app-status">Loading your learning progress…</p> : progressUserId !== user?.id ? <p className="app-error" role="alert">{progressError || "Student learning data is unavailable."}</p> : <Home
        xp={xp}
        score={score}
        streak={streak}
        answers={answers}
        setAnswers={setAnswers}
        feedback={feedback}
        setFeedback={setFeedback}
        completedIds={completedIds}
        onSubmit={handleSubmit}
        courses={courses}
        onSignOut={() => navigate("/auth", { replace: true })}
      />
      }
      </RequireRole>
    }
  />

  <Route path="*" element={<NotFound />} />
</Routes>
{profile?.role === "student" && progressError && <p className="app-error" role="alert">{progressError}</p>}

    </div>
  );
}