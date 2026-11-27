import { useState, useEffect } from "react";

const XP_PER_LESSON = 20, XP_PER_LEVEL = 100;
const levelOf = (xp) => Math.floor(xp / XP_PER_LEVEL) + 1;

const T = {
  en: { level: "Level", xp: "XP", toNext: "XP to next level", badges: "Badges", board: "Leaderboard", rank: "Rank", player: "Student", none: "Nothing here yet.", you: "you" },
  ar: { level: "المستوى", xp: "نقطة", toNext: "نقطة للمستوى التالي", badges: "الأوسمة", board: "لوحة الصدارة", rank: "الترتيب", player: "الطالب", none: "لا يوجد شيء بعد.", you: "أنت" },
};

const BADGES = [
  { icon: "🌱", at: 1, name: { en: "First step", ar: "الخطوة الأولى" } },
  { icon: "⚡", at: 5, name: { en: "5 lessons", ar: "٥ دروس" } },
  { icon: "🏆", at: 10, name: { en: "10 lessons", ar: "١٠ دروس" } },
];

export function XpBar({ xp = 0, lang = "en" }) {
  const t = T[lang];
  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="gm card xp">
      <style>{CSS}</style>
      <div className="lv">{levelOf(xp)}</div>
      <div style={{ flex: 1 }}>
        <b>{t.level} {levelOf(xp)}</b> · {xp} {t.xp}
        <div className="prog"><i style={{ width: (xp % XP_PER_LEVEL) + "%" }} /></div>
        <small className="mut">{XP_PER_LEVEL - (xp % XP_PER_LEVEL)} {t.toNext}</small>
      </div>
    </div>
  );
}

export function Badges({ done = [], lang = "en" }) {
  const t = T[lang];
  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="gm card">
      <style>{CSS}</style>
      <h3>{t.badges}</h3>
      <div className="badges">
        {BADGES.map((b) => (
          <span key={b.at} className={done.length >= b.at ? "" : "off"} title={b.name[lang]}>{b.icon}</span>
        ))}
      </div>
    </div>
  );
}

export function Leaderboard({ load, meId, lang = "en" }) {
  const [rows, setRows] = useState([]);
  const t = T[lang];
  useEffect(() => { load().then(setRows).catch(() => setRows([])); }, [load]);
  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="gm card">
      <style>{CSS}</style>
      <h2>{t.board}</h2>
      <p className="row mut"><span>{t.rank}</span><span className="nm">{t.player}</span><span>{t.xp}</span></p>
      {rows.map((r, i) => (
        <p key={r.id} className={"row" + (r.id === meId ? " me" : "")}>
          <span>{["🥇", "🥈", "🥉"][i] || i + 1}</span>
          <span className="nm">{r.name} · {t.level} {levelOf(r.xp)}{r.id === meId ? ` (${t.you})` : ""}</span>
          <b>{r.xp}</b>
        </p>
      ))}
      {!rows.length && <p className="mut">{t.none}</p>}
    </div>
  );
}

export const XP_REWARD = XP_PER_LESSON;

const CSS = `
.gm{--card:#fff;--ink:#0f2038;--mut:#5d6f89;--line:#dde5f0;--bg:#f3f6fb;--acc:#2354e8;--gold:#f5a623;color:var(--ink);font-family:"Tajawal",system-ui,sans-serif}
@media(prefers-color-scheme:dark){.gm{--card:#13203a;--ink:#eaf0fb;--mut:#93a4c0;--line:#243556;--bg:#0b1424;--acc:#6e93ff}}
.gm.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px;margin-block-end:16px}
.gm.xp{display:flex;gap:16px;align-items:center}
.gm .lv{width:56px;height:56px;border-radius:50%;background:var(--gold);color:#241800;font:800 1.5rem system-ui;display:grid;place-items:center}
.gm .prog{height:10px;background:var(--line);border-radius:99px;overflow:hidden;margin-block:6px}
.gm .prog i{display:block;height:100%;background:linear-gradient(90deg,var(--acc),var(--gold));transition:width .4s}
.gm .mut{color:var(--mut)}
.gm .badges{display:flex;gap:12px;font-size:2rem}.gm .badges .off{filter:grayscale(1);opacity:.3}
.gm .row{display:flex;align-items:center;padding:10px 6px;border-block-start:1px solid var(--line);margin:0}
.gm .row.me{background:var(--bg);border-radius:8px}.gm .nm{flex:1;padding-inline:12px}
@media(prefers-reduced-motion:reduce){.gm .prog i{transition:none}}
`;
