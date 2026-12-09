const canvas = document.getElementById("bird-canvas");
const ctx = canvas.getContext("2d");

const scoreValEl = document.getElementById("score-val");
const bestValEl = document.getElementById("best-val");
const overlayScreen = document.getElementById("overlay-screen");
const overlayTitle = document.getElementById("overlay-title");
const overlayDesc = document.getElementById("overlay-desc");
const medalTag = document.getElementById("medal-tag");
const playBtn = document.getElementById("play-btn");
const skyBtn = document.getElementById("sky-btn");
const sfxBtn = document.getElementById("sfx-btn");
const skinButtons = document.querySelectorAll(".skin-btn");

const SKINS = {
  gold: { body: "#f59e0b", wing: "#fef08a", beak: "#ef4444" },
  blue: { body: "#3b82f6", wing: "#bfdbfe", beak: "#f97316" },
  emerald: { body: "#10b981", wing: "#a7f3d0", beak: "#f59e0b" }
};

let bestScore = Number(localStorage.getItem("jyra_skyward_best") || 0);
bestValEl.textContent = bestScore;

let isNight = true;
let sfxOn = true;
let currentSkin = "gold";

// Toggle Day / Night Theme
skyBtn.addEventListener("click", () => {
  isNight = !isNight;
  skyBtn.textContent = isNight ? "🌙 Night" : "☀️ Day";
  if (!state.running) renderScene();
});

// Toggle Audio
sfxBtn.addEventListener("click", () => {
  sfxOn = !sfxOn;
  sfxBtn.textContent = sfxOn ? "🔊 On" : "🔇 Off";
});

// Select Bird Skin
skinButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    skinButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentSkin = btn.dataset.skin;
    if (!state.running) renderScene();
  });
});

function playSound(freq, type = "sine", duration = 0.08) {
  if (!sfxOn) return;
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (_) {}
}

const state = {
  running: false,
  score: 0,
  frame: 0,
  bird: { x: 120, y: 190, vy: 0, r: 15, wingAngle: 0 },
  pipes: [],
  clouds: [
    { x: 90, y: 65, r: 22 },
    { x: 310, y: 95, r: 28 },
    { x: 510, y: 55, r: 20 }
  ],
  popups: []
};

function startGame() {
  state.running = true;
  state.score = 0;
  state.frame = 0;
  state.bird = { x: 120, y: 190, vy: 0, r: 15, wingAngle: 0 };
  state.pipes = [];
  state.popups = [];
  scoreValEl.textContent = "0";
  medalTag.classList.add("hidden");
  overlayScreen.classList.add("hidden");
  requestAnimationFrame(gameLoop);
}

function flap() {
  if (!state.running) return;
  state.bird.vy = -5.7;
  state.bird.wingAngle = -0.7;
  playSound(490, "triangle", 0.08);
}

function gameOver() {
  state.running = false;
  playSound(160, "sawtooth", 0.25);

  const isNewRecord = state.score > bestScore;
  if (isNewRecord) {
    bestScore = state.score;
    localStorage.setItem("jyra_skyward_best", String(bestScore));
    bestValEl.textContent = bestScore;
    medalTag.classList.remove("hidden");
  } else {
    medalTag.classList.add("hidden");
  }

  overlayTitle.textContent = `Flight Complete • Score: ${state.score}`;
  overlayDesc.textContent = isNewRecord
    ? "Incredible flying! You set a new personal high score."
    : "Press Launch Bird or Spacebar to try beating your best score.";
  playBtn.textContent = "Play Again";
  overlayScreen.classList.remove("hidden");
}

function drawBackground() {
  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  if (isNight) {
    grad.addColorStop(0, "#090d16");
    grad.addColorStop(1, "#162033");
  } else {
    grad.addColorStop(0, "#38bdf8");
    grad.addColorStop(1, "#bae6fd");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Stars or Sun
  if (isNight) {
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    for (let i = 0; i < 18; i++) {
      const sx = (i * 97 + state.frame * 0.15) % canvas.width;
      const sy = (i * 43) % 180;
      ctx.fillRect(sx, sy, 2, 2);
    }
  } else {
    ctx.beginPath();
    ctx.arc(510, 65, 28, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(253, 224, 71, 0.85)";
    ctx.fill();
  }

  // Parallax Clouds
  ctx.fillStyle = isNight ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.75)";
  state.clouds.forEach((c) => {
    if (state.running) c.x -= 0.45;
    if (c.x + 50 < 0) c.x = canvas.width + 40;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.arc(c.x + c.r * 0.8, c.y + 4, c.r * 0.75, 0, Math.PI * 2);
    ctx.arc(c.x - c.r * 0.8, c.y + 6, c.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Ground Strip
  ctx.fillStyle = isNight ? "#1e293b" : "#15803d";
  ctx.fillRect(0, canvas.height - 16, canvas.width, 16);
}

function drawBird() {
  const b = state.bird;
  const palette = SKINS[currentSkin];
  const tilt = Math.max(-0.45, Math.min(0.55, b.vy * 0.08));

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(tilt);

  // Body
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fillStyle = palette.body;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  // Animated Wing
  b.wingAngle += (0.2 - b.wingAngle) * 0.15;
  ctx.save();
  ctx.rotate(b.wingAngle);
  ctx.beginPath();
  ctx.ellipse(-3, 2, 8, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.wing;
  ctx.fill();
  ctx.restore();

  // Eye
  ctx.beginPath();
  ctx.arc(6, -5, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(7.2, -5, 1.7, 0, Math.PI * 2);
  ctx.fillStyle = "#0f172a";
  ctx.fill();

  // Beak
  ctx.beginPath();
  ctx.moveTo(b.r - 1, -2);
  ctx.lineTo(b.r + 8, 2);
  ctx.lineTo(b.r - 1, 6);
  ctx.closePath();
  ctx.fillStyle = palette.beak;
  ctx.fill();

  ctx.restore();
}

function renderScene() {
  drawBackground();

  // Pipes
  state.pipes.forEach((p) => {
    ctx.fillStyle = isNight ? "#d4af37" : "#16a34a";
    ctx.fillRect(p.x, 0, p.w, p.top);
    ctx.fillRect(p.x, p.bottom, p.w, canvas.height - 16 - p.bottom);

    // Pillar rims
    ctx.fillStyle = isNight ? "#f3d266" : "#22c55e";
    ctx.fillRect(p.x - 4, p.top - 12, p.w + 8, 12);
    ctx.fillRect(p.x - 4, p.bottom, p.w + 8, 12);
  });

  // Floating +1 Score Popups
  state.popups.forEach((pop) => {
    ctx.font = "700 16px 'JetBrains Mono', monospace";
    ctx.fillStyle = `rgba(255, 255, 255, ${pop.alpha})`;
    ctx.fillText("+1", pop.x, pop.y);
  });

  drawBird();
}

function gameLoop() {
  if (!state.running) return;
  state.frame += 1;

  const speed = 2.8 + Math.floor(state.score / 5) * 0.35;
  state.bird.vy += 0.28;
  state.bird.y += state.bird.vy;

  // Spawn Pipes
  if (state.frame % 92 === 0) {
    const gap = Math.max(104, 124 - Math.floor(state.score / 5) * 3);
    const topHeight = 45 + Math.random() * (canvas.height - 16 - gap - 90);
    state.pipes.push({
      x: canvas.width,
      top: topHeight,
      bottom: topHeight + gap,
      w: 52,
      passed: false
    });
  }

  // Move & Check Pipes
  for (let i = state.pipes.length - 1; i >= 0; i--) {
    const p = state.pipes[i];
    p.x -= speed;

    if (!p.passed && p.x + p.w < state.bird.x) {
      p.passed = true;
      state.score += 1;
      scoreValEl.textContent = state.score;
      state.popups.push({ x: state.bird.x, y: state.bird.y - 22, alpha: 1 });
      playSound(740, "sine", 0.09);
    }

    const hitX = state.bird.x + state.bird.r - 2 > p.x && state.bird.x - state.bird.r + 2 < p.x + p.w;
    const hitY = state.bird.y - state.bird.r + 2 < p.top || state.bird.y + state.bird.r - 2 > p.bottom;
    if (hitX && hitY) {
      renderScene();
      return gameOver();
    }

    if (p.x + p.w < -10) state.pipes.splice(i, 1);
  }

  // Update Popups
  for (let i = state.popups.length - 1; i >= 0; i--) {
    state.popups[i].y -= 0.9;
    state.popups[i].alpha -= 0.025;
    if (state.popups[i].alpha <= 0) state.popups.splice(i, 1);
  }

  // Floor & Ceiling Collision
  if (state.bird.y + state.bird.r >= canvas.height - 16 || state.bird.y - state.bird.r <= 0) {
    renderScene();
    return gameOver();
  }

  renderScene();
  requestAnimationFrame(gameLoop);
}

// Initial idle render
renderScene();

// Controls
playBtn.addEventListener("click", startGame);
canvas.addEventListener("pointerdown", flap);
window.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp") {
    e.preventDefault();
    if (!state.running && !overlayScreen.classList.contains("hidden")) {
      startGame();
    } else {
      flap();
    }
  }
});