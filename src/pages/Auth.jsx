import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

const css = `
.auth{--ink:#14213d;--muted:#5b6678;--line:#c9d3df;--bg:#e8eef3;--card:#fff;--accent:#2b50aa;--err:#b3261e;
  min-height:100vh;display:grid;grid-template-columns:1fr 1fr;font-family:"IBM Plex Sans",system-ui,sans-serif;color:var(--ink);background:var(--bg)}
.auth *{box-sizing:border-box}
.auth-side{background:var(--ink);color:#eef2f8;padding:56px;display:flex;flex-direction:column;justify-content:space-between}
.auth-side h1{font-size:2.6rem;line-height:1.1;font-weight:600;letter-spacing:-.02em;max-width:14ch;margin:0}
.auth-side p{color:#a9b6cc;max-width:36ch;line-height:1.6;margin:16px 0 0}
.auth-logo{font-weight:600;font-size:1.1rem}
.auth-main{display:flex;align-items:center;justify-content:center;padding:32px}
.auth-card{width:100%;max-width:400px}
.auth-tabs{display:flex;border-bottom:1px solid var(--line);margin-bottom:28px}
.auth-tabs button{flex:1;padding:12px 0;background:none;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;font:inherit;font-weight:500;color:var(--muted);cursor:pointer}
.auth-tabs button[aria-selected="true"]{color:var(--ink);border-color:var(--accent)}
.auth h2{margin:0 0 4px;font-size:1.5rem}
.auth-sub{margin:0 0 24px;color:var(--muted)}
.field{margin-bottom:16px}
.field label{display:block;font-size:.875rem;font-weight:500;margin-bottom:6px}
.field-wrap{position:relative}
.field input{width:100%;padding:11px 12px;font:inherit;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink)}
.field input[aria-invalid="true"]{border-color:var(--err)}
.field select{width:100%;padding:11px 12px;font:inherit;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink)}
.field-wrap input{padding-right:64px}
.toggle{position:absolute;right:6px;top:50%;transform:translateY(-50%);background:none;border:0;color:var(--accent);font:inherit;font-size:.85rem;cursor:pointer;padding:6px}
.auth :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.err{color:var(--err);font-size:.82rem;margin:6px 0 0}
.meter{display:flex;gap:4px;margin-top:8px}
.meter span{flex:1;height:4px;border-radius:2px;background:var(--line)}
.meter span.on{background:var(--accent)}
.hint{font-size:.8rem;color:var(--muted);margin:6px 0 0}
.submit{width:100%;padding:12px;margin-top:8px;font:inherit;font-weight:600;color:#fff;background:var(--accent);border:0;border-radius:6px;cursor:pointer}
.submit:disabled{opacity:.6;cursor:wait}
.row{display:flex;justify-content:space-between;align-items:center;font-size:.875rem;margin:4px 0 8px}
.row a,.swap{color:var(--accent);background:none;border:0;font:inherit;cursor:pointer;padding:0;text-decoration:underline}
.foot{text-align:center;margin-top:20px;font-size:.9rem;color:var(--muted)}
.parent-entry{text-align:center;margin:24px 0 0;color:var(--muted);font-size:.85rem}
.parent-entry button{padding:0;margin:0;border:0;background:none;color:var(--accent);font:inherit;font-weight:600;text-decoration:underline;cursor:pointer}
.ok{background:#e3f1e6;color:#1c5a2d;padding:12px;border-radius:6px;margin-bottom:16px;font-size:.9rem}
@media(max-width:800px){.auth{grid-template-columns:1fr}.auth-side{display:none}}
`;

const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const strength = (p) =>
  [p.length >= 8, /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;

function Field({ label, id, error, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="err" id={`${id}-err`} role="alert">{error}</p> : hint}
    </div>
  );
}

export default function Auth() {
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("student");
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);
  const [done, setDone] = useState("");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signIn, signUp, configured } = useAuth();

  const signup = mode === "signup";
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const switchMode = (m) => {
    setMode(m);
    setErrors({});
    setDone("");
  };

  const validate = () => {
    const e = {};
    if (signup && form.name.trim().length < 2) e.name = "Enter your name.";
    if (!emailOk(form.email)) e.email = "Enter a valid email address, like name@example.com.";
    if (signup ? strength(form.password) < 3 : !form.password)
      e.password = signup
        ? "Use 8+ characters with at least two of: uppercase letter, number, symbol."
        : "Enter your password.";
    if (signup && form.confirm !== form.password) e.confirm = "Passwords don't match.";
    return e;
  };

  
  const submit = async (ev) => {
    ev.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setDone("");
    try {
      if (signup) {
        const data = await signUp({
          email: form.email.trim(),
          password: form.password,
          displayName: form.name.trim(),
          role,
        });
        if (!data.session) {
          setDone("Account created. Check your email to confirm your account, then sign in.");
          setMode("login");
        } else {
          navigate(role === "parent" ? "/parents" : role === "teacher" ? "/teachers" : "/courses", { replace: true });
        }
      } else {
        const signedInRole = await signIn(form.email.trim(), form.password);
        navigate(signedInRole === "parent" ? "/parents" : signedInRole === "teacher" ? "/teachers" : "/learn", { replace: true });
      }
    } catch (error) {
      console.error("Authentication failed", error);
      const message = signup
        && role === "teacher"
        && error.message?.toLowerCase().includes("database error saving new user")
        ? "Teacher accounts aren't enabled in the database yet. Apply supabase/migrations/202610180001_teacher_dashboard.sql in your Supabase SQL Editor, then try signing up again."
        : error.message || "Authentication failed. Please try again.";
      setErrors({ form: message });
    }
  };

  const s = strength(form.password);

  return (
    <div className="auth">
      <style>{css}</style>
      <aside className="auth-side">
        <div className="auth-logo">Yourapp</div>
        <div>
          <h1>Pick up where you left off.</h1>
          <p>Log in to see your projects, or create an account to start your first one.</p>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          {!configured && <p className="err" role="alert">Supabase settings are missing or invalid. Set VITE_SUPABASE_URL to your full project URL and VITE_SUPABASE_ANON_KEY to your public anon key in .env.local, then restart Vite.</p>}
          <div className="auth-tabs" role="tablist">
            <button role="tab" aria-selected={!signup} onClick={() => switchMode("login")}>Log in</button>
            <button role="tab" aria-selected={signup} onClick={() => switchMode("signup")}>Sign up</button>
          </div>

          <h2>{signup ? "Create your account" : "Welcome back"}</h2>
          <p className="auth-sub">{signup ? "It takes less than a minute." : "Log in with your email and password."}</p>

          {done && <div className="ok" role="status">{done}</div>}
          {errors.form && <p className="err" role="alert">{errors.form}</p>}

          <form onSubmit={submit} noValidate>
            {signup && (
              <>
                <Field label="Full name" id="name" error={errors.name}>
                  <input id="name" autoComplete="name" value={form.name} onChange={set("name")} aria-invalid={!!errors.name} />
                </Field>
                <Field label="Account type" id="role">
                  <select id="role" value={role} onChange={(event) => setRole(event.target.value)}>
                    <option value="student">Student</option>
                    <option value="parent">Parent</option>
                    <option value="teacher">Teacher</option>
                  </select>
                </Field>
              </>
            )}

            <Field label="Email" id="email" error={errors.email}>
              <input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} aria-invalid={!!errors.email} />
            </Field>

            <Field
              label="Password"
              id="password"
              error={errors.password}
              hint={signup && (
                <>
                  <div className="meter" aria-hidden="true">
                    {[1, 2, 3, 4].map((i) => <span key={i} className={i <= s ? "on" : ""} />)}
                  </div>
                  <p className="hint">At least 8 characters.</p>
                </>
              )}
            >
              <div className="field-wrap">
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete={signup ? "new-password" : "current-password"}
                  value={form.password}
                  onChange={set("password")}
                  aria-invalid={!!errors.password}
                />
                <button type="button" className="toggle" onClick={() => setShow(!show)} aria-pressed={show}>
                  {show ? "Hide" : "Show"}
                </button>
              </div>
            </Field>

            {signup && (
              <Field label="Confirm password" id="confirm" error={errors.confirm}>
                <input id="confirm" type={show ? "text" : "password"} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} aria-invalid={!!errors.confirm} />
              </Field>
            )}

            {!signup && (
              <div className="row">
                <span />
                <a href="/forgot-password">Forgot password?</a>
              </div>
            )}

            <button className="submit" type="submit" disabled={!configured}>
              {signup ? "Create account" : "Log in"}
            </button>
          </form>

          <p className="foot">
            {signup ? "Already have an account? " : "New here? "}
            <button className="swap" type="button" onClick={() => {
              const initialRole = searchParams.get("role");
              if (signup) switchMode("login");
              else {
                switchMode("signup");
                if (initialRole === "parent" || initialRole === "teacher") setRole(initialRole);
              }
            }}>
              {signup ? "Log in" : "Create an account"}
            </button>
          </p>
          <p className="parent-entry">
            Are you a parent?{" "}
            <button type="button" onClick={() => navigate("/parent-login")}>Parent sign in</button>
          </p>
        </div>
      </main>
    </div>
  );
}