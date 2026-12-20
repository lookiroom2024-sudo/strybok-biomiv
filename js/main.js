import { GameAudio } from "./audio.js";
import { Input } from "./input.js";
import { Game } from "./game.js";
import { drawFrame } from "./render.js";
import { LEVELS } from "./levels.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const audio = new GameAudio();
const input = new Input();
const game = new Game(audio);

const screens = {
  title: document.getElementById("screen-title"),
  levels: document.getElementById("screen-levels"),
  pause: document.getElementById("screen-pause"),
  clear: document.getElementById("screen-clear"),
  over: document.getElementById("screen-over"),
  win: document.getElementById("screen-win")
};
const hud = document.getElementById("hud");
const touch = document.getElementById("touch");
const card = document.getElementById("title-card");
const toast = document.getElementById("toast");

let cssW = 0, cssH = 0, dpr = 1;
let last = performance.now();
let toastTimer = 0;

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cssW = window.innerWidth;
  cssH = window.innerHeight;
  canvas.width = Math.floor(cssW * dpr);
  canvas.height = Math.floor(cssH * dpr);
  canvas.style.width = cssW + "px";
  canvas.style.height = cssH + "px";
}
window.addEventListener("resize", resize);
resize();

function show(name) {
  Object.values(screens).forEach((el) => el.classList.add("hidden"));
  if (name && screens[name]) screens[name].classList.remove("hidden");
  const playing = game.mode === "play" || game.mode === "card" || game.mode === "paused";
  hud.classList.toggle("hidden", !(game.mode === "play" || game.mode === "card" || game.mode === "paused"));
  const coarse = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 900;
  touch.classList.toggle("hidden", !(coarse && (game.mode === "play" || game.mode === "card")));
  touch.setAttribute("aria-hidden", touch.classList.contains("hidden") ? "true" : "false");
}

function muteLabel() {
  const on = !audio.muted;
  document.getElementById("btn-title-mute").textContent = on ? "Звук: Увімк." : "Звук: Вимк.";
  document.getElementById("btn-mute").textContent = on ? "Звук" : "Без звуку";
  document.getElementById("btn-pause-mute").textContent = on ? "Звук: Увімк." : "Звук: Вимк.";
}

function refreshHud() {
  const hearts = "♥".repeat(Math.max(0, game.lives)) || "—";
  document.getElementById("hud-lives").textContent = hearts;
  document.getElementById("hud-coins").textContent = String(game.coins);
  document.getElementById("hud-score").textContent = String(game.score);
  document.getElementById("hud-level").textContent = String(game.levelIndex + 1);
  const p = game.player;
  const chip = document.getElementById("power-chip");
  const bits = [];
  if (p?.maxJumps > 1) bits.push("Подвійний стрибок");
  if (p?.fire) bits.push("Вогонь");
  if (p?.dashPower) bits.push("Ривок");
  if (p?.star > 0) bits.push("Щит");
  chip.textContent = bits.join(" · ");
  chip.classList.toggle("hidden", bits.length === 0);
  const weaponName = p?.weapon === "rifle" ? "Автомат" : p?.weapon === "pistol" ? "Пістолет" : "—";
  document.getElementById("hud-weapon").textContent = weaponName;
  document.getElementById("hud-ammo").textContent = p?.weapon ? `${p.mag} / ${p.reserve}` : "";
  const reloadBtn = document.querySelector('[data-btn="reload"]');
  if (reloadBtn) {
    const progress = p?.reloadDur > 0 && p.reloadT > 0 ? 1 - p.reloadT / p.reloadDur : 0;
    reloadBtn.style.setProperty("--reload", String(progress));
    reloadBtn.classList.toggle("reloading", progress > 0);
  }
  const bar = document.getElementById("boss-bar");
  if (game.boss?.active && game.boss.alive) {
    bar.classList.remove("hidden");
    document.getElementById("boss-fill").style.width = `${(game.boss.hp / game.boss.maxHp) * 100}%`;
  } else bar.classList.add("hidden");
}

function showToast(text) {
  toast.textContent = text;
  toast.classList.remove("hidden");
  toastTimer = 1.1;
}

function openTitle() {
  game.mode = "menu";
  game.level = null;
  audio.stopMusic();
  card.classList.add("hidden");
  show("title");
  muteLabel();
}

function startLevel(index, keep) {
  audio.unlock();
  game.startLevel(index, keep);
  show(null);
  refreshHud();
}

function buildLevelGrid() {
  const grid = document.getElementById("level-grid");
  grid.innerHTML = "";
  LEVELS.forEach((lv, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `level-card ${lv.biome}`;
    btn.innerHTML = `<strong>${i + 1}. ${lv.name}</strong><span>${lv.subtitle}</span>`;
    btn.addEventListener("click", () => startLevel(i, false));
    grid.appendChild(btn);
  });
}
buildLevelGrid();

document.getElementById("btn-play").addEventListener("click", () => startLevel(0, false));
document.getElementById("btn-levels").addEventListener("click", () => { game.mode = "levels"; show("levels"); });
document.getElementById("btn-levels-back").addEventListener("click", openTitle);
document.getElementById("btn-title-mute").addEventListener("click", () => { audio.unlock(); audio.toggle(); muteLabel(); });
document.getElementById("btn-mute").addEventListener("click", () => { audio.unlock(); audio.toggle(); muteLabel(); });
document.getElementById("btn-pause").addEventListener("click", () => {
  if (game.mode !== "play") return;
  game.mode = "paused";
  show("pause");
});
document.getElementById("btn-resume").addEventListener("click", () => { game.mode = "play"; show(null); });
document.getElementById("btn-restart").addEventListener("click", () => startLevel(game.levelIndex, false));
document.getElementById("btn-pause-mute").addEventListener("click", () => { audio.toggle(); muteLabel(); });
document.getElementById("btn-pause-menu").addEventListener("click", openTitle);
document.getElementById("btn-next").addEventListener("click", () => startLevel(game.levelIndex + 1, true));
document.getElementById("btn-clear-menu").addEventListener("click", openTitle);
document.getElementById("btn-retry").addEventListener("click", () => startLevel(game.levelIndex, false));
document.getElementById("btn-over-menu").addEventListener("click", openTitle);
document.getElementById("btn-win-again").addEventListener("click", () => startLevel(0, false));
document.getElementById("btn-win-menu").addEventListener("click", openTitle);

function unlockAudio() { audio.unlock(); }
["touchstart", "pointerdown", "click", "keydown"].forEach((type) => {
  window.addEventListener(type, unlockAudio, { passive: true });
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) audio.unlock();
});

function handleEvents() {
  for (const ev of game.drainEvents()) {
    if (ev.type === "card") {
      card.classList.remove("hidden");
      document.getElementById("card-kicker").textContent = `Рівень ${ev.payload.id}`;
      document.getElementById("card-title").textContent = ev.payload.name;
      document.getElementById("card-sub").textContent = ev.payload.subtitle;
    }
    if (ev.type === "card-end") card.classList.add("hidden");
    if (ev.type === "hud" || ev.type === "boss") refreshHud();
    if (ev.type === "clear") {
      document.getElementById("clear-biome").textContent = game.level.name;
      document.getElementById("clear-stats").textContent = `Монети: ${game.coins} · Рахунок: ${game.score}`;
      show("clear");
    }
    if (ev.type === "over") {
      document.getElementById("over-stats").textContent = `Рахунок: ${game.score}`;
      show("over");
    }
    if (ev.type === "win") {
      document.getElementById("win-stats").textContent = `Цитадель пала. Рахунок: ${game.score}`;
      show("win");
    }
  }
}

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (input.consumePause() && game.mode === "play") {
    game.mode = "paused";
    show("pause");
  } else if (game.mode === "paused") {
    input.consumePause();
  }
  game.update(dt, input);
  handleEvents();
  if (game.mode === "play" || game.mode === "card") refreshHud();
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) toast.classList.add("hidden");
  }
  drawFrame(ctx, game, cssW, cssH, dpr);
  requestAnimationFrame(frame);
}

openTitle();
requestAnimationFrame(frame);

window.__PLATFORMER__ = {
  game,
  audio,
  input,
  startLevel,
  snapshot: () => game.snapshot(),
  showToast
};

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {}));
}
