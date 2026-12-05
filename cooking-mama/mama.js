// COOKING MAMA // stile Nintendo 3DS: ricette a step con mini-giochi touch e voto finale
const cv = document.getElementById("cmCanvas");
const W = 360, H = 480;
const DPR = Math.min(3, window.devicePixelRatio || 1);   // schermo nitido su iPhone/iPad
cv.width = W * DPR; cv.height = H * DPR;
let g = cv.getContext("2d");

// COLORI (sito di Maro: arancione + nero). Per la versione rosa di Giulia:
// main PAL.main, deep PAL.deep, good PAL.good, bgA PAL.bgA, bgB PAL.bgB, bgC "#ffd0e4", cheek PAL.cheek
const PAL = { main: "#ff7a00", deep: "#b85500", good: "#1c1c1c", bgA: "#fff4e8", bgB: "#ffe2c2", bgC: "#ffd2a0", cheek: "rgba(255,122,0,.45)" };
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
  g.fillStyle = PAL.bgA; g.fillRect(0, 0, W, H);
  g.fillStyle = PAL.bgB;
  for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 0 : 40; x < W; x += 80) g.fillRect(x, y, 40, 40);
}
function mama(x, y, s = 1, happy = true) {
  g.save(); g.translate(x, y); g.scale(s, s);
  circ(0, -34, 14, "#7a4a2a", "#1e1f24");
  circ(0, 0, 40, "#ffd9bf", "#1e1f24", 3);
  g.fillStyle = PAL.main;
  g.beginPath(); g.moveTo(-40, -6); g.quadraticCurveTo(0, -52, 40, -6); g.quadraticCurveTo(0, -22, -40, -6); g.fill();
  g.strokeStyle = "#1e1f24"; g.lineWidth = 3; g.stroke();
  circ(-14, 4, 4, "#1e1f24"); circ(14, 4, 4, "#1e1f24");
  circ(-26, 14, 7, PAL.cheek); circ(26, 14, 7, PAL.cheek);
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
      rr(50 + 260 * 0.42, 405, 260 * 0.16, 22, 4, PAL.good);
      rr(50 + 260 * this.m - 5, 399, 10, 34, 4, PAL.main, "#1e1f24");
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
      g.strokeStyle = PAL.main; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 20, ty); g.lineTo(x + w + 20, ty); g.stroke();
      txt("◀", x + w + 34, ty, 16, PAL.main);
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
      rr(318, 310 - 190 * (0.74 / 1.3), 24, 190 * (0.12 / 1.3), 3, PAL.good);
      const fh = 190 * Math.min(1, this.c / 1.3);
      rr(320, 310 - fh, 20, fh, 4, PAL.main);
      txt(this.ph === 0 ? "LATO 1" : this.ph === 1 ? "LATO 2" : "FATTO!", 180, 140, 14);
    }
  };
}


/* ---------- FOTO DEL PIATTO (disegnate col canvas) ---------- */
const INK = "#1e1f24";
function ell(x, y, rx, ry, fill, stroke, lw = 2.5, rot = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
}
function shade(hex, k) {              // k < 0 scurisce (cotto troppo), k > 0 schiarisce
  const n = parseInt(hex.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function seeded(seed) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function inEll(rnd, rx, ry) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()); return [Math.cos(a) * r * rx, Math.sin(a) * r * ry]; }
function plateBase(rx, ry) {
  ell(0, 8, rx + 4, ry + 4, "rgba(0,0,0,.14)");
  ell(0, 0, rx, ry, "#ffffff", INK, 3);
  ell(0, 0, rx * 0.8, ry * 0.8, "#f4f1ea", "#cfcabd", 1.5);
}
function cutlet(x, y, w, h, ang, fill, crumb) {
  g.save(); g.translate(x, y); g.rotate(ang);
  rr(-w / 2, -h / 2, w, h, 6, fill, INK, 2.5);
  rr(-w / 2 + 3, -h / 2 + 3, w - 6, h * 0.3, 4, crumb);
  g.restore();
}
const tone = (q) => (q < 0.4 ? -0.3 : q < 0.65 ? -0.12 : 0);   // piu' il voto e' basso, piu' il piatto e' "bruciato"

const DISH = {
  katsudon(q, rnd) {
    const t = tone(q);
    ell(0, 8, 96, 64, "rgba(0,0,0,.14)");
    ell(0, 0, 94, 62, "#2a2a2e", INK, 3);
    ell(0, -2, 82, 52, "#fff8e8", INK, 2);
    ell(0, -2, 74, 46, shade("#ffd84d", t), INK, 2);
    for (let i = 0; i < 6; i++) cutlet(-52 + i * 21, -4 + (i % 2) * 7, 20, 50, -0.45, shade("#d9a066", t), shade("#f0c690", t));
    for (let i = 0; i < 5; i++) { const [x, y] = inEll(rnd, 60, 34); ell(x, y, 9, 5, shade("#ffe99a", t)); }
    for (let i = 0, n = Math.round(3 + q * 9); i < n; i++) { const [x, y] = inEll(rnd, 62, 36); ell(x, y, 3.2, 1.8, "#58b957", null, 0, rnd() * 3); }
    g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 3; g.beginPath(); g.arc(0, -2, 66, Math.PI * 1.05, Math.PI * 1.4); g.stroke();
  },
  katsucarry(q, rnd) {
    const t = tone(q);
    plateBase(98, 66);
    ell(-38, 2, 40, 34, "#fffdf5", INK, 2.5);
    for (let i = 0; i < 12; i++) { const [x, y] = inEll(rnd, 32, 26); ell(-38 + x, 2 + y, 3, 1.6, "#e9e4d4", null, 0, rnd() * 3); }
    g.beginPath(); g.moveTo(-8, -34); g.bezierCurveTo(50, -50, 92, -10, 70, 28); g.bezierCurveTo(46, 54, -6, 44, -10, 10); g.closePath();
    g.fillStyle = shade("#8a4a1c", t); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    for (let i = 0; i < 5; i++) cutlet(-18 + i * 20, -2 + Math.sin(i) * 6, 18, 52, -0.35, shade("#e0a863", t), shade("#f5cf93", t));
    for (let i = 0; i < 6; i++) ell(-64 + i * 4, 44 - (i % 3) * 3, 2.5, 2.5, "#8e2b2b");
    for (let i = 0, n = Math.round(q * 6); i < n; i++) { const [x, y] = inEll(rnd, 50, 28); ell(32 + x * 0.5, 14 + y * 0.6, 3, 3, "#58b957", INK, 1); }
  },
  soba(q, rnd) {
    const t = tone(q);
    ell(0, 70, 100, 8, "rgba(0,0,0,.12)");
    rr(-96, -58, 192, 120, 8, "#d9b86b", INK, 3);
    g.strokeStyle = "#b8924a"; g.lineWidth = 2;
    for (let x = -88; x < 96; x += 12) { g.beginPath(); g.moveTo(x, -54); g.lineTo(x, 58); g.stroke(); }
    g.lineCap = "round";
    for (let i = 0; i < 16; i++) {
      const y = -30 + i * 3.6, o = Math.sin(i * 1.7) * 6;
      for (let pass = 0; pass < 2; pass++) {
        g.beginPath(); g.moveTo(-70 + o, y + 6); g.bezierCurveTo(-30, y - 14 + o, 30, y + 16 - o, 68 - o, y - 4);
        g.lineWidth = pass ? 3 : 5.5; g.strokeStyle = pass ? shade("#b59f86", t) : INK; g.stroke();
      }
    }
    rr(-14, -28, 26, 50, 3, "#23312a", INK, 2);
    g.strokeStyle = "#3d5246"; g.lineWidth = 1.5; for (let y = -20; y < 20; y += 9) { g.beginPath(); g.moveTo(-12, y); g.lineTo(10, y); g.stroke(); }
    ell(70, 42, 28, 18, "#f0e9d8", INK, 2.5); ell(70, 42, 22, 13, "#5a321d");
    for (let i = 0, n = Math.round(2 + q * 8); i < n; i++) { const [x, y] = inEll(rnd, 18, 9); ell(70 + x, 42 + y, 2.6, 1.6, "#58b957"); }
    for (let i = 0, n = Math.round(q * 6); i < n; i++) { const [x, y] = inEll(rnd, 60, 22); ell(x, -8 + y, 3, 1.6, "#58b957", null, 0, rnd() * 3); }
  },
  tamagoyaki(q, rnd) {
    const t = tone(q);
    ell(0, 70, 100, 8, "rgba(0,0,0,.12)");
    rr(-100, -62, 200, 124, 22, "#ffffff", INK, 3);
    rr(-90, -52, 180, 104, 16, "#f4f1ea", "#cfcabd", 1.5);
    for (let i = 0; i < 4; i++) {
      const x = -64 + i * 30;
      rr(x - 14, -26, 28, 48, 9, shade("#ffd84d", t), INK, 2.5);
      g.strokeStyle = shade("#ffe98a", t); g.lineWidth = 2; g.beginPath(); g.arc(x, -2, 8, 0.3, Math.PI * 1.8); g.stroke();
      rr(x - 14, -26, 28, 8, 6, shade("#d9a23a", t));
    }
    ell(72, 8, 20, 15, "#ffffff", INK, 2); ell(72, 4, 12, 8, "#f1f3f5"); ell(78, 12, 6, 3, "#5a321d");
    for (let i = 0, n = Math.round(q * 8); i < n; i++) { const [x, y] = inEll(rnd, 52, 16); ell(-36 + x, -4 + y, 2.4, 1.4, "#58b957", null, 0, rnd() * 3); }
  },
  tteokbokki(q, rnd) {
    const t = tone(q);
    ell(0, 8, 96, 64, "rgba(0,0,0,.14)");
    ell(0, 0, 94, 62, "#ffffff", INK, 3);
    ell(0, 0, 82, 52, shade("#e03e2d", t), INK, 2);
    for (let i = 0; i < 9; i++) {
      const [x, y] = inEll(rnd, 58, 30);
      g.save(); g.translate(x, y); g.rotate(rnd() * 3);
      rr(-16, -6, 32, 12, 6, shade("#fff2e0", t), INK, 2); rr(-16, -6, 32, 5, 5, "rgba(224,62,45,.35)");
      g.restore();
    }
    for (let i = 0; i < 3; i++) {
      const [x, y] = inEll(rnd, 50, 26);
      g.beginPath(); g.moveTo(x - 10, y + 8); g.lineTo(x + 10, y + 8); g.lineTo(x, y - 9); g.closePath();
      g.fillStyle = shade("#f5d9a8", t); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    }
    for (let i = 0, n = Math.round(2 + q * 8); i < n; i++) { const [x, y] = inEll(rnd, 62, 34); circ(x, y, 3.4, "#58b957", INK, 1.2); }
    for (let i = 0; i < 8; i++) { const [x, y] = inEll(rnd, 66, 38); ell(x, y, 1.6, 1.1, "#ffffff"); }
  },
  pizza(q, rnd) {
    const t = tone(q);
    ell(0, 8, 88, 88, "rgba(0,0,0,.14)");
    ell(0, 0, 92, 92, "#c98d56", INK, 3);
    ell(0, 0, 78, 78, shade("#d9a05b", t), INK, 3);
    ell(0, 0, 66, 66, shade("#e63928", t));
    for (let i = 0; i < 8; i++) { const [x, y] = inEll(rnd, 48, 48); ell(x, y, 13 + rnd() * 7, 10 + rnd() * 4, shade("#fff1b8", t), "#e0c778", 1.5, rnd() * 3); }
    for (let i = 0, n = Math.round(2 + q * 6); i < n; i++) { const [x, y] = inEll(rnd, 54, 54); ell(x, y, 8, 4, "#2f9e44", INK, 1.4, rnd() * 3); }
    g.strokeStyle = "rgba(30,31,36,.35)"; g.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(Math.cos(a) * -66, Math.sin(a) * -66); g.lineTo(Math.cos(a) * 66, Math.sin(a) * 66); g.stroke(); }
  },
  pasta_pomodoro(q, rnd) {
    const t = tone(q);
    plateBase(98, 66);
    g.lineCap = "round";
    for (let k = 0; k < 7; k++) {
      const r = 46 - k * 5;
      for (let pass = 0; pass < 2; pass++) {
        g.beginPath(); g.ellipse(0, -2 - k * 1.5, r, r * 0.62, k * 0.35, 0, Math.PI * 2);
        g.lineWidth = pass ? 4 : 7; g.strokeStyle = pass ? shade("#f3d27a", t) : INK; g.stroke();
      }
    }
    ell(0, -12, 26, 17, shade("#e63928", t), INK, 2.5); ell(-8, -17, 8, 4, "rgba(255,255,255,.5)");
    const leaves = q >= 0.55 ? 3 : 1;
    for (let i = 0; i < leaves; i++) ell(-10 + i * 10, -26 + (i % 2) * 5, 9, 4.5, "#2f9e44", INK, 1.6, -0.5 + i * 0.7);
  },
  uovo_tegamino(q, rnd) {
    const t = tone(q);
    ell(0, 8, 78, 78, "rgba(0,0,0,.14)");
    rr(60, -8, 62, 16, 6, "#3a3d44", INK, 3);
    ell(0, 0, 74, 74, "#3a3d44", INK, 3.5); ell(0, 0, 62, 62, "#52565f");
    const bl = [[0, 0, 38, 32, 0.2], [-22, 10, 26, 22, 0.8], [24, -8, 28, 22, 2], [10, 20, 24, 18, 1.2], [-14, -20, 24, 18, 2.4]];
    const white = q < 0.4 ? "#e0c48c" : "#ffffff";
    bl.forEach((b) => ell(b[0], b[1], b[2], b[3], white, INK, 2.5, b[4]));
    bl.forEach((b) => ell(b[0], b[1], b[2], b[3], white, null, 0, b[4]));
    if (q < 0.65) bl.forEach((b) => ell(b[0], b[1], b[2] - 2, b[3] - 2, null, "rgba(160,90,30,.5)", 3, b[4]));
    ell(-2, -2, 17, 16, shade("#ffb300", t), INK, 2.5); ell(-8, -8, 5, 3, "rgba(255,255,255,.7)");
    for (let i = 0, n = Math.round(3 + q * 7); i < n; i++) { const a = rnd() * 6.28, r = 44 + rnd() * 8; ell(Math.cos(a) * r, Math.sin(a) * r, 6, 3, "#6bc46d", INK, 1.2, a); }
  }
};

function drawDish(id, q, x, y, s = 1) {
  const rnd = seeded(id.length * 977 + id.charCodeAt(0) * 31);
  g.save(); g.translate(x, y); g.scale(s, s);
  DISH[id](q, rnd);
  if (q < 0.55) for (let i = 0; i < 7; i++) {         // piatto poco riuscito: schizzi sul tavolo
    const a = rnd() * 6.28, r = 98 + rnd() * 16;
    ell(Math.cos(a) * r, Math.sin(a) * r * 0.62, 3 + rnd() * 3, 2 + rnd() * 2, "rgba(120,60,20,.55)");
  }
  g.restore();
}
function gingham(x, y, w, h) {
  g.fillStyle = PAL.bgB; g.fillRect(x, y, w, h);
  g.fillStyle = PAL.bgC;
  for (let yy = 0; yy < h; yy += 20) for (let xx = (yy / 20) % 2 ? 0 : 20; xx < w; xx += 40) g.fillRect(x + xx, y + yy, 20, 20);
}
function sparkle(x, y, r, col) {
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr_ = i % 2 ? r * 0.28 : r; g.lineTo(x + Math.cos(a) * rr_, y + Math.sin(a) * rr_); }
  g.closePath(); g.fill();
}
// la foto istantanea del piatto finito (come nel gioco vero)
function polaroid(cx, cy, sc, rot, dev, rec, avg) {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(sc, sc);
  rr(-114, -126, 236, 264, 6, "rgba(0,0,0,.2)");
  rr(-118, -132, 236, 264, 6, "#ffffff", INK, 3);
  g.save(); g.beginPath(); g.rect(-104, -118, 208, 190); g.clip();
  gingham(-104, -118, 208, 190);
  drawDish(rec.id, avg / 100, 0, -22, 0.98);
  if (avg >= 85) {
    const p = performance.now() / 400;
    [[-82, -92, 11], [84, -84, 8], [-86, 40, 8], [80, 44, 12]].forEach((a, i) => sparkle(a[0], a[1], a[2] * (0.75 + 0.25 * Math.sin(p + i * 1.7)), "#ffffff"));
  }
  if (dev < 1) { g.fillStyle = `rgba(30,31,36,${1 - dev})`; g.fillRect(-104, -118, 208, 190); }   // la foto "si sviluppa"
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(-104, -118, 208, 190);
  txt(rec.name, 0, 92, 15, INK);
  txt(`${avg}/100  ·  ${new Date().toLocaleDateString("it-IT")}`, 0, 114, 10, "#4e525c", "center", 400);
  g.restore();
}
let photoBlob = null, finalT = 0, finalAvg = 0, toastT = 0, toastMsg = "";
function makePhoto(rec, avg) {                       // versione grande da salvare / condividere
  const off = document.createElement("canvas"); off.width = 720; off.height = 860;
  const main = g; g = off.getContext("2d"); g.scale(2, 2);
  gingham(0, 0, 360, 430);
  polaroid(180, 215, 1.3, -0.04, 1, rec, avg);
  g = main;
  off.toBlob((b) => { photoBlob = b; }, "image/png");
}
async function savePhoto() {
  if (!photoBlob) return;
  const name = `${recipe.id}-${finalAvg}.png`;
  const file = new File([photoBlob], name, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: recipe.name }); return; } catch (e) { if (e && e.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(photoBlob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toastMsg = "FOTO SCARICATA ✓"; toastT = 2.5;
}
const stars = (a) => (a >= 90 ? 5 : a >= 75 ? 4 : a >= 55 ? 3 : a >= 35 ? 2 : 1);
const inBox = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
function btn(x, y, w, h, label, fill, col, on = true) {
  rr(x, y, w, h, 8, on ? fill : "#d8d8d8", INK, 3);
  txt(label, x + w / 2, y + h / 2, 12, on ? col : "#8a8a8a");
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
    if (finalT < 1.7) return;
    if (inBox(p, 20, 402, 320, 30)) savePhoto();
    else if (inBox(p, 20, 440, 155, 32)) { beep(700, 0.1, "square"); startRecipe(recipe); }
    else if (inBox(p, 185, 440, 155, 32)) toMenu();
  }
});
cv.addEventListener("pointermove", (e) => { if (scene === "play" && mg.move) mg.move(pos(e)); });
window.addEventListener("pointerup", (e) => { if (scene === "play" && mg.up) mg.up(pos(e)); });
window.addEventListener("pointercancel", (e) => { if (scene === "play" && mg.up) mg.up(pos(e)); });
document.getElementById("cmHome").addEventListener("click", toMenu);

function enterFinal() {
  const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  if (avg > (best[recipe.id] || 0)) { best[recipe.id] = avg; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch {} }
  finalAvg = avg; finalT = 0; toastT = 0; photoBlob = null; scene = "final";
  beep(990, 0.12, "triangle"); setTimeout(() => beep(1320, 0.18, "triangle"), 130);
  makePhoto(recipe, avg);
}

function update(dt) {
  if (scene === "final") { finalT += dt; if (toastT > 0) toastT -= dt; return; }
  if (scene === "intro") { introT += dt; if (introT > 2.6) beginPlay(); }
  else if (scene === "play") {
    mg.update(dt);
    if (mg.done) { scores.push(mg.score); flashMsg = rating(mg.score); rateT = 0; scene = "rate"; beep(mg.score >= 65 ? 880 : 240, 0.2, "triangle"); }
  } else if (scene === "rate") {
    rateT += dt;
    if (rateT > 1.3) {
      stepI++;
      if (stepI >= recipe.steps.length) {
        enterFinal();
      } else nextStep();
    }
  }
}

function hud() {
  rr(0, 0, W, 46, 0, PAL.main);
  txt(`STEP ${stepI + 1}/${recipe.steps.length} · ${mg.title}`, 180, 23, 12, "#ffffff");
  if (mg.dur > 0) { rr(20, 54, 320, 10, 4, "#ffffff", "#1e1f24", 2); rr(20, 54, 320 * Math.max(0, mg.tl / mg.dur), 10, 4, PAL.good); }
}

function draw() {
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  bg();
  if (scene === "menu") {
    txt("COOKING", 180, 46, 28, PAL.main); txt("MAMA", 180, 80, 28, "#1e1f24");
    mama(304, 62, 0.65);

    rr(20, 112, 55, 28, 6, page === 0 ? PAL.main : "#ffffff", "#1e1f24", 2);
    txt("◀ 1-4", 47, 126, 10, page === 0 ? "#ffffff" : "#1e1f24");

    txt(page === 0 ? "GIAPPONE (1/2)" : "EXTRA (2/2)", 180, 126, 11, "#4e525c", "center", 700);

    rr(285, 112, 55, 28, 6, page === 1 ? PAL.main : "#ffffff", "#1e1f24", 2);
    txt("5-8 ▶", 312, 126, 10, page === 1 ? "#ffffff" : "#1e1f24");

    const start = page * 4;
    RECIPES.slice(start, start + 4).forEach((r, i) => {
      const x = 20 + (i % 2) * 165, y = 148 + Math.floor(i / 2) * 155;
      rr(x, y, 155, 140, 10, "#ffffff", "#1e1f24", 3);
      const b = best[r.id];
      drawDish(r.id, b ? b / 100 : 0.9, x + 77, y + 46, 0.4);
      txt(r.name, x + 77, y + 100, 13);
      txt(b ? `${medal(b)[0]} ${b}` : "nuova!", x + 77, y + 122, 10, b ? PAL.deep : "#4e525c", "center", 400);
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
      txt(flashMsg, 180, 240, 32, scores[scores.length - 1] >= 65 ? PAL.main : "#4e525c");
      txt(scores[scores.length - 1] + " pt", 180, 275, 14);
    }
    return;
  }
  if (scene === "final") {
    const avg = finalAvg, m = medal(avg), ready = finalT >= 1.7;
    rr(0, 0, W, 46, 0, PAL.main); txt(recipe.name + " · PRONTO!", 180, 23, 13, "#ffffff");
    const e = Math.min(1, finalT / 0.6), ease = 1 - Math.pow(1 - e, 3);
    polaroid(180, 185 + (1 - ease) * 300, 1, -0.03 + (1 - ease) * 0.12, Math.max(0, Math.min(1, (finalT - 0.5) / 1.2)), recipe, avg);
    circ(58, 352, 26, m[1], INK, 3); txt(m[0], 58, 352, m[0].length > 6 ? 8 : 10);
    txt(`VOTO ${avg}/100`, 205, 342, 15);
    txt("★".repeat(stars(avg)) + "☆".repeat(5 - stars(avg)), 205, 366, 18, PAL.main);
    txt(avg >= 90 ? "Squisito! Sei una vera chef!" : avg >= 75 ? "Molto buono, bravissima!" : avg >= 55 ? "Non male, riprova!" : "Hmm... ancora un po' di pratica!", 180, 388, 10, "#4e525c", "center", 400);
    btn(20, 402, 320, 30, toastT > 0 ? toastMsg : "📷 SALVA FOTO", PAL.main, "#ffffff", ready && !!photoBlob);
    btn(20, 440, 155, 32, "↻ RIFAI", "#ffffff", INK, ready);
    btn(185, 440, 155, 32, "MENU", INK, "#ffffff", ready);
    if (finalT < 0.25) { g.fillStyle = `rgba(255,255,255,${1 - finalT / 0.25})`; g.fillRect(0, 0, W, H); }   // flash della fotocamera
  }
}

function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  update(dt); draw(); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);