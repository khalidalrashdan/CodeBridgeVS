import { useState } from "react";
import { Link } from "react-router-dom";
import "./CommercialSite.css";

const features = [
  { number: "01", title: "Structured learning paths", text: "Progress from coding fundamentals to practical projects through clear, age-friendly lessons." },
  { number: "02", title: "Live progress visibility", text: "Students, parents, and teachers can follow lessons, achievements, and learning momentum." },
  { number: "03", title: "Gamified practice", text: "XP, streaks, badges, and challenges turn consistent practice into an engaging habit." },
  { number: "04", title: "Collaboration built in", text: "Shared classrooms and communication tools connect learners with the people supporting them." },
];

export default function CommercialSite() {
  const [sent, setSent] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get("name");
    const email = formData.get("email");
    const subject = formData.get("subject");
    const message = formData.get("message");
    const mailSubject = encodeURIComponent(String(subject));
    const mailBody = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);

    window.location.href = `mailto:info@codebridgelearn.dev?subject=${mailSubject}&body=${mailBody}`;
    setSent(true);
    event.currentTarget.reset();
  };

  return (
    <main className="commercial-site">
      <header className="commercial-nav">
        <a className="commercial-brand" href="#home" aria-label="CodeBridge home">
          <span className="brand-mark">&lt;/&gt;</span>
          <span>CODEBRIDGE</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#about">About</a>
          <a href="#solutions">Solutions</a>
          <a href="#features">Features</a>
          <a href="#demo">Demo</a>
        </nav>
        <Link className="nav-cta" to="/auth">Sign in <span aria-hidden="true">→</span></Link>
      </header>

      <section className="commercial-hero" id="home">
        <div className="hero-copy">
          <p className="eyebrow"><span /> The smarter way to learn code</p>
          <h1>Build confidence.<br />Create <em>what's next.</em></h1>
          <p className="hero-description">CodeBridge is an interactive coding platform that connects students, parents, and teachers in one engaging learning journey.</p>
          <div className="hero-actions">
            <a className="primary-button" href="#demo">Explore the demo <span aria-hidden="true">→</span></a>
            <a className="text-button" href="#features">View features <span aria-hidden="true">↘</span></a>
          </div>
          <div className="hero-proof">
            <div><strong>3</strong><span>Learning roles</span></div>
            <div><strong>1</strong><span>Connected platform</span></div>
            <div><strong>∞</strong><span>Ways to grow</span></div>
          </div>
        </div>

        <div className="hero-visual" aria-label="CodeBridge learning dashboard preview">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="code-window">
            <div className="window-bar"><i /><i /><i /><span>lesson.js</span></div>
            <div className="code-lines">
              <p><b>01</b><span className="pink">const</span> <span className="cyan">journey</span> = <span className="yellow">"coding"</span>;</p>
              <p><b>02</b></p>
              <p><b>03</b><span className="pink">function</span> <span className="blue">buildSkills</span>() {'{'}</p>
              <p><b>04</b>&nbsp;&nbsp;<span className="pink">return</span> <span className="yellow">"Keep growing"</span>;</p>
              <p><b>05</b>{'}'}</p>
            </div>
            <div className="progress-card">
              <span className="progress-label">Course progress</span>
              <strong>72%</strong>
              <div className="progress-track"><span /></div>
            </div>
          </div>
          <div className="floating-xp"><span>⭐</span><div><strong>+25 XP</strong><small>Lesson complete</small></div></div>
        </div>
      </section>

      <section className="brand-strip" aria-label="Platform roles">
        <span>FOR STUDENTS</span><i />
        <span>FOR PARENTS</span><i />
        <span>FOR TEACHERS</span><i />
        <span>FOR THE FUTURE</span>
      </section>

      <section className="about-section" id="about">
        <div className="section-heading">
          <p className="section-kicker">01 / About us</p>
          <h2>Learning is better when<br />everyone moves <em>together.</em></h2>
        </div>
        <div className="about-grid">
          <article>
            <span className="large-icon">◎</span>
            <h3>Our mission</h3>
            <p>Make coding fundamentals accessible, practical, and rewarding for every learner.</p>
          </article>
          <article>
            <span className="large-icon">◇</span>
            <h3>Our vision</h3>
            <p>A future where students, families, and educators grow digital skills with confidence and purpose.</p>
          </article>
          <article>
            <span className="large-icon">⌁</span>
            <h3>Our objective</h3>
            <p>Deliver connected learning experiences that turn curiosity into measurable progress.</p>
          </article>
        </div>
        <div className="team-strip">
          <p>CO-FOUNDERS</p>
          <div className="team-member"><span>KA</span><div><strong>Khalid Alrashdan</strong><small>Co-founder</small></div></div>
          <div className="team-member"><span>OA</span><div><strong>Omar Alsayed</strong><small>Co-founder</small></div></div>
        </div>
      </section>

      <section className="solutions-section" id="solutions">
        <div className="solutions-intro">
          <p className="section-kicker light">02 / Services & solutions</p>
          <h2>One platform.<br /><em>Every learning role.</em></h2>
        </div>
        <div className="solution-list">
          <article><span>01</span><div><h3>Student learning</h3><p>Self-paced lessons, coding challenges, course tracks, XP, streaks, and achievement progress.</p></div><b>↗</b></article>
          <article><span>02</span><div><h3>Parent visibility</h3><p>Clear activity insights and a simple way to stay involved in a child's coding journey.</p></div><b>↗</b></article>
          <article><span>03</span><div><h3>Teacher enablement</h3><p>Class management, learner progress, assignments, communication, and coaching insights.</p></div><b>↗</b></article>
        </div>
      </section>

      <section className="features-section" id="features">
        <div className="section-heading feature-heading">
          <p className="section-kicker">03 / Product features</p>
          <h2>Designed for progress.<br /><em>Built for people.</em></h2>
        </div>
        <div className="feature-grid">
          {features.map((feature) => (
            <article key={feature.number}>
              <span>{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
        <div className="audience-band">
          <div><span>Target audience</span><strong>Students ages 10–18</strong></div>
          <div><span>Core advantage</span><strong>Learning that connects</strong></div>
          <div><span>Product edge</span><strong>Practice, track progress, stay connected</strong></div>
        </div>
      </section>

      <section className="demo-section" id="demo">
        <div className="demo-copy">
          <p className="section-kicker light">04 / Live demo</p>
          <h2>Experience<br /><em>CodeBridge.</em></h2>
          <p>Explore the product as a student or open the sign-in experience. No setup required.</p>
          <Link className="demo-button" to="/demo">Try one question <span aria-hidden="true">→</span></Link>
        </div>
        <div className="demo-preview">
          <div className="demo-sidebar"><span className="mini-logo">&lt;/&gt;</span><i /><i /><i /><i /></div>
          <div className="demo-content">
            <div className="demo-top"><span>Learning dashboard</span><b>KA</b></div>
            <h3>Your learning path</h3>
            <div className="demo-cards">
              <div><small>Course 01</small><strong>Python</strong><span>Continue →</span></div>
              <div><small>Course 02</small><strong>JavaScript</strong><span>Continue →</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="contact-section" id="contact">
        <div className="contact-copy">
          <p className="section-kicker">05 / Contact us</p>
          <h2>Let's build the next<br /><em>generation of coders.</em></h2>
          <div className="contact-details">
            <div><span>Email</span><strong><a href="mailto:info@codebridgelearn.dev">info@codebridgelearn.dev</a></strong></div>
          </div>
          <div className="founder-links">
            <p>For now, reach our co-founders here:</p>
            <a href="https://www.linkedin.com/in/khalid-alrashdan/" target="_blank" rel="noreferrer">Khalid Alrashdan ↗</a>
            <a href="https://www.linkedin.com/in/omar-alsayed-b75980450?utm_source=share_via&utm_content=profile&utm_medium=member_ios" target="_blank" rel="noreferrer">Omar Alsayed ↗</a>
          </div>
        </div>
        <form className="contact-form" onSubmit={handleSubmit}>
          <label>Name<input name="name" required placeholder="Your name" /></label>
          <label>Email<input name="email" type="email" required placeholder="you@example.com" /></label>
          <label>Subject<input name="subject" required placeholder="How can we help?" /></label>
          <label>Message<textarea name="message" required placeholder="Tell us about your inquiry..." /></label>
          <button type="submit">Send message <span aria-hidden="true">→</span></button>
          {sent && <p className="form-status" role="status">Your email app is opening with the message addressed to info@codebridgelearn.dev.</p>}
        </form>
      </section>

      <footer className="commercial-footer">
        <a className="commercial-brand" href="#home"><span className="brand-mark">&lt;/&gt;</span><span>CODEBRIDGE</span></a>
        <a href="#home">Back to top ↑</a>
      </footer>
    </main>
  );
}
