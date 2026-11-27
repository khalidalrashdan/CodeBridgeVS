import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import "./ParentSignIn.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ParentSignIn() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { signIn, configured } = useAuth();

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (!EMAIL_PATTERN.test(email.trim()) || !password) {
      setError("Enter a valid parent email and password.");
      return;
    }

    try {
      const role = await signIn(email.trim(), password);
      if (role !== "parent") {
        setError("This account is registered as a student. Sign in from the student page.");
        return;
      }
      navigate("/parents", { replace: true });
    } catch (authError) {
      console.error("Parent authentication failed", authError);
      setError(authError.message || "Sign-in failed. Check your details and try again.");
    }
  };

  return (
    <main className="parent-signin">
      <section className="parent-signin-panel">
        <div className="parent-signin-brand">
          <span className="parent-signin-mark" aria-hidden="true">C</span>
          <span>CodeBridge</span>
        </div>
        <div className="parent-signin-content">
          <p className="parent-signin-kicker">PARENT PORTAL</p>
          <h1>Your child’s progress, all in one place.</h1>
          <p className="parent-signin-description">
            Sign in to follow their learning path, celebrate milestones, and see the skills they’re building.
          </p>
          <div className="parent-signin-note">
            <span aria-hidden="true">✦</span>
            <span>A little encouragement goes a long way.</span>
          </div>
        </div>
        <p className="parent-signin-copyright">Supporting every step of the learning journey.</p>
      </section>

      <section className="parent-signin-main">
        <div className="parent-signin-card">
          <span className="parent-signin-lock" aria-hidden="true">↗</span>
          <p className="parent-signin-kicker">WELCOME BACK</p>
          <h2>Parent sign in</h2>
          <p className="parent-signin-subtitle">Use your parent account to continue.</p>

          {!configured && <p className="parent-signin-error" role="alert">Supabase settings are missing or invalid. Set VITE_SUPABASE_URL to your full project URL and VITE_SUPABASE_ANON_KEY to your public anon key in .env.local, then restart Vite.</p>}
          <form onSubmit={submit} noValidate>
            <label htmlFor="parent-email">Email address</label>
            <input
              id="parent-email"
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={!!error}
            />

            <label htmlFor="parent-password">Password</label>
            <input
              id="parent-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={!!error}
            />

            {error && <p className="parent-signin-error" role="alert">{error}</p>}
            <button type="submit" className="parent-signin-submit" disabled={!configured}>Sign in to parent portal</button>
          </form>

          <p className="parent-signin-return">
            Looking for the student page?{" "}
            <button type="button" onClick={() => navigate("/auth")}>Student sign in</button>
          </p>
          <p className="parent-signin-return">
            New parent?{" "}
            <button type="button" onClick={() => navigate("/auth?role=parent")}>Create parent account</button>
          </p>
        </div>
      </section>
    </main>
  );
}
