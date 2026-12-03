// COOKING MAMA // stile Nintendo 3DS: ricette a step con mini-giochi touch e voto finale
const cv = document.getElementById("cmCanvas");
const g = cv.getContext("2d");
const W = 360, H = 480;
const KEY = "cm_best_v1";
const FONT = '"Space Mono", monospace';
let best = {};
try { best = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { best = {}; }

let ac = null;
function beep(f = 600, d = 0.08, t = "triangle") {
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), v = ac.createGain();
    o.type = t; o.frequency.value = f;
    v.gain.setValueAtTime(0.05, ac.currentTime);
    v.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
    o.connect(v); v.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + d);
  } catch {}
}

/* ---------- helpers grafici ---------- */
function txt(s, x, y, size = 14, col = "#1e1f24", al = "center", w = 700) {
  g.font = `${w} ${size}px ${FONT}`;
  g.textAlign = al; g.textBaseline = "middle"; g.fillStyle = col;
  g.fillText(s, x, y);
}
function rr(x, y, w, h, r, fill, stroke, lw = 2) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
}
function circ(x, y, r, fill, stroke, lw = 2) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
}
function bg() {
  g.fillStyle = "#fff3f8"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#ffe0ee";
  for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 0 : 40; x < W; x += 80) g.fillRect(x, y, 40, 40);
}
function mama(x, y, s = 1, happy = true) {
  g.save(); g.translate(x, y); g.scale(s, s);
  circ(0, -34, 14, "#7a4a2a", "#1e1f24");
  circ(0, 0, 40, "#ffd9bf", "#1e1f24", 3);
  g.fillStyle = "#ff4fa3";
  g.beginPath(); g.moveTo(-40, -6); g.quadraticCurveTo(0, -52, 40, -6); g.quadraticCurveTo(0, -22, -40, -6); g.fill();
  g.strokeStyle = "#1e1f24"; g.lineWidth = 3; g.stroke();
  circ(-14, 4, 4, "#1e1f24"); circ(14, 4, 4, "#1e1f24");
  circ(-26, 14, 7, "rgba(255,79,163,.45)"); circ(26, 14, 7, "rgba(255,79,163,.45)");
  g.beginPath(); g.lineWidth = 3; g.strokeStyle = "#1e1f24";
  if (happy) g.arc(0, 14, 11, 0.1 * Math.PI, 0.9 * Math.PI); else g.arc(0, 28, 11, 1.15 * Math.PI, 1.85 * Math.PI);
  g.stroke();
  g.restore();
}
function bubble(s, x, y, w) {
  rr(x - w / 2, y - 22, w, 44, 10, "#ffffff", "#1e1f24", 2);
  const parts = s.split("\n");
  parts.forEach((p, i) => txt(p, x, y - (parts.length - 1) * 8 + i * 16, 11, "#1e1f24", "center", 400));
}
function rating(s) { return s >= 85 ? "PERFETTO!" : s >= 65 ? "OTTIMO!" : s >= 40 ? "BENE" : "OOPS..."; }
function medal(a) { return a >= 90 ? ["PLATINO", "#8fe9ff"] : a >= 75 ? ["ORO", "#ffd84d"] : a >= 55 ? ["ARGENTO", "#d5d8dc"] : ["BRONZO", "#cd8a4a"]; }

/* ---------- MINI-GIOCHI ---------- */
function cutGame(name, col, n = 4) {
  const gx = []; for (let i = 0; i < n; i++) gx.push(70 + (i + 0.5) * (220 / n));
  return {
    title: "TAGLIA: " + name, hint: "scorri veloce dall'alto in basso\nsulle linee tratteggiate", dur: 14, tl: 14,
    slot: Array(n).fill(null), cuts: [], dn: false, sx: 0, sy: 0, ex: 0, ey: 0,
    update(dt) { this.tl -= dt; if (this.tl <= 0 || this.slot.every((v) => v !== null)) this.fin(); },
    fin() { if (this.done) return; this.done = true; this.score = Math.round(100 * this.slot.reduce((a, v) => a + (v || 0), 0) / n); },
    down(p) { this.dn = true; this.sx = this.ex = p.x; this.sy = this.ey = p.y; },
    move(p) { if (this.dn) { this.ex = p.x; this.ey = p.y; } },
    up(p) {
      if (!this.dn) return; this.dn = false;
      const dx = p.x - this.sx, dy = p.y - this.sy;
      if (dy > 70 && Math.abs(dx) < dy * 0.7 && this.sy < 300) {
        const x = (this.sx + p.x) / 2; let bi = -1, bd = 1e9;
        gx.forEach((v, i) => { if (this.slot[i] === null) { const d = Math.abs(v - x); if (d < bd) { bd = d; bi = i; } } });
        if (bi >= 0 && bd < 40) { this.slot[bi] = Math.max(0.15, 1 - bd / 30); this.cuts.push(x); beep(500 + bi * 60, 0.06, "square"); }
      }
    },
    draw() {
      rr(30, 150, 300, 200, 10, "#c98d56", "#1e1f24", 3);
      rr(55, 205, 250, 90, 18, col, "#1e1f24", 3);
      g.strokeStyle = "#1e1f24"; g.lineWidth = 2; g.setLineDash([6, 6]);
      gx.forEach((v, i) => { if (this.slot[i] === null) { g.beginPath(); g.moveTo(v, 165); g.lineTo(v, 335); g.stroke(); } });
      g.setLineDash([]);
      this.cuts.forEach((x) => { g.fillStyle = "#c98d56"; g.fillRect(x - 3, 200, 6, 100); g.strokeStyle = "#1e1f24"; g.beginPath(); g.moveTo(x, 200); g.lineTo(x, 300); g.stroke(); });
      if (this.dn) { g.strokeStyle = "#ffffff"; g.lineWidth = 4; g.beginPath(); g.moveTo(this.sx, this.sy); g.lineTo(this.ex, this.ey); g.stroke(); circ(this.ex, this.ey, 6, "#9aa0aa", "#1e1f24"); }
    }
  };
}

function stirGame(name, col) {
  const cx = 180, cy = 285, R = 110, target = 6;
  return {
    title: "MESCOLA: " + name, hint: "gira il dito in cerchio\nnella ciotola!", dur: 12, tl: 12,
    rev: 0, ang: 0, dn: false, px: cx, py: cy, rot: 0,
    update(dt) { this.tl -= dt; this.rot += this.spd || 0; this.spd = (this.spd || 0) * 0.94; if (this.rev >= target || this.tl <= 0) this.fin(); },
    fin() { if (this.done) return; this.done = true; this.score = Math.round(Math.min(1, this.rev / target) * 70 + (this.rev >= target ? 30 * (this.tl / this.dur) : 0)); },
    down(p) { this.dn = true; this.ang = Math.atan2(p.y - cy, p.x - cx); this.px = p.x; this.py = p.y; },
    move(p) {
      if (!this.dn) return;
      const r = Math.hypot(p.x - cx, p.y - cy), a = Math.atan2(p.y - cy, p.x - cx);
      let d = a - this.ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      if (r > 25 && r < R + 15) { this.rev += Math.abs(d) / (2 * Math.PI); this.spd = Math.min(0.25, (this.spd || 0) + Math.abs(d) * 0.4); }
      this.ang = a; this.px = p.x; this.py = p.y;
    },
    up() { this.dn = false; },
    draw() {
      circ(cx, cy, R + 12, "#d8dbe0", "#1e1f24", 3);
      circ(cx, cy, R, col, "#1e1f24", 2);
      g.save(); g.translate(cx, cy); g.rotate(this.rot);
      g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 6; g.lineCap = "round";
      g.beginPath(); for (let a = 0; a < 14; a += 0.2) { const r = a * 7; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
      g.restore();
      const sx = Math.max(cx - R, Math.min(cx + R, this.px)), sy = Math.max(cy - R, Math.min(cy + R, this.py));
      g.strokeStyle = "#8a5a2b"; g.lineWidth = 10; g.lineCap = "round"; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 40, sy - 90); g.stroke();
      circ(sx, sy, 12, "#a9703a", "#1e1f24");
      txt(`GIRI ${Math.min(target, this.rev).toFixed(1)} / ${target}`, 180, 138, 12);
    }
  };
}

function crackGame(n = 3) {
  return {
    title: "ROMPI LE UOVA", hint: "tocca quando l'indicatore\ne' nella zona verde", dur: 0,
    m: 0, dir: 1, sp: 1.2, res: [], anim: 0,
    update(dt) {
      if (this.anim > 0) { this.anim -= dt; if (this.anim <= 0 && this.res.length >= n) this.fin(); return; }
      this.m += this.dir * this.sp * dt;
      if (this.m >= 1) { this.m = 1; this.dir = -1; } if (this.m <= 0) { this.m = 0; this.dir = 1; }
    },
    fin() { if (this.done) return; this.done = true; this.score = Math.round(100 * this.res.reduce((a, b) => a + b, 0) / n); },
    down() {
      if (this.anim > 0 || this.res.length >= n) return;
      const d = Math.abs(this.m - 0.5);
      this.res.push(d < 0.08 ? 1 : Math.max(0, 1 - (d - 0.08) / 0.34));
      this.anim = 0.7; this.sp *= 1.25; beep(300, 0.1, "square");
    },
    draw() {
      circ(180, 340, 70, "#fff", "#1e1f24", 3);
      circ(180, 345, 50, "rgba(255,216,77,.35)");
      for (let i = 0; i < this.res.length; i++) circ(155 + i * 25, 340 + (i % 2) * 8, 14, "#ffd84d", "#1e1f24");
      const k = this.res.length, y = this.anim > 0 ? 190 + (0.7 - this.anim) * 120 : 190;
      if (k < n || this.anim > 0) txt(this.anim > 0 ? "🍳" : "🥚", 180, y, 70);
      rr(50, 405, 260, 22, 8, "#ffffff", "#1e1f24", 2);
      rr(50 + 260 * 0.42, 405, 260 * 0.16, 22, 4, "#7ce043");
      rr(50 + 260 * this.m - 5, 399, 10, 34, 4, "#ff4fa3", "#1e1f24");
      txt(`${Math.min(k + 1, n)} / ${n}`, 180, 450, 12);
    }
  };
}

function pourGame(name, col) {
  const target = 0.45 + Math.random() * 0.25;
  return {
    title: "VERSA: " + name, hint: "tieni premuto per versare,\nrilascia sulla linea!", dur: 0,
    amt: 0, dn: false, ended: false, w: 0,
    update(dt) {
      if (this.ended) { this.w += dt; if (this.w > 0.7) { this.done = true; } return; }
      if (this.dn) { this.amt += dt * (0.28 + this.amt * 0.15); if (this.amt >= 1) { this.amt = 1; this.end(); } }
    },
    end() { this.ended = true; this.dn = false; const d = Math.abs(this.amt - target); this.score = this.amt >= 1 ? 0 : Math.round(Math.max(0, 1 - Math.max(0, d - 0.03) / 0.25) * 100); },
    down() { if (!this.ended) this.dn = true; },
    up() { if (this.dn && !this.ended) this.end(); },
    draw() {
      const x = 130, y = 190, w = 100, h = 230;
      if (this.dn) { g.fillStyle = col; g.fillRect(x + w / 2 - 4, 120, 8, y + h - 120 - this.amt * h); txt("🫙", x + w / 2, 105, 42); }
      g.fillStyle = col; g.fillRect(x + 2, y + h - this.amt * h, w - 4, this.amt * h);
      g.strokeStyle = "#1e1f24"; g.lineWidth = 4; g.strokeRect(x, y, w, h);
      const ty = y + h - target * h;
      g.strokeStyle = "#ff4fa3"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 20, ty); g.lineTo(x + w + 20, ty); g.stroke();
      txt("◀", x + w + 34, ty, 16, "#ff4fa3");
    }
  };
}

function fryGame(name, hue) {
  return {
    title: "CUOCI: " + name, hint: "tocca per girare e poi per\nservire quando e' nella zona verde", dur: 0,
    ph: 0, c: 0, res: [], fl: 0, endT: 0,
    update(dt) {
      if (this.ph >= 2) { this.endT += dt; if (this.endT > 0.7) this.fin(); return; }
      if (this.fl > 0) { this.fl -= dt; return; }
      this.c += dt * 0.3;
      if (this.c >= 1.25) this.act(0);
    },
    fin() { if (this.done) return; this.done = true; this.score = Math.round(100 * this.res.reduce((a, b) => a + b, 0) / 2); },
    act(v) { this.res.push(v); beep(v > 0.6 ? 700 : 220, 0.1, "square"); if (this.ph === 0) { this.ph = 1; this.c = 0; this.fl = 0.6; } else { this.ph = 2; } },
    down() { if (this.fl > 0 || this.ph >= 2) return; const d = Math.abs(this.c - 0.68); this.act(Math.max(0, 1 - Math.max(0, d - 0.06) / 0.32)); },
    draw() {
      g.fillStyle = "#3a3d44"; g.beginPath(); g.ellipse(170, 300, 130, 70, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#1e1f24"; g.lineWidth = 4; g.stroke();
      g.fillStyle = "#3a3d44"; g.fillRect(290, 292, 66, 16); g.strokeRect(290, 292, 66, 16);
      const flip = this.fl > 0 ? Math.cos((0.6 - this.fl) / 0.6 * Math.PI) : 1;
      const lift = this.fl > 0 ? Math.sin((0.6 - this.fl) / 0.6 * Math.PI) * 70 : 0;
      g.save(); g.translate(170, 295 - lift); g.scale(1, Math.max(0.15, Math.abs(flip)));
      circ(0, 0, 70, `hsl(${hue - this.c * 8},60%,${Math.max(14, 78 - this.c * 46)}%)`, "#1e1f24", 3);
      g.restore();
      if (this.ph < 2 && this.c > 0.3) { for (let i = 0; i < 3; i++) txt("~", 120 + i * 50, 205 - ((performance.now() / 20 + i * 30) % 40), 20, "rgba(120,120,120,.5)"); }
      rr(318, 120, 24, 190, 6, "#fff", "#1e1f24", 2);
      rr(318, 310 - 190 * (0.74 / 1.3), 24, 190 * (0.12 / 1.3), 3, "#7ce043");
      const fh = 190 * Math.min(1, this.c / 1.3);
      rr(320, 310 - fh, 20, fh, 4, "#ff4fa3");
      txt(this.ph === 0 ? "LATO 1" : this.ph === 1 ? "LATO 2" : "FATTO!", 180, 140, 14);
    }
  };
}

/* ---------- RICETTE (4 GIAPPONESI + 4 EXTRA) ---------- */
const RECIPES = [
  // SET 1: GIAPPONESI
  {
    id: "katsudon", name: "katsudon", icon: "🐷🍚", group: "GIAPPONE",
    steps: [
      () => cutGame("MAIALE", "#f4a6b8", 4),
      () => fryGame("KATSU", 36),
      () => crackGame(2),
      () => pourGame("DASHI", "#e7b869")
    ]
  },
  {
    id: "katsucarry", name: "katsu-curry", icon: "🍛🐷", group: "GIAPPONE",
    steps: [
      () => cutGame("KATSU", "#e9b36b", 4),
      () => fryGame("COTTOLETTA", 36),
      () => stirGame("CURRY", "#b86b28"),
      () => pourGame("SALSA", "#9c5318")
    ]
  },
  {
    id: "soba", name: "soba", icon: "🍜🥢", group: "GIAPPONE",
    steps: [
      () => pourGame("ACQUA", "#8fd3ff"),
      () => stirGame("SOBA", "#9d8670"),
      () => cutGame("CIPOLLOTTO", "#76c868", 3),
      () => pourGame("TSUYU", "#5a321d")
    ]
  },
  {
    id: "tamagoyaki", name: "tamagoyaki", icon: "🍳", group: "GIAPPONE",
    steps: [
      () => crackGame(3),
      () => stirGame("UOVA+DASHI", "#ffe26a"),
      () => pourGame("STRATO", "#ffd84d"),
      () => fryGame("TAMAGO", 48)
    ]
  },

  // SET 2: ALTRI 4 PIATTI
  {
    id: "tteokbokki", name: "tteokbokki", icon: "🌶️🍡", group: "EXTRA",
    steps: [
      () => cutGame("GNOCCHI", "#f5f2eb", 4),
      () => stirGame("GOCHUJANG", "#e03e2d"),
      () => pourGame("BRODO", "#f26a4b"),
      () => fryGame("TTEOK", 14)
    ]
  },
  {
    id: "pizza", name: "pizza", icon: "🍕🔥", group: "EXTRA",
    steps: [
      () => stirGame("IMPASTO", "#f2dcb3"),
      () => pourGame("POMODORO", "#e63928"),
      () => cutGame("MOZZARELLA", "#fff8d6", 4),
      () => fryGame("FORNO", 28)
    ]
  },
  {
    id: "pasta_pomodoro", name: "pasta al pomodoro", icon: "🍝🍅", group: "EXTRA",
    steps: [
      () => pourGame("ACQUA", "#8fd3ff"),
      () => stirGame("SUGO", "#e63928"),
      () => cutGame("BASILICO", "#58b957", 3),
      () => stirGame("MANTECA", "#eb4636")
    ]
  },
  {
    id: "uovo_tegamino", name: "tegamino", icon: "🍳✨", group: "EXTRA",
    steps: [
      () => pourGame("OLIO", "#f7dc5a"),
      () => crackGame(1),
      () => fryGame("UOVO", 52),
      () => cutGame("ERBETTE", "#6bc46d", 3)
    ]
  }
];

/* ---------- MACCHINA A STATI ---------- */
let scene = "menu", page = 0, recipe = null, stepI = 0, scores = [], mg = null, rateT = 0, introT = 0, last = 0, flashMsg = "";

function startRecipe(r) { recipe = r; stepI = 0; scores = []; nextStep(); }
function nextStep() { mg = recipe.steps[stepI](); scene = "intro"; introT = 0; }
function beginPlay() { scene = "play"; beep(660, 0.12, "square"); }
function toMenu() {
  scene = "menu"; mg = null;
  if (recipe) page = recipe.group === "EXTRA" ? 1 : 0;
}

function pos(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}

cv.addEventListener("pointerdown", (e) => {
  const p = pos(e);
  if (ac && ac.state === "suspended") ac.resume();
  if (scene === "menu") {
    // Frecce cambio pagina (0 = primi 4 giapponesi, 1 = altri 4 piatti)
    if (p.y >= 112 && p.y <= 140) {
      if (p.x >= 20 && p.x <= 75) { page = 0; beep(580, 0.08, "square"); return; }
      if (p.x >= 285 && p.x <= 340) { page = 1; beep(640, 0.08, "square"); return; }
    }
    const start = page * 4;
    RECIPES.slice(start, start + 4).forEach((r, i) => {
      const x = 20 + (i % 2) * 165, y = 148 + Math.floor(i / 2) * 155;
      if (p.x > x && p.x < x + 155 && p.y > y && p.y < y + 140) { beep(700, 0.1, "square"); startRecipe(r); }
    });
  } else if (scene === "intro") beginPlay();
  else if (scene === "play" && mg.down) { try { cv.setPointerCapture(e.pointerId); } catch {} mg.down(p); }
  else if (scene === "final") {
    const idx = RECIPES.findIndex((x) => x.id === recipe.id);
    if (idx === 3 && page === 0) { page = 1; toMenu(); }
    else toMenu();
  }
});
cv.addEventListener("pointermove", (e) => { if (scene === "play" && mg.move) mg.move(pos(e)); });
window.addEventListener("pointerup", (e) => { if (scene === "play" && mg.up) mg.up(pos(e)); });
window.addEventListener("pointercancel", (e) => { if (scene === "play" && mg.up) mg.up(pos(e)); });
document.getElementById("cmHome").addEventListener("click", toMenu);

function update(dt) {
  if (scene === "intro") { introT += dt; if (introT > 2.6) beginPlay(); }
  else if (scene === "play") {
    mg.update(dt);
    if (mg.done) { scores.push(mg.score); flashMsg = rating(mg.score); rateT = 0; scene = "rate"; beep(mg.score >= 65 ? 880 : 240, 0.2, "triangle"); }
  } else if (scene === "rate") {
    rateT += dt;
    if (rateT > 1.3) {
      stepI++;
      if (stepI >= recipe.steps.length) {
        const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
        if (avg > (best[recipe.id] || 0)) { best[recipe.id] = avg; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch {} }
        scene = "final"; beep(990, 0.3, "triangle");
      } else nextStep();
    }
  }
}

function hud() {
  rr(0, 0, W, 46, 0, "#ff4fa3");
  txt(`STEP ${stepI + 1}/${recipe.steps.length} · ${mg.title}`, 180, 23, 12, "#ffffff");
  if (mg.dur > 0) { rr(20, 54, 320, 10, 4, "#ffffff", "#1e1f24", 2); rr(20, 54, 320 * Math.max(0, mg.tl / mg.dur), 10, 4, "#7ce043"); }
}

function draw() {
  bg();
  if (scene === "menu") {
    txt("COOKING", 180, 46, 28, "#ff4fa3"); txt("MAMA", 180, 80, 28, "#1e1f24");
    mama(304, 62, 0.65);

    rr(20, 112, 55, 28, 6, page === 0 ? "#ff4fa3" : "#ffffff", "#1e1f24", 2);
    txt("◀ 1-4", 47, 126, 10, page === 0 ? "#ffffff" : "#1e1f24");

    txt(page === 0 ? "GIAPPONE (1/2)" : "EXTRA (2/2)", 180, 126, 11, "#4e525c", "center", 700);

    rr(285, 112, 55, 28, 6, page === 1 ? "#ff4fa3" : "#ffffff", "#1e1f24", 2);
    txt("5-8 ▶", 312, 126, 10, page === 1 ? "#ffffff" : "#1e1f24");

    const start = page * 4;
    RECIPES.slice(start, start + 4).forEach((r, i) => {
      const x = 20 + (i % 2) * 165, y = 148 + Math.floor(i / 2) * 155;
      rr(x, y, 155, 140, 10, "#ffffff", "#1e1f24", 3);
      txt(r.icon, x + 77, y + 44, 40);
      txt(r.name, x + 77, y + 90, 13);
      const b = best[r.id];
      txt(b ? `${medal(b)[0]} ${b}` : "nuova!", x + 77, y + 116, 10, b ? "#c0136b" : "#4e525c", "center", 400);
    });
    return;
  }
  if (scene === "intro") {
    hud();
    mama(180, 170, 1.5);
    bubble(mg.hint, 180, 330, 300);
    txt("tocca per iniziare", 180, 440, 12, "#4e525c", "center", 400);
    return;
  }
  if (scene === "play" || scene === "rate") {
    mg.draw(); hud();
    if (scene === "rate") {
      g.fillStyle = "rgba(255,255,255,.7)"; g.fillRect(0, 190, W, 100);
      txt(flashMsg, 180, 240, 32, scores[scores.length - 1] >= 65 ? "#ff4fa3" : "#4e525c");
      txt(scores[scores.length - 1] + " pt", 180, 275, 14);
    }
    return;
  }
  if (scene === "final") {
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length), m = medal(avg);
    rr(0, 0, W, 46, 0, "#ff4fa3"); txt(recipe.name + " · PRONTO!", 180, 23, 13, "#ffffff");
    mama(180, 130, 1.3, avg >= 55);
    circ(180, 270, 55, m[1], "#1e1f24", 4); txt(m[0], 180, 270, 15);
    txt(`VOTO ${avg}/100`, 180, 345, 18);
    scores.forEach((s, i) => txt(`step ${i + 1}: ${s}`, 90 + (i % 2) * 180, 380 + Math.floor(i / 2) * 22, 11, "#4e525c", "center", 400));
    bubble(avg >= 90 ? "Squisito! Sei una vera chef!" : avg >= 75 ? "Molto buono, bravissima!" : avg >= 55 ? "Non male, riprova!" : "Hmm... ancora un po' di pratica!", 180, 440, 300);
  }
}

function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  update(dt); draw(); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);