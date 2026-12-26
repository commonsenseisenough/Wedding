(() => {
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const root = document.documentElement;
root.classList.add("scroll-story");

/* ---------- Same layout on every phone: text follows the card, not the screen ---------- */
const toCard = (rules) => [...rules].forEach((r) => {
  if (r.cssRules) toCard(r.cssRules);
  const f = r.style?.fontSize;
  if (f?.includes("vw")) r.style.fontSize = f.replace("vw", "cqw");
});
$$("style").forEach((el) => toCard(el.sheet.cssRules));

/* ---------- UI polish ---------- */
const style = document.createElement("style");
style.textContent = `
.story-stage{min-height:750vh;min-height:750svh}
.invitation-frame{container-type:inline-size;position:absolute;left:50%;top:50%;width:400px!important;height:712px}
.cel-actions{gap:8px;margin-top:10px}
.snap{position:absolute;left:0;width:1px;height:1px;scroll-snap-align:start;scroll-snap-stop:always}
@media (pointer:coarse){html{scroll-snap-type:y mandatory}}
@media (max-width:600px){.music-toggle{width:40px;height:40px}.dots{right:0}.dots button{width:18px}}
html,body{overflow-x:clip}
.invocation,.family-line,.eyebrow,.cel-kicker,.cel-date,.moments-kicker{font-size:clamp(9px,2.7cqw,12px)}
.blessing,.invite-copy,.cel-desc,.cel-venue{font-size:clamp(11px,3.2cqw,14px)}
.parent-line,.cel-city,.cel-dress,.finale-credit{font-size:clamp(9.5px,2.7cqw,12px)}
.name{font-size:clamp(36px,12.5cqw,58px)}
.cel-link{min-height:32px;padding:5px 12px;border:1px solid var(--cd-gold);border-radius:99px;background:#fffaf0;transition:background .2s,transform .15s}
.cel-link:hover{background:#f4e4bc}
.cel-link:active{transform:scale(.96)}
:focus-visible{outline:2px solid var(--maroon);outline-offset:3px}
.moments-track{overscroll-behavior-x:contain;cursor:grab}
.scroll-cue{animation:cue 1.8s ease-in-out infinite}
@keyframes cue{50%{translate:0 7px}}
.dots{position:fixed;right:2px;top:50%;translate:0 -50%;z-index:998;display:grid}
.dots button{width:24px;height:26px;padding:0;border:0;background:none;cursor:pointer}
.dots button::after{content:"";display:block;width:6px;height:6px;margin:auto;border:1px solid var(--cd-gold);border-radius:9px;transition:height .3s,background .3s}
.dots button[aria-current="true"]::after{height:18px;background:var(--maroon);border-color:var(--maroon)}
`;
document.head.append(style);

/* ---------- Smooth scroll engine ---------- */
const stage = $(".story-stage"), viewport = $(".story-viewport");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v) => Math.min(1, Math.max(0, v));
const ramp = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

// element, fade-in range, fade-out range, travel px
const layers = [
  [".greeting", .07, .13, .22, .27, 24],
  [".couple", .12, .18, .22, .27, 34],
  [".event-details", .26, .32, .37, .42, 30],
  [".countdown-panel", .40, .46, .51, .56, 30],
  [".celebrations-panel", .54, .60, .64, .69, 30, true],
  [".wedding-panel", .67, .73, .77, .81, 30, true],
  [".moments-panel", .79, .84, .87, .91, 30, true],
  [".finale-panel", .90, .96, 2, 3, 30, true]
].map(([s, a, b, c, d, travel, tap]) => ({ el: $(s), a, b, c, d, travel, tap }));

const cover = $(".cover"), cue = $(".scroll-cue"), invite = $(".story-stage .invitation");
const frame = $(".invitation-frame"), ganesh = $(".ganesh"), hint = $(".scene-hint");
const petals = $$(".petal").map((el, i) => ({ el, fall: [290, 390, 470, 210][i] }));

const show = (el, o) => {
  el.style.opacity = o.toFixed(3);
  el.style.visibility = o < .005 ? "hidden" : "visible";
};

const stops = [["Cover", 0], ["Couple", .2], ["Date", .345], ["Countdown", .485],
  ["Chak Bhat", .62], ["Wedding", .75], ["Photos", .855], ["Blessings", 1]];
const nav = document.createElement("nav");
nav.className = "dots";
nav.setAttribute("aria-label", "Invitation sections");
document.body.append(nav);

const snaps = stops.map(() => {
  const m = document.createElement("i");
  m.className = "snap";
  m.setAttribute("aria-hidden", "true");
  stage.append(m);
  return m;
});
let fit = 1;

let top = 0, range = 1, target = 0, current = 0, raf = 0, last = 0, active = -1;
const goTo = (p) => window.scrollTo({ top: top + p * range, behavior: reduced.matches ? "auto" : "smooth" });
const dots = stops.map(([label, p]) => {
  const b = document.createElement("button");
  b.type = "button";
  b.setAttribute("aria-label", label);
  b.onclick = () => goTo(p);
  nav.append(b);
  return b;
});

function render(p) {
  const still = reduced.matches;
  for (const l of layers) {
    const inn = ramp(p, l.a, l.b), out = ramp(p, l.c, l.d), o = inn * (1 - out);
    show(l.el, o);
    l.el.style.transform = still ? "none" : `translate3d(0,${((1 - inn - out) * l.travel).toFixed(1)}px,0)`;
    if (l.tap) l.el.style.pointerEvents = o > .6 ? "auto" : "none";
  }
  const open = ramp(p, .025, .09);
  show(cover, 1 - ramp(p, .03, .10));
  cover.style.transform = still ? "none" : `scale(${1 + open * .05})`;
  show(cue, 1 - ramp(p, .02, .06));
  show(invite, open);
  invite.style.transform = still ? "none" : `scale(${.94 + open * .06})`;
  frame.style.transform = `translate(-50%,-50%) scale(${fit})`;
  show(ganesh, 1 - ramp(p, .25, .30));
  ganesh.style.transform = `translate(-50%,${still ? 0 : -24 * p}px)`;
  show(hint, open * (1 - ramp(p, .11, .16)));
  hint.style.pointerEvents = p > .07 && p < .14 ? "auto" : "none";
  for (const { el, fall } of petals) {
    el.style.opacity = still ? 0 : p * .8;
    el.style.transform = `translate3d(0,${p * fall}px,0) rotate(${p * 260}deg)`;
  }
  let n = 0;
  stops.forEach(([, s], i) => { if (Math.abs(s - p) < Math.abs(stops[n][1] - p)) n = i; });
  if (n !== active) {
    dots[active]?.removeAttribute("aria-current");
    dots[active = n].setAttribute("aria-current", "true");
  }
}

// eases toward the scroll position, then sleeps
function tick(now) {
  const dt = Math.min(64, now - last); last = now;
  current += (target - current) * (reduced.matches ? 1 : 1 - Math.exp(-dt / 90));
  if (Math.abs(target - current) < .0004) current = target;
  render(current);
  raf = current === target ? 0 : requestAnimationFrame(tick);
}
function onScroll() {
  target = clamp((scrollY - top) / range);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}
function measure() {
  top = stage.offsetTop;
  range = Math.max(1, stage.offsetHeight - viewport.offsetHeight);
  fit = Math.min(innerWidth / 400, viewport.offsetHeight / 712, 1.2);
  snaps.forEach((m, i) => m.style.top = `${stops[i][1] * range}px`);
  target = current = clamp((scrollY - top) / range);
  render(current);
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", measure);
$$("[data-scroll-step]").forEach((b) => b.onclick = () =>
  goTo((stops.find(([, s]) => s > target + .02) || stops.at(-1))[1]));

/* ---------- Music ---------- */
const music = $("#bg-music"), toggle = $("#music-toggle");
let userPaused = false;
music.volume = .22;
const ui = () => {
  const on = !music.paused;
  toggle.classList.toggle("is-playing", on);
  toggle.classList.toggle("is-muted", !on);
  toggle.setAttribute("aria-label", on ? "Pause background music" : "Play background music");
};
const play = () => { if (!userPaused) music.play().catch(() => {}); };
music.onplay = music.onpause = ui;
toggle.onclick = () => { userPaused = !music.paused; userPaused ? music.pause() : play(); };
const unlock = (e) => {
  if (toggle.contains(e.target)) return;
  play();
  ["click", "touchend", "keydown"].forEach((t) => removeEventListener(t, unlock));
};
["click", "touchend", "keydown"].forEach((t) => addEventListener(t, unlock));
play();

/* ---------- Countdown (pauses in background tab) ---------- */
const end = new Date("2027-02-09T11:00:00+05:30").getTime();
const units = ["days", "hours", "minutes", "seconds"].map((id) => document.getElementById(id));
function count() {
  const s = Math.floor(Math.max(0, end - Date.now()) / 1000);
  [s / 86400, (s % 86400) / 3600, (s % 3600) / 60, s % 60].forEach((v, i) => {
    const text = String(Math.floor(v)).padStart(2, "0");
    if (units[i].textContent !== text) units[i].textContent = text;
  });
}
let timer;
function visibility() {
  clearInterval(timer);
  if (document.hidden) { music.pause(); return; }
  count();
  timer = setInterval(count, 1000);
  play();
}
document.addEventListener("visibilitychange", visibility);

/* ---------- Save date ---------- */
function save(file, start, finish, title, dress) {
  const esc = (t) => t.replace(/[,;]/g, "\\$&");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Akshat Bhavya//Wedding//EN",
    "BEGIN:VEVENT", `UID:${file}@akshat-bhavya`, "DTSTAMP:20260101T000000Z",
    `DTSTART:${start}`, `DTEND:${finish}`, `SUMMARY:${esc(title)}`,
    `LOCATION:${esc("Welcome Hotel by ITC, Dwarka, Delhi")}`, `DESCRIPTION:${esc(dress)}`,
    "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = file + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("#save-chakbhat-date").onclick = () => save("chak-bhat", "20270209T053000Z", "20270209T103000Z",
  "Chak Bhat — Akshat & Bhavya", "Dress code: Traditional (Beige & Gold)");
$("#save-wedding-date").onclick = () => save("wedding", "20270210T133000Z", "20270210T183000Z",
  "Wedding (Baraat & Pheras) — Akshat & Bhavya", "Dress code: Festive / Indian (Red & Gold)");

measure();
visibility();
})();
