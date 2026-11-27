import { useState } from "react";

const COURSES = [
  { id: "html", name: "HTML", abbr: "H", color: "#e44d26", level: "Beginner", hours: 10, desc: "Structure web pages with semantic markup, forms and media." },
  { id: "css", name: "CSS", abbr: "C", color: "#2965f1", level: "Beginner", hours: 12, desc: "Style layouts with flexbox, grid, animations and responsive design." },
  { id: "php", name: "PHP", abbr: "P", color: "#777bb3", level: "Intermediate", hours: 18, desc: "Build server-side apps, handle forms, sessions and databases." },
  { id: "js", name: "JavaScript", abbr: "JS", color: "#c9a400", level: "Intermediate", hours: 20, desc: "Add interactivity with the DOM, events, async code and APIs." },
  { id: "java", name: "Java", abbr: "J", color: "#e76f00", level: "Advanced", hours: 30, desc: "Learn object-oriented programming, collections and application design." },
];

const css = `
.cs{--bg:#f5f6fa;--surface:#fff;--text:#1c2030;--muted:#677088;--border:#dde1ec;--accent:#4f46e5;--accent-text:#fff;--accent-soft:#eceafd;--ok:#12805c;
  background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5;min-height:100vh}
@media (prefers-color-scheme: dark){
  .cs{--bg:#12141c;--surface:#1b1e29;--text:#eceef6;--muted:#9aa2ba;--border:#2c3040;--accent:#8b83ff;--accent-text:#12141c;--accent-soft:#272550;--ok:#4cd6a4}
}
.cs *{box-sizing:border-box}
.cs main{max-width:860px;margin:0 auto;padding:32px 16px 48px}
.cs h1{margin:0 0 4px;font-size:1.8rem}
.cs .sub{margin:0 0 24px;color:var(--muted)}
.cs .toolbar{display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap}
.cs .toolbar button{background:var(--surface);color:var(--text);border:1px solid var(--border);padding:8px 14px;border-radius:8px;cursor:pointer;font-size:.9rem}
.cs .toolbar button:hover{border-color:var(--accent)}
.cs .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}
.cs .card{position:relative;display:block;background:var(--surface);border:2px solid var(--border);border-radius:14px;padding:18px;cursor:pointer;transition:border-color .15s,background .15s,transform .15s}
.cs .card:hover{transform:translateY(-2px);border-color:var(--accent)}
.cs .card.on{border-color:var(--accent);background:var(--accent-soft)}
.cs .card:has(input:focus-visible){outline:3px solid var(--accent);outline-offset:2px}
.cs .card input{position:absolute;opacity:0;pointer-events:none}
.cs .icon{width:44px;height:44px;border-radius:10px;display:grid;place-items:center;font-weight:700;font-size:.95rem;color:#fff;margin-bottom:12px}
.cs .card h2{margin:0 0 4px;font-size:1.15rem}
.cs .card p{margin:0 0 12px;color:var(--muted);font-size:.9rem}
.cs .meta{display:flex;gap:8px;font-size:.78rem;color:var(--muted)}
.cs .meta span{border:1px solid var(--border);border-radius:99px;padding:2px 10px}
.cs .check{position:absolute;top:14px;right:14px;width:24px;height:24px;border-radius:50%;border:2px solid var(--border);display:grid;place-items:center;font-size:.8rem;color:transparent}
.cs .card.on .check{background:var(--accent);border-color:var(--accent);color:var(--accent-text)}
.cs .summary{margin-top:28px;background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:20px}
.cs .summary h3{margin:0 0 10px}
.cs .summary ul{margin:0 0 14px;padding-left:20px;color:var(--muted)}
.cs .totals{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
.cs .confirm{background:var(--accent);color:var(--accent-text);border:0;padding:11px 24px;border-radius:10px;font-size:1rem;font-weight:600;cursor:pointer}
.cs .confirm:disabled{opacity:.45;cursor:not-allowed}
.cs .msg{margin:14px 0 0;color:var(--ok);font-weight:600;min-height:1.4em}
`;

export default function CourseSelection({ onConfirm }) {
  const [selected, setSelected] = useState([]);
  const [message, setMessage] = useState("");

  const toggle = (id) => {
    setMessage("");
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };
  const selectAll = () => { setMessage(""); setSelected(COURSES.map((c) => c.id)); };
  const clear = () => { setMessage(""); setSelected([]); };

  const chosen = COURSES.filter((c) => selected.includes(c.id));
  const hours = chosen.reduce((sum, c) => sum + c.hours, 0);

  const confirm = () => {
    setMessage("You're enrolled in: " + chosen.map((c) => c.name).join(", "));
    if (onConfirm) onConfirm(chosen);
  };

  return (
    <div className="cs">
      <style>{css}</style>
      <main>
        <h1>Choose Your Courses</h1>
        <p className="sub">Select one or more courses to build your learning path.</p>

        <div className="toolbar">
          <button type="button" onClick={selectAll}>Select all</button>
          <button type="button" onClick={clear}>Clear</button>
        </div>

        <div className="grid">
          {COURSES.map((c) => {
            const on = selected.includes(c.id);
            return (
              <label key={c.id} className={"card" + (on ? " on" : "")}>
                <input type="checkbox" checked={on} onChange={() => toggle(c.id)} />
                <span className="check">✓</span>
                <div className="icon" style={{ background: c.color }}>{c.abbr}</div>
                <h2>{c.name}</h2>
                <p>{c.desc}</p>
                <div className="meta">
                  <span>{c.level}</span>
                  <span>{c.hours} hours</span>
                </div>
              </label>
            );
          })}
        </div>

        <section className="summary" aria-live="polite">
          <h3>Your selection</h3>
          <ul>
            {chosen.length
              ? chosen.map((c) => <li key={c.id}>{c.name} — {c.hours}h</li>)
              : <li>No courses selected yet</li>}
          </ul>
          <div className="totals">
            <strong>
              {chosen.length} course{chosen.length === 1 ? "" : "s"} · {hours} hours
            </strong>
            <button type="button" className="confirm" disabled={!chosen.length} onClick={confirm}>
              Confirm enrollment
            </button>
          </div>
          <p className="msg">{message}</p>
        </section>
      </main>
    </div>
  );
}
