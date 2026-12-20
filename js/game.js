import { cloneLevel, LEVELS } from "./levels.js";

const STEP = 1 / 60;
const GRAVITY = 2500;
const JUMP_V = -1040;
const TAP_JUMP = -960;
const DOUBLE_V = -920;
const MAX_FALL = 1200;
const MOVE = 310;
export const MAX_JUMP_H = (JUMP_V * JUMP_V) / (2 * GRAVITY);
const WEAPONS = {
  pistol: { name: "Пістолет", magSize: 12, reserve: 60, cooldown: 0.2, reload: 1.0, speed: 820, kick: 52 },
  rifle: { name: "Автомат", magSize: 30, reserve: 150, cooldown: 0.085, reload: 1.4, speed: 940, kick: 26 }
};

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function circleRect(cx, cy, r, b) {
  const nx = clamp(cx, b.x, b.x + b.w);
  const ny = clamp(cy, b.y, b.y + b.h);
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

export class Game {
  constructor(audio) {
    this.audio = audio;
    this.mode = "menu";
    this.levelIndex = 0;
    this.level = null;
    this.time = 0;
    this.acc = 0;
    this.hitStop = 0;
    this.trauma = 0;
    this.flash = 0;
    this.camera = { x: 0, y: 80 };
    this.view = { w: 960, h: 640 };
    this.particles = [];
    this.gibs = [];
    this.decals = [];
    this.fx = [];
    this.floaters = [];
    this.fireballs = [];
    this.bullets = [];
    this.shells = [];
    this.shots = [];
    this.meteors = [];
    this.warnings = [];
    this.loadout = { weapon: null, mag: 0, reserve: 0, magSize: 0 };
    this.player = null;
    this.enemies = [];
    this.boss = null;
    this.score = 0;
    this.coins = 0;
    this.lives = 3;
    this.checkpoint = null;
    this.cardTimer = 0;
    this.respawnTimer = 0;
    this.won = false;
    this.events = [];
    this.menuCam = 0;
    this.renderAlpha = 1;
    this.coinCombo = 0;
    this.lastCoinAt = 0;
  }

  emit(type, payload) { this.events.push({ type, payload }); }
  drainEvents() { const e = this.events; this.events = []; return e; }

  startLevel(index, keepScore) {
    this.levelIndex = index;
    this.level = cloneLevel(index);
    this.mode = "card";
    this.cardTimer = 2.1;
    this.time = 0;
    this.hitStop = 0;
    this.trauma = 0;
    this.particles = [];
    this.gibs = [];
    this.decals = [];
    this.fx = [];
    this.floaters = [];
    this.fireballs = [];
    this.bullets = [];
    this.shells = [];
    this.shots = [];
    this.meteors = [];
    this.warnings = [];
    this.respawnTimer = 0;
    this.won = false;
    if (!keepScore) {
      this.score = 0;
      this.coins = 0;
      this.lives = 3;
      this.loadout = { weapon: null, mag: 0, reserve: 0, magSize: 0 };
    }
    this.checkpoint = { x: this.level.spawn.x, y: this.level.spawn.y };
    this.spawnPlayer();
    this.enemies = this.level.enemies.map((e, i) => this.makeEnemy(e, i));
    this.boss = this.level.boss ? this.makeBoss(this.level.boss) : null;
    this.camera.x = 0;
    this.camera.y = 96;
    this.player.invuln = 0.35;
    this.audio.startMusic(this.level.biome);
    this.emit("card", this.level);
    this.emit("hud");
  }

  spawnPlayer() {
    const s = this.checkpoint || this.level.spawn;
    this.player = {
      x: s.x, y: s.y, w: 26, h: 44,
      prevX: s.x, prevY: s.y,
      vx: 0, vy: 0, facing: 1,
      onGround: false, coyote: 0, jumpBuf: 0,
      jumps: 0, maxJumps: 1,
      fire: false, dashPower: false, star: 0,
      dash: 0, dashCd: 0, fireCd: 0,
      invuln: 0.2, hurt: 0,
      squash: 1, stretch: 1,
      run: 0, anim: 0, alive: true, deadTimer: 0,
      onIce: false, riding: null,
      prevBottom: s.y + 44,
      weapon: this.loadout.weapon,
      mag: this.loadout.mag,
      reserve: this.loadout.reserve,
      magSize: this.loadout.magSize,
      reloadT: 0, reloadDur: 0, shootCd: 0, muzzle: 0, recoil: 0
    };
  }

  syncLoadout() {
    const p = this.player;
    if (!p) return;
    this.loadout = { weapon: p.weapon, mag: p.mag, reserve: p.reserve, magSize: p.magSize };
  }

  makeEnemy(e, i) {
    const flyer = e.type === "bat" || e.type === "wisp" || e.type === "flyer";
    const shooter = e.type === "shooter";
    const frog = e.type === "frog";
    const late = this.levelIndex >= 2;
    return {
      id: i, type: e.type, x: e.x, y: e.y, origin: e.origin, range: e.range,
      w: flyer ? 40 : shooter ? 30 : frog ? 38 : 36,
      h: flyer ? 28 : shooter ? 46 : frog ? 30 : 34,
      vx: flyer ? 50 : shooter ? 28 : frog ? 22 : 46, vy: 0, dir: 1,
      prevX: e.x, prevY: e.y,
      baseY: e.y, phase: Math.random() * 6, hop: 0,
      alive: true, grounded: !flyer, anim: Math.random() * 6,
      hp: shooter ? (late ? 3 : 2) : frog ? 2 : 1,
      maxHp: shooter ? (late ? 3 : 2) : frog ? 2 : 1,
      aim: 0, cool: 0.8 + (i % 5) * 0.18, hurt: 0,
      shotCd: late ? 1.45 : 2.1
    };
  }

  makeBoss(b) {
    return {
      ...b, vx: 0, vy: 0, dir: -1, alive: true,
      prevX: b.x, prevY: b.y,
      state: "idle", timer: 1.2, vulnerable: false,
      hurtFlash: 0, anim: 0, active: false
    };
  }

  setView(w, h) { this.view.w = w; this.view.h = h; }

  update(dt, input) {
    this.menuCam += dt * 28;
    if (this.mode === "menu" || this.mode === "levels") {
      this.time += dt;
      this.updateParticles(dt);
      return;
    }
    if (this.mode === "paused" || this.mode === "clear" || this.mode === "over" || this.mode === "win") {
      this.updateParticles(dt * 0.35);
      return;
    }
    if (this.mode === "card") {
      this.cardTimer -= dt;
      this.time += dt;
      if (this.cardTimer <= 0) {
        this.mode = "play";
        this.emit("card-end");
      }
      return;
    }
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      this.trauma = Math.max(0, this.trauma - dt * 1.6);
      return;
    }

    this.acc += dt;
    let steps = 0;
    while (this.acc >= STEP && steps < 4) {
      this.capturePrev();
      this.simulate(STEP, input);
      this.acc -= STEP;
      steps++;
    }
    if (steps === 4) this.acc = 0;
    this.renderAlpha = clamp(this.acc / STEP, 0, 1);
  }

  capturePrev() {
    if (this.player) {
      this.player.prevX = this.player.x;
      this.player.prevY = this.player.y;
    }
    for (const e of this.enemies) {
      e.prevX = e.x;
      e.prevY = e.y;
    }
    if (this.boss) {
      this.boss.prevX = this.boss.x;
      this.boss.prevY = this.boss.y;
    }
    this.camera.prevX = this.camera.x;
    this.camera.prevY = this.camera.y;
  }

  simulate(dt, input) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt * 3);
    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    this.updatePlatforms(dt);
    this.updateIcicles(dt);
    this.updateSaws(dt);
    this.updateSkyHazards(dt);
    this.updateGeysers(dt);

    if (this.respawnTimer > 0) {
      this.respawnTimer -= dt;
      this.updateGibs(dt);
      this.updateParticles(dt);
      this.updateFloaters(dt);
      if (this.respawnTimer <= 0) {
        if (this.lives <= 0) {
          this.mode = "over";
          this.audio.stopMusic();
          this.emit("over");
        } else {
          this.spawnPlayer();
          this.fx = this.fx.filter((bit) => bit.life > 0.05);
        }
      }
      this.updateCamera(dt);
      return;
    }

    if (this.player?.alive) this.updatePlayer(dt, input);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateFireballs(dt);
    this.updateBullets(dt);
    this.updateShots(dt);
    this.updateShells(dt);
    this.updatePickups(dt);
    this.updateHazards();
    this.updateGibs(dt);
    this.updateParticles(dt);
    this.updateFloaters(dt);
    this.updateCamera(dt);
    this.checkGoal();
  }

  updatePlatforms(dt) {
    for (const p of this.level.platforms) {
      p.dx = 0; p.dy = 0;
      if (p.crumble) {
        if (p.gone) {
          p.respawn = (p.respawn || 0) - dt;
          p.drop = (p.drop || 0) + 420 * dt;
          if (p.respawn <= 0) { p.gone = false; p.shake = 0; p.drop = 0; }
          continue;
        }
        if (p.shake > 0) {
          p.shake -= dt;
          if (p.shake <= 0) {
            p.gone = true;
            p.respawn = 3;
            p.drop = 0;
            this.audio.crumble();
          }
        }
      }
      if (!p.move || p.gone) continue;
      const prevX = p.x, prevY = p.y;
      const wave = Math.sin(this.time * p.move.speed);
      if (p.move.axis === "x") p.x = p.move.base + wave * p.move.amp;
      else p.y = p.move.base + wave * p.move.amp;
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
    }
    for (const b of this.level.blocks) b.bump = Math.max(0, b.bump - dt * 6);
    for (const s of this.level.springs) s.cool = Math.max(0, s.cool - dt);
  }

  updateSaws(dt) {
    for (const s of this.level.saws) s.spin += dt * 10;
  }

  updateIcicles(dt) {
    const p = this.player;
    for (const ic of this.level.icicles) {
      if (ic.fallen) {
        ic.vy = (ic.vy || 0) + 1800 * dt;
        ic.y += ic.vy * dt;
        if (p?.alive && p.invuln <= 0 && p.star <= 0 && circleRect(ic.x, ic.y, 10, p)) this.hurtPlayer(ic.x);
        let hitFloor = ic.y > 760;
        for (const s of this.level.platforms) {
          if (s.gone) continue;
          if (ic.x > s.x && ic.x < s.x + s.w && ic.y > s.y && ic.y < s.y + 16) hitFloor = true;
        }
        if (hitFloor) {
          ic.gone = true;
          this.audio.iceCrack();
          this.burst(ic.x, ic.y, 10, "#e8f7ff", 120);
        }
        continue;
      }
      ic.shake = 0;
      if (p?.alive && Math.abs(p.x + p.w / 2 - ic.x) < 42 && p.y > ic.hang) {
        if (!ic.warn) this.audio.iceCrack();
        ic.warn = (ic.warn || 0) + dt;
        ic.shake = 1;
        if (ic.warn > 0.6) {
          ic.fallen = true;
          ic.y = ic.hang;
          ic.vy = 40;
        }
      } else ic.warn = 0;
    }
    this.level.icicles = this.level.icicles.filter((ic) => !ic.gone);
  }

  updatePlayer(dt, input) {
    const p = this.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.hurt = Math.max(0, p.hurt - dt);
    p.star = Math.max(0, p.star - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.dash = Math.max(0, p.dash - dt);
    p.coyote = p.onGround ? 0.12 : Math.max(0, p.coyote - dt);
    p.jumpBuf = Math.max(0, p.jumpBuf - dt);
    if (input.consumeJump()) p.jumpBuf = 0.16;
    p.anim += dt * (p.onGround ? 7.2 + Math.abs(p.vx) * 0.018 : 5.4);
    this.updateWeapon(dt, input);

    const axis = input.axis();
    if (axis) p.facing = axis;
    const ice = p.onIce;
    const max = p.star > 0 ? MOVE * 1.25 : MOVE;
    if (p.dash <= 0) {
      const target = axis * max;
      const rate = axis
        ? (p.onGround ? (ice ? 8.5 : 18) : 11)
        : (p.onGround ? (ice ? 3.2 : 20) : 5);
      p.vx = lerp(p.vx, target, 1 - Math.exp(-rate * dt));
      if (!axis && Math.abs(p.vx) < (ice ? 3 : 8)) p.vx = 0;
    }
    if (p.onGround && this.level.gusts) {
      for (const g of this.level.gusts) {
        if (p.x > g.x && p.x < g.x + g.w) p.vx += g.force * dt;
      }
    }

    const grounded = p.onGround || p.coyote > 0;
    if (p.jumpBuf > 0 && (grounded || p.jumps < p.maxJumps)) {
      const air = !grounded;
      p.vy = air ? DOUBLE_V : JUMP_V;
      p.onGround = false;
      p.coyote = 0;
      p.jumpBuf = 0;
      p.jumps = air ? p.jumps + 1 : 1;
      p.riding = null;
      p.stretch = 1.18;
      p.squash = 0.86;
      this.burst(p.x + p.w / 2, p.y + p.h, 8, "#fff6", 80);
      if (air) this.audio.doubleJump(); else this.audio.jump();
    }
    if (!input.jumpHeld() && p.vy < TAP_JUMP) p.vy = TAP_JUMP;

    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);
    p.prevBottom = p.y + p.h;
    p.prevVy = p.vy;
    p.riding = null;
    this.moveActor(p, dt, true);
    this.headBumpBlocks(p);

    if (p.riding) {
      p.x += p.riding.dx || 0;
      p.y += p.riding.dy || 0;
    }

    const landed = p.onGround;
    p.onGround = false;
    p.onIce = false;
    this.landCheck(p);
    if (!p.onGround && landed && p.vy >= 0) this.landCheck(p);

    if (p.onGround) {
      p.jumps = 0;
      p.coyote = 0.12;
      if (p.vy >= 0 && p.prevBottom < p.y + p.h - 8) {
        p.squash = 0.72;
        p.stretch = 1.22;
        this.burst(p.x + p.w / 2, p.y + p.h, 7, "#e8d7b0", 70);
      }
    }
    p.squash = lerp(p.squash, 1, 1 - Math.pow(0.001, dt));
    p.stretch = lerp(p.stretch, 1, 1 - Math.pow(0.001, dt));
    p.run += Math.abs(p.vx) * dt * 0.045;
    if (p.onGround && Math.abs(p.vx) > 80 && Math.random() < 0.3) {
      this.particles.push({
        x: p.x + p.w / 2, y: p.y + p.h, vx: -p.facing * 30, vy: -20,
        life: 0.28, max: 0.28, size: 3, color: "rgba(255,255,255,0.45)", g: 0
      });
    }
    if (p.y > this.level.killY) this.killPlayer("fall");
  }

  updateWeapon(dt, input) {
    const p = this.player;
    p.shootCd = Math.max(0, p.shootCd - dt);
    p.muzzle = Math.max(0, p.muzzle - dt);
    p.recoil = Math.max(0, p.recoil - dt);
    const reloadPressed = input.consumeReload();
    const shootPressed = input.consumeAction();
    if (p.reloadT > 0) {
      p.reloadT -= dt;
      if (p.reloadT <= 0) this.finishReload();
      return;
    }
    if (reloadPressed) this.startReload();
    if (p.reloadT > 0) return;
    if (!p.weapon) {
      if (shootPressed) this.audio.empty();
      return;
    }
    const rifle = p.weapon === "rifle";
    const wantsShot = rifle ? input.actionHeld() : shootPressed;
    if (!wantsShot) return;
    if (p.mag <= 0) {
      if (p.reserve > 0) this.startReload();
      else if (shootPressed) this.audio.empty();
      return;
    }
    if (p.shootCd > 0) return;
    this.fireWeapon();
  }

  startReload() {
    const p = this.player;
    if (!p?.weapon || p.reloadT > 0) return;
    if (p.mag >= p.magSize || p.reserve <= 0) return;
    const spec = WEAPONS[p.weapon];
    p.reloadDur = spec.reload;
    p.reloadT = spec.reload;
    this.audio.reload(p.weapon);
    this.emit("hud");
  }

  finishReload() {
    const p = this.player;
    if (!p?.weapon) return;
    const need = p.magSize - p.mag;
    const take = Math.min(need, p.reserve);
    p.mag += take;
    p.reserve -= take;
    p.reloadT = 0;
    p.reloadDur = 0;
    this.audio.reloadDone(p.weapon);
    this.syncLoadout();
    this.emit("hud");
  }

  fireWeapon() {
    const p = this.player;
    const spec = WEAPONS[p.weapon];
    if (!spec) return;
    p.mag -= 1;
    p.shootCd = spec.cooldown;
    p.muzzle = 0.07;
    p.recoil = p.weapon === "rifle" ? 0.07 : 0.11;
    p.vx -= p.facing * spec.kick;
    const muzzleX = p.x + (p.facing > 0 ? p.w + 16 : -16);
    const muzzleY = p.y + 18 - p.recoil * 8;
    this.bullets.push({
      x: muzzleX, y: muzzleY, w: p.weapon === "rifle" ? 18 : 13, h: 3,
      prevX: muzzleX, prevY: muzzleY,
      vx: p.facing * spec.speed,
      vy: (Math.random() - 0.5) * (p.weapon === "rifle" ? 26 : 6),
      life: 0.72, facing: p.facing, rifle: p.weapon === "rifle"
    });
    this.shells.push({
      x: p.x + p.w / 2 - p.facing * 4,
      y: p.y + 16,
      vx: -p.facing * (90 + Math.random() * 70),
      vy: -180 - Math.random() * 70,
      rot: Math.random() * 3,
      vr: (Math.random() - 0.5) * 20,
      life: 1.7
    });
    this.trauma = Math.min(1.1, this.trauma + (p.weapon === "rifle" ? 0.07 : 0.13));
    this.burst(muzzleX, muzzleY, 5, "#ffe08a", 70);
    if (p.weapon === "rifle") this.audio.rifle(); else this.audio.pistol();
    this.syncLoadout();
    this.emit("hud");
    if (p.mag <= 0 && p.reserve > 0) this.startReload();
  }

  equipWeapon(type) {
    const spec = WEAPONS[type];
    const p = this.player;
    if (!spec || !p) return;
    p.weapon = type;
    p.magSize = spec.magSize;
    p.mag = spec.magSize;
    p.reserve = spec.reserve;
    p.reloadT = 0;
    p.reloadDur = 0;
    this.syncLoadout();
    this.toastAt(p.x, p.y, spec.name + "!");
    this.audio.pickupGun();
    this.emit("hud");
  }

  addAmmo() {
    const p = this.player;
    if (!p) return;
    if (!p.weapon) {
      this.equipWeapon("pistol");
      p.reserve = 24;
      this.syncLoadout();
      return;
    }
    const cap = WEAPONS[p.weapon].reserve;
    const add = p.weapon === "rifle" ? 60 : 24;
    p.reserve = Math.min(cap, p.reserve + add);
    this.syncLoadout();
    this.toastAt(p.x, p.y, "Набої +" + add);
    this.audio.pickupGun();
    this.emit("hud");
  }

  moveActor(a, dt, isPlayer) {
    a.x += a.vx * dt;
    this.resolveSolid(a, "x", isPlayer);
    a.y += a.vy * dt;
    this.resolveSolid(a, "y", isPlayer);
  }

  solids() {
    const list = [];
    for (const p of this.level.platforms) if (p.solid && !p.gone) list.push(p);
    for (const b of this.level.blocks) list.push(b);
    return list;
  }

  resolveSolid(a, axis, isPlayer) {
    for (const s of this.solids()) {
      if (!aabb(a, s)) continue;
      if (axis === "x") {
        if (a.vx > 0) a.x = s.x - a.w;
        else if (a.vx < 0) a.x = s.x + s.w;
        a.vx = 0;
      } else {
        if (a.vy > 0) {
          a.y = s.y - a.h;
          a.vy = 0;
          if (isPlayer) a.onGround = true;
        } else if (a.vy < 0) {
          a.y = s.y + s.h;
          a.vy = 0;
          if (isPlayer && s.reward !== undefined) this.bumpBlock(s);
        }
      }
    }
    if (axis === "y" && a.vy >= 0) {
      for (const s of this.level.platforms) {
        if (!s.oneWay || s.gone) continue;
        const feet = a.y + a.h;
        const crossed = a.prevBottom <= s.y + 10 && feet >= s.y - 2;
        const overlap = a.x + a.w > s.x + 1 && a.x < s.x + s.w - 1;
        if (overlap && crossed) {
          a.y = s.y - a.h;
          a.vy = 0;
          if (isPlayer) {
            a.onGround = true;
            a.riding = s;
            a.onIce = s.type === "ice";
          }
        }
      }
    }
  }

  landCheck(p) {
    const feet = p.y + p.h;
    const stands = [...this.level.platforms, ...this.level.blocks];
    for (const s of stands) {
      const overlap = p.x + p.w > s.x + 1 && p.x < s.x + s.w - 1;
      if (!overlap || s.gone) continue;
      if (Math.abs(feet - s.y) <= 3.5 && p.vy >= -20) {
        p.y = s.y - p.h;
        if (p.vy > 0) p.vy = 0;
        p.onGround = true;
        p.onIce = s.type === "ice";
        if (s.oneWay || s.move) p.riding = s;
        if (s.crumble && !s.gone && !(s.shake > 0)) s.shake = 0.6;
      }
    }
    for (const sp of this.level.springs) {
      if (p.onGround && aabb(p, { x: sp.x, y: sp.y, w: sp.w, h: sp.h + 6 }) && sp.cool <= 0) {
        p.vy = -1180;
        p.onGround = false;
        p.stretch = 1.3;
        sp.cool = 0.3;
        this.audio.spring();
        this.burst(sp.x + 16, sp.y, 10, "#ffe08a", 140);
      }
    }
  }

  headBumpBlocks(p) {
    if (!(p.vy < 0 || p.prevVy < 0)) return;
    const forgive = 8;
    for (const b of this.level.blocks) {
      const bottom = b.y + b.h - (b.bump || 0) * 10;
      const left = Math.min(p.x, p.prevX ?? p.x);
      const right = Math.max(p.x + p.w, (p.prevX ?? p.x) + p.w);
      const overlap = right > b.x - forgive && left < b.x + b.w + forgive;
      if (!overlap) continue;
      const prevHead = p.prevY ?? p.y;
      const crossed = prevHead >= bottom - 4 && p.y <= bottom + 10;
      const touching = p.y <= bottom + 6 && p.y + 16 >= bottom;
      if (!crossed && !touching) continue;
      if (p.y > bottom + 8) continue;
      this.bumpBlock(b);
      if (p.y < bottom) p.y = bottom;
      if (p.vy < 0) p.vy = 40;
      p.prevVy = 0;
    }
  }

  bumpBlock(b) {
    if (b.used) { this.audio.bump(); return; }
    b.used = true;
    b.bump = 1;
    this.audio.bump();
    this.trauma = Math.min(1, this.trauma + 0.12);
    const cx = b.x + b.w / 2, cy = b.y;
    if (b.reward === "coin") this.gainCoin(cx, cy - 10);
    else if (b.reward === "heart") {
      this.lives = Math.min(5, this.lives + 1);
      this.toastAt(cx, cy, "Серце!");
      this.audio.power();
    } else if (b.reward === "double") {
      this.player.maxJumps = 2;
      this.toastAt(cx, cy, "Подвійний стрибок!");
      this.audio.power();
    } else if (b.reward === "fire") {
      this.player.fire = true;
      this.toastAt(cx, cy, "Вогняна сила!");
      this.audio.power();
    } else if (b.reward === "dash") {
      this.player.dashPower = true;
      this.toastAt(cx, cy, "Ривок!");
      this.audio.power();
    } else if (b.reward === "star") {
      this.player.star = 8;
      this.toastAt(cx, cy, "Зоряний щит!");
      this.audio.power();
    }
    this.emit("hud");
    this.burst(cx, cy, 12, "#ffe08a", 120);
  }

  gainCoin(x, y) {
    this.coins++;
    this.score += 10;
    const now = performance.now();
    this.coinCombo = now - this.lastCoinAt < 480 ? this.coinCombo + 1 : 0;
    this.lastCoinAt = now;
    this.audio.coin(this.coinCombo);
    this.toastAt(x, y, "+10");
    this.burst(x, y, 8, "#ffe08a", 90);
    this.emit("hud");
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.anim += dt * 8;
      const flyer = e.type === "bat" || e.type === "wisp" || e.type === "flyer";
      if (flyer) {
        e.x += e.dir * e.vx * dt;
        if (e.x < e.origin - e.range || e.x > e.origin + e.range) e.dir *= -1;
        e.y = e.baseY + Math.sin(this.time * 2.4 + e.phase) * 26;
      } else {
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * dt);
        if (e.type === "hopper") {
          e.hop -= dt;
          if (e.grounded && e.hop <= 0) {
            e.vy = -520;
            e.hop = 0.9 + Math.random() * 0.5;
            e.grounded = false;
          }
        }
        e.x += e.dir * e.vx * dt;
        e.y += e.vy * dt;
        e.grounded = false;
        for (const s of this.level.platforms) {
          if (s.gone || !aabb(e, s)) continue;
          if (e.vy >= 0 && e.y + e.h - e.vy * dt <= s.y + 10) {
            e.y = s.y - e.h;
            e.vy = 0;
            e.grounded = true;
          }
        }
        if (e.x < e.origin - e.range || e.x > e.origin + e.range) e.dir *= -1;
        if (e.y > this.level.killY) e.alive = false;
      }
      e.hurt = Math.max(0, (e.hurt || 0) - dt);
      if (e.alive && (e.type === "shooter" || e.type === "frog")) this.updateRangedEnemy(e, dt);
      if (!p?.alive) continue;
      if (!aabb(p, e)) continue;
      if (p.star > 0 || p.dash > 0) {
        this.killEnemy(e, "dash");
        continue;
      }
      const stomp = p.vy > 80 && p.prevBottom <= e.y + 12;
      if (stomp) {
        this.killEnemy(e, "stomp");
        p.vy = -560;
        p.y = e.y - p.h;
      } else if (p.invuln <= 0) this.hurtPlayer(e.x);
    }
  }

  updateRangedEnemy(e, dt) {
    const p = this.player;
    e.cool = Math.max(0, (e.cool || 0) - dt);
    if (!p?.alive) { e.aim = 0; return; }
    const dx = (p.x + p.w / 2) - (e.x + e.w / 2);
    const dist = Math.abs(dx);
    const onScreen = e.x + e.w > this.camera.x - 30 && e.x < this.camera.x + this.view.w + 30;
    const frog = e.type === "frog";
    const minR = frog ? 70 : 120;
    const maxR = frog ? 360 : 440;
    if (!onScreen || dist < minR || dist > maxR) {
      e.aim = 0;
      return;
    }
    e.dir = dx < 0 ? -1 : 1;
    if (e.aim > 0) {
      e.aim -= dt;
      if (e.aim <= 0) this.fireEnemyShot(e);
      return;
    }
    if (e.cool <= 0) {
      e.aim = frog ? 0.5 : 0.62;
      e.cool = e.shotCd || 2.1;
      this.audio.charge();
    }
  }

  fireEnemyShot(e) {
    const frog = e.type === "frog";
    const x = e.x + e.w / 2 + e.dir * (frog ? 16 : 22);
    const y = e.y + (frog ? 12 : 16);
    this.shots.push({
      x, y, r: frog ? 7 : 4,
      vx: e.dir * (frog ? 190 : 250),
      vy: frog ? -150 : 0,
      g: frog ? 520 : 0,
      life: 2.4,
      kind: frog ? "slime" : "bullet"
    });
    if (frog) this.audio.spit(); else this.audio.enemyShot();
  }

  damageEnemy(e, amount, how) {
    if (!e.alive) return;
    if ((e.maxHp || 1) <= 1 || how === "stomp" || how === "dash" || how === "hazard") {
      this.killEnemy(e, how);
      return;
    }
    e.hp -= amount;
    e.hurt = 0.12;
    this.audio.splat();
    if (e.hp <= 0) this.killEnemy(e, how);
  }

  killEnemy(e, how) {
    if (!e.alive) return;
    e.alive = false;
    if ((e.type === "shooter" || e.type === "frog") && Math.random() < 0.4) {
      this.level.ammo.push({ x: e.x + e.w / 2, y: e.y, taken: false, bob: 0 });
    }
    const gained = how === "hazard" ? 0 : how === "stomp" ? 100 : 150;
    this.score += gained;
    if (gained) this.toastAt(e.x, e.y, "+" + gained);
    this.shatter(e.x + e.w / 2, e.y + e.h / 2, e.type, how === "stomp" ? 1 : 1.15);
    const near = !this.player || Math.abs((e.x + e.w / 2) - (this.player.x + this.player.w / 2)) < this.view.w * 0.7;
    if (near) {
      this.hitStop = 0.042;
      this.trauma = Math.min(1.2, this.trauma + 0.55);
      this.flash = 0.18;
      if (how === "stomp") this.audio.stomp();
      else this.audio.splat();
      this.audio.crunch();
    }
    this.emit("hud");
  }

  updateBoss(dt) {
    const b = this.boss;
    const p = this.player;
    if (!b || !b.alive || !p) return;
    b.anim += dt * 6;
    b.hurtFlash = Math.max(0, b.hurtFlash - dt);
    if (!b.active && p.x > (this.level.arena?.x || 6200)) {
      b.active = true;
      this.emit("boss", true);
    }
    if (!b.active) return;
    b.timer -= dt;
    const floor = 560;
    if (b.state === "idle") {
      b.vulnerable = false;
      b.x += b.dir * 40 * dt;
      if (b.x < 6500 || b.x > 7600) b.dir *= -1;
      if (b.timer <= 0) {
        const roll = Math.random();
        b.state = roll < 0.45 ? "slamTell" : roll < 0.75 ? "shotTell" : "chargeTell";
        b.timer = 0.7;
      }
    } else if (b.state === "slamTell") {
      if (b.timer <= 0) {
        b.state = "slam";
        b.timer = 0.35;
        b.vy = -200;
        this.trauma = Math.min(1.2, this.trauma + 0.7);
        this.audio.crunch();
        this.shock = { x: b.x + b.w / 2, life: 0.45 };
      }
    } else if (b.state === "slam") {
      b.y = Math.min(floor - b.h, b.y + 900 * dt);
      if (this.shock) {
        this.shock.life -= dt;
        const wave = (0.45 - this.shock.life) * 520;
        if (p.alive && p.onGround && Math.abs((p.x + p.w / 2) - this.shock.x) < wave && Math.abs((p.x + p.w / 2) - this.shock.x) > wave - 36) {
          if (p.invuln <= 0) this.hurtPlayer(b.x);
        }
        if (this.shock.life <= 0) this.shock = null;
      }
      if (b.timer <= 0) { b.state = "recover"; b.timer = 1.35; b.vulnerable = true; b.y = floor - b.h; }
    } else if (b.state === "shotTell") {
      if (b.timer <= 0) {
        b.state = "recover";
        b.timer = 1.1;
        b.vulnerable = true;
        for (let i = -1; i <= 1; i++) {
          this.fireballs.push({
            x: b.x + b.w / 2, y: b.y + 40, w: 16, h: 16,
            vx: (p.x - b.x) * 0.7, vy: -80 + i * 70, life: 2.2, hostile: true
          });
        }
        this.audio.fire();
      }
    } else if (b.state === "chargeTell") {
      b.dir = p.x < b.x ? -1 : 1;
      if (b.timer <= 0) { b.state = "charge"; b.timer = 0.7; }
    } else if (b.state === "charge") {
      b.x += b.dir * 420 * dt;
      b.x = clamp(b.x, 6400, 7800);
      if (b.timer <= 0) { b.state = "recover"; b.timer = 1.2; b.vulnerable = true; }
    } else if (b.state === "recover") {
      b.vulnerable = true;
      if (b.timer <= 0) { b.state = "idle"; b.timer = 0.9; b.vulnerable = false; }
    }
    b.y = Math.min(b.y, floor - b.h);

    if (p.alive && aabb(p, b)) {
      const stomp = b.vulnerable && p.vy > 60 && p.prevBottom <= b.y + 18;
      if (stomp) this.damageBoss();
      else if (p.invuln <= 0 && p.star <= 0) this.hurtPlayer(b.x);
    }
    if (p.alive && p.fire) {
      for (const f of this.fireballs) {
        if (!f.hostile && aabb(f, b) && b.vulnerable) {
          f.life = 0;
          this.damageBoss();
        }
      }
    }
    for (const shot of this.bullets) {
      if (shot.life > 0 && aabb(shot, b)) {
        shot.life = 0;
        const was = b.vulnerable;
        b.vulnerable = true;
        this.damageBoss();
        if (b.alive) b.vulnerable = was;
      }
    }
  }

  damageBoss() {
    const b = this.boss;
    if (!b.vulnerable || b.hurtFlash > 0) return;
    b.hp--;
    b.hurtFlash = 0.4;
    b.vulnerable = false;
    b.state = "idle";
    b.timer = 0.8;
    this.player.vy = -620;
    this.hitStop = 0.05;
    this.trauma = 0.9;
    this.flash = 0.25;
    this.audio.bossHit();
    this.burst(b.x + b.w / 2, b.y + 30, 8, "#ffb703", 140);
    this.burst(b.x + b.w / 2, b.y + 30, 5, "#fff1b0", 90);
    this.score += 500;
    this.toastAt(b.x, b.y, "Удар!");
    this.emit("hud");
    this.emit("boss", true);
    if (b.hp <= 0) {
      b.alive = false;
      this.shatter(b.x + b.w / 2, b.y + b.h / 2, "boss", 2.2);
      this.fireworks();
      this.audio.fanfare();
      this.mode = "win";
      this.audio.stopMusic();
      this.emit("win");
    }
  }

  updateFireballs(dt) {
    for (const f of this.fireballs) {
      f.life -= dt;
      f.vy += 900 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      for (const s of this.level.platforms) {
        if (s.solid && aabb(f, s) && f.vy > 0) { f.vy = -220; f.y = s.y - f.h; }
      }
      if (f.hostile && this.player?.alive && aabb(f, this.player) && this.player.invuln <= 0) {
        f.life = 0;
        this.hurtPlayer(f.x);
      }
      if (!f.hostile) {
        for (const e of this.enemies) {
          if (e.alive && aabb(f, e)) { f.life = 0; this.killEnemy(e, "fire"); }
        }
      }
      this.particles.push({ x: f.x + 6, y: f.y + 6, vx: 0, vy: -10, life: 0.2, max: 0.2, size: 4, color: f.hostile ? "#ff6b4a" : "#ffd56a", g: 0 });
    }
    this.fireballs = this.fireballs.filter((f) => f.life > 0 && f.y < 820);
  }

  updateBullets(dt) {
    for (const b of this.bullets) {
      b.life -= dt;
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const box = { x: b.x, y: b.y - 2, w: b.w, h: 5 };
      for (const s of this.solids()) {
        if (aabb(box, s)) { b.life = 0; this.burst(b.x, b.y, 4, "#ffe7a8", 50); }
      }
      for (const e of this.enemies) {
        if (e.alive && aabb(box, e)) {
          b.life = 0;
          this.damageEnemy(e, 1, "shot");
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0 && b.x > -40 && b.x < (this.level?.width || 8000) + 40);
  }

  updateShots(dt) {
    const p = this.player;
    for (const s of this.shots) {
      s.life -= dt;
      s.vy += (s.g || 0) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 };
      for (const solid of this.solids()) {
        if (aabb(box, solid)) s.life = 0;
      }
      if (p?.alive && aabb(box, p) && p.invuln <= 0 && p.star <= 0) {
        s.life = 0;
        this.hurtPlayer(s.x);
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0 && s.y < 860 && s.x > -40);
  }

  updateSkyHazards(dt) {
    const zones = this.level.meteorZones || [];
    const p = this.player;
    for (const z of zones) {
      z.cool = (z.cool ?? 1.2) - dt;
      if (z.cool > 0 || !p?.alive) continue;
      const near = p.x + p.w > z.x - 80 && p.x < z.x + z.w + 80;
      if (!near) continue;
      z.cool = z.fire ? 1.7 : 2.1;
      const x = z.x + 30 + Math.random() * Math.max(20, z.w - 60);
      this.warnings.push({ x, life: 0.75, fire: !!z.fire });
    }
    for (const w of this.warnings) {
      w.life -= dt;
      if (w.life <= 0 && !w.spawned) {
        w.spawned = true;
        this.meteors.push({
          x: w.x, y: this.camera.y - 20, vy: 40, r: w.fire ? 9 : 11,
          fire: w.fire, life: 3
        });
        this.audio.meteor();
      }
    }
    this.warnings = this.warnings.filter((w) => w.life > -0.05);
    for (const m of this.meteors) {
      m.life -= dt;
      m.vy += 980 * dt;
      m.y += m.vy * dt;
      if (p?.alive && circleRect(m.x, m.y, m.r, p) && p.invuln <= 0 && p.star <= 0) {
        m.life = 0;
        this.hurtPlayer(m.x);
      }
      for (const s of this.level.platforms) {
        if (s.gone) continue;
        if (m.x > s.x && m.x < s.x + s.w && m.y > s.y && m.y < s.y + 14) {
          m.life = 0;
          this.burst(m.x, s.y, 8, m.fire ? "#ff8a3a" : "#d7c4ff", 110);
        }
      }
    }
    this.meteors = this.meteors.filter((m) => m.life > 0 && m.y < 840);
  }

  updateGeysers(dt) {
    for (const g of this.level.geysers || []) {
      g.t = (g.t || Math.random()) + dt;
      const cycle = 2.6;
      const phase = g.t % cycle;
      g.bubble = phase < 0.7;
      if (phase >= 0.7 && !g.fired) {
        g.fired = true;
        this.fireballs.push({
          x: g.x, y: 690, w: 16, h: 16,
          vx: (Math.random() - 0.5) * 40, vy: -620, life: 1.6, hostile: true
        });
        this.audio.fire();
      }
      if (phase < 0.2) g.fired = false;
    }
  }

  updateShells(dt) {
    for (const s of this.shells) {
      s.life -= dt;
      s.vy += 1800 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vr * dt;
      for (const plat of this.level.platforms) {
        if (s.vy > 0 && s.x > plat.x && s.x < plat.x + plat.w && s.y > plat.y && s.y < plat.y + 14) {
          s.y = plat.y;
          s.vy *= -0.42;
          s.vx *= 0.72;
          s.vr *= 0.6;
        }
      }
    }
    this.shells = this.shells.filter((s) => s.life > 0 && s.y < 860);
  }

  updatePickups(dt) {
    const p = this.player;
    if (!p?.alive) return;
    for (const gun of this.level.weapons || []) {
      if (gun.taken) continue;
      gun.bob += dt * 3.2;
      if (aabb(p, { x: gun.x - 16, y: gun.y - 16, w: 32, h: 32 })) {
        gun.taken = true;
        this.equipWeapon(gun.type);
      }
    }
    for (const crate of this.level.ammo || []) {
      if (crate.taken) {
        if (crate.respawn) {
          crate.timer = (crate.timer || 0) - dt;
          if (crate.timer <= 0) crate.taken = false;
        }
        continue;
      }
      crate.bob += dt * 3;
      if (aabb(p, { x: crate.x - 14, y: crate.y - 14, w: 28, h: 28 })) {
        crate.taken = true;
        if (this.level.arena && crate.x >= this.level.arena.x) {
          crate.respawn = true;
          crate.timer = 4.5;
        }
        this.addAmmo();
      }
    }
    for (const c of this.level.coins) {
      if (c.taken) continue;
      c.bob += dt * 4;
      if (aabb(p, { x: c.x - 10, y: c.y - 10, w: 20, h: 20 })) {
        c.taken = true;
        this.gainCoin(c.x, c.y);
      }
    }
    for (const cp of this.level.checkpoints) {
      if (!cp.active && p.x > cp.x && Math.abs(p.y - cp.y) < 80) {
        cp.active = true;
        this.checkpoint = { x: cp.x, y: cp.y };
        this.audio.checkpoint();
        this.toastAt(cp.x, cp.y, "Чекпоінт!");
      }
    }
  }

  updateHazards() {
    const p = this.player;
    if (!p?.alive) return;
    for (const s of this.level.saws) {
      if (circleRect(s.x, s.y, s.r - 2, p) && p.invuln <= 0 && p.star <= 0) this.killPlayer("saw");
    }
    for (const sp of this.level.spikes) {
      if (aabb(p, sp) && p.invuln <= 0 && p.star <= 0) this.killPlayer("spike");
    }
    for (const lv of this.level.lava) {
      if (aabb(p, lv)) this.killPlayer("lava");
    }
    for (const e of this.enemies) {
      if (!e.alive) continue;
      for (const s of this.level.saws) {
        if (circleRect(s.x, s.y, s.r, e)) this.killEnemy(e, "hazard");
      }
    }
  }

  hurtPlayer(fromX) {
    const p = this.player;
    if (!p?.alive || p.invuln > 0 || p.star > 0) return;
    this.lives--;
    this.audio.hurt();
    this.emit("hud");
    if (this.lives <= 0) {
      this.killPlayer("hit");
      return;
    }
    p.invuln = 1.4;
    p.hurt = 0.3;
    p.vx = (p.x < fromX ? -1 : 1) * 260;
    p.vy = -320;
    this.trauma = Math.min(1, this.trauma + 0.4);
    this.hitStop = 0.03;
    this.burst(p.x + p.w / 2, p.y + 16, 6, "#ffe08a", 90);
  }

  killPlayer(reason) {
    const p = this.player;
    if (!p?.alive) return;
    p.alive = false;
    if (reason !== "fall") this.lives = Math.max(0, this.lives - (reason === "hit" ? 0 : 1));
    else this.lives = Math.max(0, this.lives - 1);
    this.shatter(p.x + p.w / 2, p.y + p.h / 2, "hero", 1.3);
    this.hitStop = 0.048;
    this.trauma = 1.05;
    this.flash = 0.3;
    this.audio.death();
    this.respawnTimer = 1.15;
    this.emit("hud");
  }

  impactColors(kind) {
    if (kind === "frog") return ["#b6ff4a", "#2fbf62", "#eaffc8"];
    if (kind === "snow") return ["#f4feff", "#9fe7ff", "#ffffff"];
    if (kind === "shooter") return ["#ffe08a", "#fff6c8", "#f0b429"];
    if (kind === "imp" || kind === "boss") return ["#ffb703", "#ff8a3a", "#fff1b0"];
    if (kind === "hero") return ["#7ec8ff", "#ffe08a", "#ffffff"];
    if (kind === "bat" || kind === "wisp") return ["#c9b6ff", "#8fd3ff", "#ffffff"];
    if (kind === "hopper") return ["#ffe08a", "#f0b429", "#fff6c8"];
    if (kind === "flyer") return ["#d7f1ff", "#7ec8ff", "#ffffff"];
    return ["#d9f7b8", "#7dce6a", "#ffffff"];
  }

  shatter(x, y, kind, force) {
    const colors = this.impactColors(kind);
    const puff = kind === "snow" ? "shard" : kind === "frog" ? "drop" : "spark";
    this.fx.push({ kind: "puff", x, y, life: 0.36, max: 0.36, r: 16, color: colors[0] });
    const stars = Math.max(3, Math.round(2.4 * force));
    for (let i = 0; i < stars; i++) {
      const ang = -Math.PI / 2 + (i - (stars - 1) / 2) * 0.72;
      this.fx.push({
        kind: "star", x, y,
        vx: Math.cos(ang) * (70 + Math.random() * 50),
        vy: Math.sin(ang) * (70 + Math.random() * 50) - 40,
        rot: Math.random() * 3, vr: (Math.random() - 0.5) * 8,
        life: 0.46, max: 0.46, size: 9 + Math.random() * 3,
        color: colors[i % colors.length]
      });
    }
    const bits = Math.max(5, Math.round(5 * force));
    for (let i = 0; i < bits; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 110;
      this.fx.push({
        kind: puff, x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 50,
        rot: Math.random() * 3, vr: (Math.random() - 0.5) * 10,
        life: 0.4, max: 0.4, size: 6 + Math.random() * 3,
        color: colors[i % colors.length]
      });
    }
    this.burst(x, y, Math.max(5, Math.round(5 * force)), colors[0], 110);
  }

  updateGibs(dt) {
    for (const bit of this.fx) {
      bit.life -= dt;
      if (bit.kind === "puff") {
        bit.r += 78 * dt;
        continue;
      }
      bit.vy += 420 * dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.rot += bit.vr * dt;
    }
    this.fx = this.fx.filter((bit) => bit.life > 0);
    this.gibs = [];
    this.decals = [];
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.particles.length > 280) this.particles.splice(0, this.particles.length - 280);
  }

  burst(x, y, n, color, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random());
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 0.3 + Math.random() * 0.3, max: 0.6, size: 2 + Math.random() * 3,
        color, g: 200
      });
    }
  }

  fireworks() {
    for (let k = 0; k < 8; k++) {
      const x = 6500 + Math.random() * 1200;
      const y = 180 + Math.random() * 180;
      const color = ["#ffe08a", "#ff6b4a", "#7af0ff", "#fff"][k % 4];
      this.burst(x, y, 18, color, 220);
    }
  }

  toastAt(x, y, text) {
    this.floaters.push({ x, y, text, life: 0.8 });
  }

  updateFloaters(dt) {
    for (const f of this.floaters) { f.life -= dt; f.y -= 28 * dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  updateCamera(dt) {
    const p = this.player;
    if (!p) return;
    const look = p.facing * 70;
    const tx = clamp(p.x + p.w / 2 + look - this.view.w / 2, 0, Math.max(0, this.level.width - this.view.w));
    const ty = clamp(p.y - this.view.h * 0.55, 0, Math.max(0, this.level.height - this.view.h));
    this.camera.x = lerp(this.camera.x, tx, 1 - Math.pow(0.0008, dt));
    this.camera.y = lerp(this.camera.y, ty, 1 - Math.pow(0.002, dt));
  }

  checkGoal() {
    if (this.mode !== "play" || !this.player?.alive || this.won) return;
    if (this.boss?.alive) return;
    const g = this.level.goal;
    if (this.player.x + this.player.w > g.x && this.player.x < g.x + 30 && this.player.y + this.player.h > g.y) {
      this.won = true;
      this.score += 1000;
      this.audio.fanfare();
      this.audio.stopMusic();
      if (this.levelIndex >= LEVELS.length - 1) {
        this.mode = "win";
        this.fireworks();
        this.emit("win");
      } else {
        this.mode = "clear";
        this.emit("clear");
      }
    }
  }

  shakeOffset() {
    const s = this.trauma * this.trauma;
    return { x: (Math.random() - 0.5) * 18 * s, y: (Math.random() - 0.5) * 14 * s };
  }

  snapshot() {
    return {
      mode: this.mode,
      level: this.levelIndex + 1,
      biome: this.level?.biome || "day",
      lives: this.lives,
      coins: this.coins,
      score: this.score,
      player: this.player ? {
        x: this.player.x, y: this.player.y, alive: this.player.alive, vx: this.player.vx,
        onGround: this.player.onGround, jumps: this.player.jumps,
        weapon: this.player.weapon, mag: this.player.mag, reserve: this.player.reserve,
        reloadT: this.player.reloadT
      } : null,
      enemies: this.enemies.filter((e) => e.alive).length,
      gibs: 0,
      decals: 0,
      fx: this.fx.length,
      bullets: this.bullets.length,
      shells: this.shells.length,
      bossHp: this.boss?.hp ?? null
    };
  }
}
