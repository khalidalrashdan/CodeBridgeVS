import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

const COURSE_PRICE = 10;
const TUTORING_PRICE = 8;
const EMPTY_COURSES = [];
const fmt = (n) => "BD " + n.toFixed(3);
const TUTORS = [
  { id: "aisha", name: "Aisha Rahman", specialty: "Web development", days: [1, 3, 5], times: ["09:00", "14:00", "17:30"] },
  { id: "daniel", name: "Daniel Joseph", specialty: "Programming foundations", days: [2, 4, 6], times: ["10:00", "13:30", "18:00"] },
  { id: "priya", name: "Priya Nair", specialty: "Full-stack development", days: [1, 4, 6], times: ["08:30", "12:00", "14:00", "16:00"] },
];
const availableDates = (days) => {
  const dates = [];
  for (let offset = 1; offset <= 21; offset++) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + offset);
    if (!days.includes(date.getDay())) continue;
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    dates.push({
      value,
      label: date.toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" }),
    });
  }
  return dates;
};

function Field({ id, label, error, children }) {
  return (
    <div className="pp-field">
      <label htmlFor={id}>{label}</label>
      {children}
      <div className="pp-msg" role="alert">{error}</div>
    </div>
  );
}

export default function PaymentPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const courses = location.state?.courses ?? EMPTY_COURSES;
  const [tutoringCourses, setTutoringCourses] = useState([]);
  const [tutorsByCourse, setTutorsByCourse] = useState({});
  const [sessions, setSessions] = useState({});
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");

  const courseTotal = COURSE_PRICE * courses.length;
  const tutoringTotal = TUTORING_PRICE * tutoringCourses.length;
  const total = courseTotal + tutoringTotal;

  useEffect(() => {
    if (courses.length === 0) {
      navigate("/courses", { replace: true });
      return;
    }
    if (status !== "done") return;

    const timeout = window.setTimeout(() => {
      navigate("/learn", { replace: true, state: { courses } });
    }, 1500);
    return () => window.clearTimeout(timeout);
  }, [courses, navigate, status]);

  const validate = () => {
    const e = {};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) e.email = "Enter a valid email address.";
    const sessionErrors = {};
    tutoringCourses.forEach((courseId) => {
      if (!tutorsByCourse[courseId]) {
        sessionErrors[courseId] = "Choose a tutor for this subject.";
      } else if (!sessions[courseId]?.date || !sessions[courseId]?.time) {
        sessionErrors[courseId] = "Choose an available date and time.";
      }
    });
    const selectedSessions = courses
      .filter((course) => tutoringCourses.includes(course.id))
      .map((course) => ({ course, session: sessions[course.id] }))
      .filter(({ session }) => session?.date && session?.time);
    selectedSessions.forEach(({ course, session }) => {
      const conflict = selectedSessions.find(({ course: otherCourse, session: otherSession }) =>
        otherCourse.id !== course.id &&
        otherSession.date === session.date &&
        otherSession.time === session.time
      );
      if (conflict) {
        sessionErrors[course.id] = `This time overlaps with ${conflict.course.name}. Change this date or time.`;
      }
    });
    if (Object.keys(sessionErrors).length) {
      e.sessions = sessionErrors;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const toggleTutoringCourse = (courseId) => {
    setTutoringCourses((current) =>
      current.includes(courseId)
        ? current.filter((id) => id !== courseId)
        : [...current, courseId]
    );
    setTutorsByCourse((current) => {
      const next = { ...current };
      if (tutoringCourses.includes(courseId)) delete next[courseId];
      return next;
    });
    if (tutoringCourses.includes(courseId)) {
      setSessions((current) => {
        const next = { ...current };
        delete next[courseId];
        return next;
      });
    }
    setErrors((current) => ({ ...current, sessions: undefined }));
  };

  const chooseTutor = (courseId, tutorId) => {
    setTutorsByCourse((current) => ({ ...current, [courseId]: tutorId }));
    setSessions((current) => ({ ...current, [courseId]: {} }));
    setErrors((current) => {
      if (!current.sessions?.[courseId]) return current;
      const sessionErrors = { ...current.sessions };
      delete sessionErrors[courseId];
      return { ...current, sessions: Object.keys(sessionErrors).length ? sessionErrors : undefined };
    });
  };

  const updateSession = (courseId, key, value) => {
    setSessions((current) => ({
      ...current,
      [courseId]: { ...current[courseId], [key]: value, ...(key === "date" ? { time: "" } : {}) },
    }));
    setErrors((current) => {
      if (!current.sessions?.[courseId]) return current;
      const sessionErrors = { ...current.sessions };
      delete sessionErrors[courseId];
      return { ...current, sessions: Object.keys(sessionErrors).length ? sessionErrors : undefined };
    });
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setStatus("processing");
    const selectedCourses = courses.map((course) => ({
      id: course.id,
      name: course.name,
      color: course.color,
    }));
    const selectedSessions = courses
      .filter((course) => tutoringCourses.includes(course.id))
      .map((course) => ({
        course_id: course.id,
        tutor_id: tutorsByCourse[course.id],
        date: sessions[course.id].date,
        time: sessions[course.id].time,
      }));
    let checkoutError;
    try {
      const result = await supabase.rpc("complete_demo_checkout", {
        p_courses: selectedCourses,
        p_sessions: selectedSessions,
        p_contact_email: email,
      });
      checkoutError = result.error;
    } catch (requestError) {
      console.error("Checkout request failed", requestError);
      checkoutError = requestError;
    }
    if (checkoutError) {
      console.error("Could not save checkout", checkoutError);
      const isSlotConflict = checkoutError.message?.includes("no longer available") || checkoutError.message?.includes("not available");
      setErrors({
        checkout: isSlotConflict
          ? "That tutor slot has just been booked. Please choose a different date or time."
          : "Checkout could not be saved. Check your connection and try again.",
      });
      setStatus("idle");
      return;
    }
    setStatus("done");
  };

  const payLabel = status === "processing" ? "Saving…" : "Complete demo checkout";

  return (
    <div className="pp">
      <style>{css}</style>
      <div className="pp-wrap">
        <main className="pp-panel">
          {status === "done" ? (
            <div className="pp-done" role="status">
              <div className="pp-check" aria-hidden="true">✓</div>
              <h1>Demo checkout complete</h1>
              <p className="pp-sub">
                Your selected courses and tutoring sessions have been saved for <strong>{email}</strong>.
              </p>
              <p className="pp-sub">No payment was charged. Taking you to your course dashboard…</p>
            </div>
          ) : (
            <>
              <h1>Review your enrollment</h1>
              <p className="pp-sub">This checkout is a project demo and does not charge a payment method.</p>

              <form onSubmit={submit} noValidate>
                <Field id="email" label="Contact email" error={errors.email}>
                  <input id="email" type="email" autoComplete="email" placeholder="you@example.com"
                    value={email} onChange={(event) => setEmail(event.target.value)} />
                </Field>

                <section className="pp-tutoring" aria-label="Optional one-on-one tutoring">
                  <div className="pp-tutoring-heading">
                    <h2>Choose 1-on-1 tutoring subjects</h2>
                    <p>Add a personal session only for subjects where you would like extra support. {fmt(TUTORING_PRICE)} per subject.</p>
                  </div>
                  <div className="pp-subject-options">
                    {courses.map((course) => {
                      const selected = tutoringCourses.includes(course.id);
                      const selectedTutor = TUTORS.find((tutor) => tutor.id === tutorsByCourse[course.id]);
                      const sessionError = errors.sessions?.[course.id];

                      return (
                        <article className={"pp-subject-option" + (selected ? " selected" : "")} key={course.id}>
                          <label className="pp-subject-toggle" htmlFor={`tutoring-${course.id}`}>
                            <input
                              id={`tutoring-${course.id}`}
                              type="checkbox"
                              checked={selected}
                              onChange={() => toggleTutoringCourse(course.id)}
                            />
                            <span>
                              <b>{course.name} tutoring</b>
                              <small>{selected ? `One personal session · ${fmt(TUTORING_PRICE)}` : "Optional · select to add"}</small>
                            </span>
                          </label>

                          {selected && (
                            <div className="pp-subject-booking">
                              <label>
                                Tutor
                                <select
                                  value={tutorsByCourse[course.id] || ""}
                                  onChange={(event) => chooseTutor(course.id, event.target.value)}
                                >
                                  <option value="">Choose a tutor</option>
                                  {TUTORS.map((tutor) => (
                                    <option key={tutor.id} value={tutor.id}>
                                      {tutor.name} · {tutor.specialty}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              {selectedTutor && (
                                <div className="pp-session-fields">
                                  <label>
                                    Date
                                    <select
                                      value={sessions[course.id]?.date || ""}
                                      onChange={(event) => updateSession(course.id, "date", event.target.value)}
                                    >
                                      <option value="">Choose date</option>
                                      {availableDates(selectedTutor.days).map((date) => (
                                        <option key={date.value} value={date.value}>{date.label}</option>
                                      ))}
                                    </select>
                                  </label>
                                  <label>
                                    Time
                                    <select
                                      value={sessions[course.id]?.time || ""}
                                      disabled={!sessions[course.id]?.date}
                                      onChange={(event) => updateSession(course.id, "time", event.target.value)}
                                    >
                                      <option value="">Choose time</option>
                                      {selectedTutor.times.map((time) => (
                                        <option key={time} value={time}>{time}</option>
                                      ))}
                                    </select>
                                  </label>
                                </div>
                              )}
                              {sessionError && <p className="pp-msg" role="alert">{sessionError}</p>}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                  {courses.length === 0 && <p className="pp-sub">Add a course to choose its optional tutoring session.</p>}
                </section>

                {errors.checkout && <p className="pp-msg" role="alert">{errors.checkout}</p>}
                <button className="pp-pay" type="submit" disabled={status === "processing"}>{payLabel}</button>
                <p className="pp-note">Demo checkout only. No card information is requested or payment charged.</p>
              </form>
            </>
          )}
        </main>

        <aside className="pp-summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <div className="pp-item">
            <div>
              Course enrollment ({courses.length})
              <small>{courses.map((course) => course.name).join(", ")}</small>
            </div>
            <div>{fmt(courseTotal)}</div>
          </div>
          {tutoringCourses.length > 0 && (
            <div className="pp-item">
              <div>
                1-on-1 tutoring ({tutoringCourses.length} {tutoringCourses.length === 1 ? "session" : "sessions"})
                <small>{courses.filter((course) => tutoringCourses.includes(course.id)).map((course) => course.name).join(", ")}</small>
              </div>
              <div>{fmt(tutoringTotal)}</div>
            </div>
          )}
          <div className="pp-total"><span>Total</span><span>{fmt(total)}</span></div>
        </aside>
      </div>
    </div>
  );
}

const css = `
.pp{--bg:#eef2f6;--surface:#fff;--ink:#14213d;--muted:#5d6b82;--line:#d5dce6;--accent:#2f5bea;--accent-ink:#fff;--err:#c62f3e;--ok:#1b7f4b;--sum:#f6f8fb;
  min-height:100vh;background:var(--bg);color:var(--ink);font-family:Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.5}
@media (prefers-color-scheme:dark){.pp{--bg:#0e1626;--surface:#16213a;--ink:#e8edf7;--muted:#9aa8c2;--line:#2a3856;--accent:#6c8cff;--accent-ink:#0e1626;--err:#ff7d88;--ok:#5fd394;--sum:#1b2848}}
.pp *{box-sizing:border-box}
.pp-wrap{max-width:960px;margin:0 auto;padding:32px 20px;display:grid;grid-template-columns:1fr 340px;gap:24px;align-items:start}
@media(max-width:780px){.pp-wrap{grid-template-columns:1fr}.pp-summary{order:-1}}
.pp h1{font-size:1.6rem;margin:0 0 4px;letter-spacing:-.02em}
.pp h2{font-size:1rem;margin:0 0 14px}
.pp-sub{color:var(--muted);margin:0 0 24px}
.pp-panel{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:24px}
.pp-summary{background:var(--sum);border:1px solid var(--line);border-radius:14px;padding:24px}
.pp-item{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}
.pp-item small{display:block;color:var(--muted)}
.pp-total{display:flex;justify-content:space-between;padding-top:14px;margin-top:8px;font-size:1.2rem;font-weight:700}
.pp-field{margin-bottom:16px}
.pp label{display:block;font-weight:600;font-size:.88rem;margin-bottom:6px}
.pp input,.pp select{width:100%;font:inherit;color:var(--ink);background:var(--surface);border:1.5px solid var(--line);border-radius:9px;padding:11px 12px}
.pp input:focus,.pp select:focus,.pp button:focus-visible{outline:3px solid color-mix(in srgb,var(--accent) 40%,transparent);outline-offset:1px;border-color:var(--accent)}
.pp input.invalid{border-color:var(--err)}
.pp-msg{color:var(--err);font-size:.82rem;min-height:1.2em;margin-top:4px}
.pp-two{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.pp-tutoring{margin:4px 0 20px}
.pp-tutoring-heading{margin-bottom:12px}
.pp-tutoring-heading h2{margin:0 0 4px;font-size:1rem}
.pp-tutoring-heading p{margin:0;color:var(--muted);font-size:.84rem}
.pp-subject-options{display:grid;gap:10px}
.pp-subject-option{padding:12px;border:1px solid var(--line);border-radius:9px;background:var(--surface)}
.pp-subject-option.selected{border-color:var(--accent)}
.pp .pp-subject-toggle{display:flex;align-items:center;gap:10px;margin:0;cursor:pointer}
.pp-subject-toggle input{width:auto;height:auto;margin:0;padding:0;accent-color:var(--accent)}
.pp-subject-toggle span{display:grid;gap:2px}
.pp-subject-toggle small{color:var(--muted);font-weight:400}
.pp-subject-booking{display:grid;gap:11px;margin:12px 0 0 26px}
.pp-subject-booking label{margin:0;font-size:.82rem}
.pp-subject-booking select{display:block;margin-top:5px}
.pp-session-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
.pp-session-fields label{margin:0;font-size:.82rem}
.pp-session-fields select{display:block;margin-top:5px}
.pp-session-fields select:disabled{opacity:.55}
.pp-pay{width:100%;font:inherit;font-weight:700;font-size:1.05rem;padding:14px;border:0;border-radius:10px;background:var(--accent);color:var(--accent-ink);cursor:pointer;margin-top:6px}
.pp-pay[disabled]{opacity:.65;cursor:progress}
.pp-note{color:var(--muted);font-size:.8rem;margin-top:12px;text-align:center}
.pp-done{text-align:center;padding:36px 8px}
.pp-check{width:56px;height:56px;border-radius:50%;background:var(--ok);color:var(--surface);display:grid;place-items:center;font-size:28px;margin:0 auto 16px}
@media(max-width:520px){.pp-session-fields{grid-template-columns:1fr}}
`;
