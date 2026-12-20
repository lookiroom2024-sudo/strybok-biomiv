function lerpCam(prev, cur, alpha) {
  if (prev == null) return cur;
  return prev + (cur - prev) * alpha;
}

function beginInterp(game, alpha) {
  const saved = [];
  const apply = (obj) => {
    if (!obj || obj.prevX == null) return;
    saved.push([obj, obj.x, obj.y]);
    obj.x = obj.prevX + (obj.x - obj.prevX) * alpha;
    obj.y = obj.prevY + (obj.y - obj.prevY) * alpha;
  };
  apply(game.player);
  apply(game.boss);
  for (const e of game.enemies || []) apply(e);
  return saved;
}

function endInterp(saved) {
  for (const [obj, x, y] of saved) {
    obj.x = x;
    obj.y = y;
  }
}

function shade(ctx, x, y, r, inner, outer) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  return g;
}

function capsule(ctx, x, y, ang, len, rad, light, mid, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, -rad, 0, rad);
  g.addColorStop(0, light);
  g.addColorStop(0.45, mid);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -rad);
  ctx.lineTo(len, -rad);
  ctx.arc(len, 0, rad, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(0, rad);
  ctx.arc(0, 0, rad, Math.PI / 2, -Math.PI / 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.ellipse(len * 0.45, -rad * 0.35, len * 0.28, rad * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function joint(ctx, x, y, r, color) {
  ctx.fillStyle = shade(ctx, x, y, r, "#fff6", color);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawFrame(ctx, game, cssW, cssH, dpr) {
  const scale = cssH / 640;
  const viewW = cssW / scale;
  const viewH = 640;
  game.setView(viewW, viewH);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.clearRect(0, 0, cssW, cssH);

  const biome = game.level?.biome || "day";
  const alpha = game.renderAlpha ?? 1;
  const camX = game.mode === "menu" || game.mode === "levels"
    ? game.menuCam
    : lerpCam(game.camera.prevX, game.camera.x, alpha);
  const camY = game.mode === "menu" || game.mode === "levels"
    ? 40
    : lerpCam(game.camera.prevY, game.camera.y, alpha);
  const shake = game.mode === "play" || game.respawnTimer > 0 ? game.shakeOffset() : { x: 0, y: 0 };
  const restore = beginInterp(game, alpha);

  drawSky(ctx, cssW, cssH, biome, game.time, camX);

  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.scale(scale, scale);
  ctx.translate(-camX, -camY);

  if (game.level && game.mode !== "menu" && game.mode !== "levels") {
    drawWorldBack(ctx, game);
    drawPlatforms(ctx, game);
    drawHazards(ctx, game);
    drawDecals(ctx, game);
    drawPickups(ctx, game);
    drawEnemies(ctx, game);
    if (game.boss?.alive) drawBoss(ctx, game);
    if (game.player?.alive) drawHero(ctx, game);
    drawShells(ctx, game);
    drawGibs(ctx, game);
    drawFireballs(ctx, game);
    drawBullets(ctx, game);
    drawShots(ctx, game);
    drawSkyHazards(ctx, game);
    drawParticles(ctx, game);
    drawFloaters(ctx, game);
    drawGoal(ctx, game);
  } else {
    drawAttract(ctx, game, camX);
  }
  ctx.restore();
  endInterp(restore);

  drawAtmosphere(ctx, cssW, cssH, biome);
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,230,210,${game.flash * 0.35})`;
    ctx.fillRect(0, 0, cssW, cssH);
  }
}

function drawSky(ctx, w, h, biome, time, camX) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (biome === "night") {
    g.addColorStop(0, "#070b24");
    g.addColorStop(0.55, "#1a1650");
    g.addColorStop(1, "#2a1d4a");
  } else if (biome === "winter") {
    g.addColorStop(0, "#16324f");
    g.addColorStop(0.45, "#6ea0c8");
    g.addColorStop(1, "#e7f4ff");
  } else if (biome === "lava") {
    g.addColorStop(0, "#3a0c0c");
    g.addColorStop(0.55, "#9a2c16");
    g.addColorStop(1, "#e85a28");
  } else {
    g.addColorStop(0, "#3aa4ff");
    g.addColorStop(0.55, "#7ecfff");
    g.addColorStop(1, "#d7f4ff");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (biome === "day" || biome === "menu") {
    const sx = w * 0.78, sy = h * 0.16;
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 46);
    glow.addColorStop(0, "rgba(255, 248, 210, 0.9)");
    glow.addColorStop(1, "rgba(255, 220, 120, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff4c4";
    ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f0c14a";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  if (biome === "night") {
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 70; i++) {
      const x = (i * 97 + camX * 0.05) % w;
      const y = (i * 53) % (h * 0.55);
      const tw = 0.4 + Math.abs(Math.sin(time * 2 + i)) * 0.6;
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    const mx = w * 0.78, my = h * 0.16;
    const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 36);
    mg.addColorStop(0, "rgba(255,250,230,0.7)");
    mg.addColorStop(1, "rgba(180,200,255,0)");
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(mx, my, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f7f3dc";
    ctx.beginPath(); ctx.arc(mx, my, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d9d2b0";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const shot = (time * 0.15) % 1;
    if (shot < 0.18) {
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.2 + shot * 400, 40 + shot * 80);
      ctx.lineTo(w * 0.2 + shot * 400 - 50, 20 + shot * 80);
      ctx.stroke();
    }
  }

  if (biome === "winter") {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const y = 70 + i * 28 + Math.sin(x * 0.01 + time * 0.6 + i) * 18;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i === 1 ? "rgba(120,255,190,0.22)" : "rgba(140,180,255,0.16)";
      ctx.lineWidth = 8;
      ctx.stroke();
    }
  }

  drawHills(ctx, w, h, biome, camX, time);
}

function drawHills(ctx, w, h, biome, camX, time) {
  const layers = [
    { f: 0.12, amp: 28, y: h * 0.7, c: biome === "lava" ? "#7a3424" : biome === "night" ? "#2c2868" : biome === "winter" ? "#d5e6f2" : "#c8ebc8" },
    { f: 0.28, amp: 20, y: h * 0.78, c: biome === "lava" ? "#8f3a22" : biome === "night" ? "#3a347c" : biome === "winter" ? "#eaf4fb" : "#a9ddb4" },
    { f: 0.48, amp: 14, y: h * 0.86, c: biome === "lava" ? "#6a2418" : biome === "night" ? "#26204e" : biome === "winter" ? "#f7fcff" : "#7ec98c" }
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.c;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const wx = x + camX * layer.f;
      const y = layer.y + Math.sin(wx * 0.008) * layer.amp + Math.sin(wx * 0.02 + 1.7) * layer.amp * 0.35;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.fill();
  }
  if (biome === "day") {
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    for (let i = 0; i < 5; i++) {
      const x = ((i * 220 - camX * 0.18 + time * 12) % (w + 160)) - 40;
      const y = 70 + (i % 3) * 28;
      cloud(ctx, x, y, 1 + (i % 3) * 0.15);
    }
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 34 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 24 * s, y + 2, 26 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 22 * s, y + 4, 22 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawAttract(ctx, game, camX) {
  for (let i = 0; i < 8; i++) {
    const x = 200 + i * 280;
    drawTree(ctx, x, 560, game.time, "day");
  }
  drawPlatformShape(ctx, { x: camX * 0 + 0, y: 560, w: 2400, h: 80, type: "grass" }, game.time, "day");
}

function drawWorldBack(ctx, game) {
  const biome = game.level.biome;
  const cam = game.camera.x;
  for (let x = Math.floor(cam / 180) * 180 - 180; x < cam + game.view.w + 200; x += 180) {
    if (biome === "day") drawTree(ctx, x + 40, 560, game.time + x, "day");
    if (biome === "night") drawCrystal(ctx, x + 70, 560, game.time + x);
    if (biome === "winter") drawPine(ctx, x + 50, 560, game.time);
    if (biome === "lava") drawBasalt(ctx, x + 60, 560);
  }
  if (biome === "day") {
    for (let x = Math.floor(cam / 140) * 140; x < cam + game.view.w + 80; x += 140) {
      drawFlower(ctx, x + 28, 558, game.time + x);
    }
  }
}

function drawTree(ctx, x, ground, time, biome) {
  ctx.fillStyle = "#6b3e22";
  ctx.strokeStyle = "#3d2414";
  ctx.lineWidth = 1.5;
  ctx.fillRect(x - 6, ground - 70, 12, 70);
  ctx.strokeRect(x - 6, ground - 70, 12, 70);
  const sway = Math.sin(time * 1.4) * 3;
  ctx.fillStyle = biome === "day" ? "#34a854" : "#1d6b38";
  ctx.beginPath();
  ctx.ellipse(x + sway, ground - 92, 32, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1d6b34";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.ellipse(x + sway - 8, ground - 100, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlower(ctx, x, y, time) {
  const sway = Math.sin(time * 2) * 3;
  ctx.strokeStyle = "#2f8a3a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway, y - 12, x + sway, y - 22);
  ctx.stroke();
  ctx.fillStyle = "#ff6b8a";
  ctx.beginPath();
  ctx.arc(x + sway, y - 24, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.arc(x + sway, y - 24, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrystal(ctx, x, ground, time) {
  const glow = 0.45 + Math.sin(time * 3) * 0.2;
  ctx.fillStyle = `rgba(120, 220, 255, ${glow})`;
  ctx.beginPath();
  ctx.moveTo(x, ground - 54);
  ctx.lineTo(x + 12, ground - 18);
  ctx.lineTo(x, ground);
  ctx.lineTo(x - 12, ground - 18);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.moveTo(x, ground - 48);
  ctx.lineTo(x + 4, ground - 24);
  ctx.lineTo(x - 2, ground - 22);
  ctx.fill();
}

function drawPine(ctx, x, ground) {
  ctx.fillStyle = "#5a3a28";
  ctx.fillRect(x - 5, ground - 36, 10, 36);
  ctx.fillStyle = "#d7eef8";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x, ground - 110 + i * 22);
    ctx.lineTo(x + 28 - i * 3, ground - 70 + i * 18);
    ctx.lineTo(x - 28 + i * 3, ground - 70 + i * 18);
    ctx.fill();
  }
}

function drawBasalt(ctx, x, ground) {
  ctx.fillStyle = "#3a221c";
  ctx.beginPath();
  ctx.moveTo(x - 16, ground);
  ctx.lineTo(x - 8, ground - 48);
  ctx.lineTo(x + 10, ground - 40);
  ctx.lineTo(x + 18, ground);
  ctx.fill();
  ctx.fillStyle = "rgba(255,120,40,0.35)";
  ctx.fillRect(x - 4, ground - 30, 4, 18);
}

function platformColors(type) {
  if (type === "wood") return { top: "#e0b06a", mid: "#b5793a", dark: "#7a4a22", lip: "#f0d2a0" };
  if (type === "ice") return { top: "#f4fbff", mid: "#b9d7ee", dark: "#7ea4c4", lip: "#ffffff" };
  if (type === "stone" || type === "night") return type === "night"
    ? { top: "#6d63c7", mid: "#3d3478", dark: "#241e4a", lip: "#b7b0ff" }
    : { top: "#8a7468", mid: "#5a463e", dark: "#2e221e", lip: "#c4a898" };
  if (type === "move") return { top: "#f0d7a2", mid: "#c49655", dark: "#7d5a2c", lip: "#ffe7b8" };
  return { top: "#8ee08a", mid: "#3f9a4c", dark: "#246b34", lip: "#d9ffb0" };
}

function drawPlatforms(ctx, game) {
  for (const p of game.level.platforms) {
    if (p.gone && (p.drop || 0) > 70) continue;
    drawPlatformShape(ctx, p, game.time, game.level.biome);
  }
  for (const b of game.level.blocks) drawBlock(ctx, b);
  for (const s of game.level.springs) drawSpring(ctx, s);
  for (const c of game.level.checkpoints) drawCheckpoint(ctx, c, game.time);
}

function drawPlatformShape(ctx, p, time, biome) {
  const shake = p.shake > 0 ? Math.sin(time * 48) * 2.2 : 0;
  const drop = p.gone ? (p.drop || 0) : 0;
  ctx.save();
  ctx.translate(shake, drop);
  if (p.gone) ctx.globalAlpha = Math.max(0, 1 - drop / 70);
  const col = p.crumble
    ? { top: "#c8b7a4", mid: "#7a6558", dark: "#3d322c", lip: "#f0e2d2" }
    : platformColors(p.type === "move" ? "move" : p.type);
  const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  g.addColorStop(0, col.top);
  g.addColorStop(0.42, col.mid);
  g.addColorStop(1, col.dark);
  ctx.fillStyle = g;
  roundRect(ctx, p.x, p.y, p.w, Math.max(p.h, 16), 7);
  ctx.fill();
  ctx.strokeStyle = "#163024";
  ctx.lineWidth = 2;
  roundRect(ctx, p.x, p.y, p.w, Math.max(p.h, 16), 7);
  ctx.stroke();

  ctx.fillStyle = col.lip;
  ctx.globalAlpha = 0.7;
  roundRect(ctx, p.x + 3, p.y + 2, p.w - 6, 5, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
  const rim = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
  rim.addColorStop(0, "rgba(255,255,255,0)");
  rim.addColorStop(0.35, "rgba(255,255,255,0.28)");
  rim.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rim;
  ctx.fillRect(p.x + 6, p.y + 1, Math.max(8, p.w - 12), 3);

  if (p.solid && p.h > 40) {
    const dirt = ctx.createLinearGradient(0, p.y + 16, 0, p.y + p.h);
    dirt.addColorStop(0, col.mid);
    dirt.addColorStop(1, col.dark);
    ctx.fillStyle = dirt;
    ctx.fillRect(p.x, p.y + 14, p.w, p.h - 14);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(p.x, p.y + 16, p.w, 2);
  }
  if (p.type === "grass") {
    ctx.fillStyle = "#5fbf52";
    for (let x = p.x + 10; x < p.x + p.w - 8; x += 22) {
      const h = 4 + Math.sin(time * 3 + x) * 1;
      ctx.beginPath();
      ctx.moveTo(x, p.y + 2);
      ctx.quadraticCurveTo(x + 2, p.y - h, x + 4, p.y + 1);
      ctx.fill();
    }
  }
  if (p.type === "night") {
    ctx.fillStyle = "rgba(170,160,255,0.55)";
    for (let x = p.x + 10; x < p.x + p.w - 8; x += 22) {
      ctx.fillRect(x, p.y + 3, 8, 2);
    }
  }
  if (p.type === "ice") {
    ctx.fillStyle = "#f4feff";
    ctx.fillRect(p.x + 2, p.y + 1, p.w - 4, 5);
    ctx.fillStyle = "#9fe7ff";
    ctx.fillRect(p.x + 2, p.y + 6, p.w - 4, 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x + 8, p.y + 3);
    ctx.lineTo(p.x + Math.min(36, p.w * 0.35), p.y + 3);
    ctx.stroke();
  }
  if (p.type === "wood") {
    ctx.strokeStyle = "rgba(90,50,20,0.35)";
    ctx.lineWidth = 1;
    for (let x = p.x + 16; x < p.x + p.w; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, p.y + 2);
      ctx.lineTo(x, p.y + p.h - 2);
      ctx.stroke();
    }
  }
  if (p.type === "ice") {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(p.x + 8, p.y + 4, Math.min(40, p.w * 0.3), 3);
  }
  if (biome === "lava") {
    ctx.fillStyle = "rgba(255,110,40,0.28)";
    ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);
  }
  ctx.restore();
}

function drawBlock(ctx, b) {
  const y = b.y - b.bump * 10;
  const g = ctx.createLinearGradient(b.x, y, b.x, y + b.h);
  if (b.used) {
    g.addColorStop(0, "#c8b08a");
    g.addColorStop(1, "#8a7048");
  } else {
    g.addColorStop(0, "#ffe08a");
    g.addColorStop(0.5, "#f0b429");
    g.addColorStop(1, "#c47b12");
  }
  ctx.fillStyle = g;
  roundRect(ctx, b.x, y, b.w, b.h, 8);
  ctx.fill();
  ctx.strokeStyle = "#6a3e08";
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, y, b.w, b.h, 8);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  roundRect(ctx, b.x + 4, y + 3, b.w - 8, 6, 3);
  ctx.fill();
  ctx.fillStyle = b.used ? "#6a5430" : "#7a3e00";
  ctx.font = "bold 22px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(b.used ? "·" : "?", b.x + b.w / 2, y + 26);
}

function drawSpring(ctx, s) {
  ctx.fillStyle = "#d9dee8";
  roundRect(ctx, s.x, s.y + 8, s.w, 8, 3);
  ctx.fill();
  ctx.strokeStyle = "#ff6b4a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(s.x + 6, s.y + 10);
  ctx.lineTo(s.x + 12, s.y + 2);
  ctx.lineTo(s.x + 20, s.y + 10);
  ctx.lineTo(s.x + 28, s.y + 2);
  ctx.stroke();
  ctx.fillStyle = "#ffb703";
  roundRect(ctx, s.x + 2, s.y, s.w - 4, 6, 3);
  ctx.fill();
}

function drawCheckpoint(ctx, c, time) {
  ctx.fillStyle = "#6b4a2a";
  ctx.fillRect(c.x, c.y, 5, 54);
  ctx.fillStyle = c.active ? "#3ddea0" : "#d0d7e2";
  ctx.beginPath();
  ctx.moveTo(c.x + 5, c.y + 4);
  ctx.lineTo(c.x + 28 + Math.sin(time * 4) * 2, c.y + 14);
  ctx.lineTo(c.x + 5, c.y + 24);
  ctx.fill();
}

function drawHazards(ctx, game) {
  for (const lv of game.level.lava) {
    const g = ctx.createLinearGradient(0, lv.y, 0, lv.y + lv.h);
    g.addColorStop(0, "#ffb703");
    g.addColorStop(0.4, "#ff5a1f");
    g.addColorStop(1, "#7a1408");
    ctx.fillStyle = g;
    ctx.fillRect(lv.x, lv.y, lv.w, lv.h);
    ctx.fillStyle = "rgba(255,230,140,0.45)";
    for (let x = lv.x; x < lv.x + lv.w; x += 18) {
      const yy = lv.y + 6 + Math.sin(game.time * 4 + x) * 3;
      ctx.beginPath();
      ctx.ellipse(x, yy, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const sp of game.level.spikes) {
    for (let x = sp.x; x < sp.x + sp.w; x += 12) {
      ctx.fillStyle = "#d9dee8";
      ctx.beginPath();
      ctx.moveTo(x, sp.y + sp.h);
      ctx.lineTo(x + 6, sp.y);
      ctx.lineTo(x + 12, sp.y + sp.h);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.moveTo(x + 6, sp.y);
      ctx.lineTo(x + 8, sp.y + 8);
      ctx.lineTo(x + 5, sp.y + 8);
      ctx.fill();
    }
  }
  for (const s of game.level.saws) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.spin);
    ctx.fillStyle = shade(ctx, 0, 0, s.r, "#f4f7fb", "#6d7684");
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#cfd6e0";
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(s.r * 0.45, -4);
      ctx.lineTo(s.r, 0);
      ctx.lineTo(s.r * 0.45, 4);
      ctx.fill();
    }
    ctx.fillStyle = "#2b3340";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const ic of game.level.icicles) {
    const x = ic.x + (ic.shake ? Math.sin(game.time * 40) * 2 : 0);
    const y = ic.fallen ? ic.y : ic.hang;
    if (!ic.fallen) {
      ctx.fillStyle = "#d7eef8";
      ctx.strokeStyle = "#6f93ad";
      ctx.lineWidth = 1.5;
      ctx.fillRect(x - 16, ic.hang - 28, 32, 8);
      ctx.strokeRect(x - 16, ic.hang - 28, 32, 8);
    }
    ctx.fillStyle = shade(ctx, x, y, 16, "#ffffff", "#8eb6d4");
    ctx.strokeStyle = "#5f87a4";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 7, ic.fallen ? y - 16 : ic.hang - 20);
    ctx.lineTo(x + 7, ic.fallen ? y - 16 : ic.hang - 20);
    ctx.lineTo(x, y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (ic.shake) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(x + 3, y - 6, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const g of game.level.geysers || []) {
    if (!g.bubble) continue;
    ctx.fillStyle = "#ffd27a";
    ctx.strokeStyle = "#7a220c";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(g.x + (i - 1) * 8, 688 - (i % 2) * 6, 4 + i, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

function drawDecals() {}

function drawPickups(ctx, game) {
  for (const c of game.level.coins) {
    if (c.taken) continue;
    const y = c.y + Math.sin(c.bob) * 3;
    const sx = Math.abs(Math.cos(c.bob));
    ctx.save();
    ctx.translate(c.x, y);
    ctx.scale(Math.max(0.18, sx), 1);
    ctx.fillStyle = shade(ctx, 0, 0, 10, "#fff3b0", "#e0a100");
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.ellipse(-2, -3, 2.2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const gun of game.level.weapons || []) {
    if (gun.taken) continue;
    const y = gun.y + Math.sin(gun.bob) * 4;
    ctx.strokeStyle = gun.type === "rifle" ? "#f0b429" : "#7ec8ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gun.x, y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(gun.x, y);
    drawGunShape(ctx, gun.type, 1);
    ctx.restore();
  }
  for (const crate of game.level.ammo || []) {
    if (crate.taken) continue;
    const y = crate.y + Math.sin(crate.bob) * 3;
    ctx.fillStyle = "#c9842a";
    roundRect(ctx, crate.x - 11, y - 8, 22, 16, 3);
    ctx.fill();
    ctx.strokeStyle = "#6a3e08";
    ctx.lineWidth = 1.6;
    roundRect(ctx, crate.x - 11, y - 8, 22, 16, 3);
    ctx.stroke();
    ctx.fillStyle = "#ffe08a";
    ctx.fillRect(crate.x - 8, y - 2, 16, 3);
    ctx.fillStyle = "#7a4a12";
    ctx.font = "bold 8px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("AMMO", crate.x, y + 6);
  }
}

function drawGunShape(ctx, type, facing) {
  ctx.save();
  ctx.scale(facing, 1);
  if (type === "rifle") {
    ctx.fillStyle = "#2c333c";
    roundRect(ctx, -8, -3, 26, 6, 2);
    ctx.fill();
    ctx.fillStyle = "#8a5a32";
    roundRect(ctx, -14, -2, 8, 7, 2);
    ctx.fill();
    ctx.fillStyle = "#1a1f26";
    ctx.fillRect(16, -2, 8, 3);
    ctx.fillStyle = "#3d4652";
    ctx.fillRect(2, 2, 4, 7);
  } else {
    ctx.fillStyle = "#3a4450";
    roundRect(ctx, -4, -3, 16, 5, 2);
    ctx.fill();
    ctx.fillStyle = "#c9a06a";
    roundRect(ctx, -6, 1, 5, 8, 2);
    ctx.fill();
    ctx.fillStyle = "#1c222a";
    ctx.fillRect(11, -2, 5, 2.4);
  }
  ctx.restore();
}

function bone(ctx, x0, y0, x1, y1, r, light, mid, dark) {
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const len = Math.hypot(x1 - x0, y1 - y0);
  capsule(ctx, x0, y0, ang, len, r, light, mid, dark);
}

function strokeLimb(ctx, points, width, fill) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = width + 2.2;
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawHero(ctx, game) {
  const p = game.player;
  if ((p.hurt > 0 || p.invuln > 0.4) && Math.floor(game.time * 18) % 2 === 0 && p.star <= 0) return;
  const cx = p.x + p.w / 2;
  const feet = p.y + p.h;
  const speed = Math.abs(p.vx);
  const running = p.onGround && speed > 28;
  const cycle = p.anim || 0;
  const stride = running ? Math.sin(cycle) : 0;
  const breath = Math.sin(game.time * 2.2) * (running ? 0.3 : 0.8);
  const lean = running ? 0.12 : 0.02;
  const airborne = !p.onGround;
  const rising = airborne && p.vy < -40;

  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(p.facing * (p.stretch || 1) * 1.2, (p.squash || 1) * 1.2);

  ctx.fillStyle = "rgba(18, 36, 28, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 1.4, 12, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const hipY = -18;
  const shoulderY = -33 + breath * 0.4;
  const headY = -44 + breath * 0.3;

  const flutter = Math.sin(game.time * 8) * 2;
  const tail = 14 + Math.min(16, speed * 0.04);
  ctx.fillStyle = "#d62839";
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-2, headY - 2);
  ctx.quadraticCurveTo(-10, headY + flutter, -tail, headY + 4 + flutter);
  ctx.quadraticCurveTo(-8, headY + 3, -1, headY + 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const legPose = (phase, back) => {
    let swing = 0;
    let bend = 0.08;
    if (airborne) {
      swing = rising ? 0.42 * phase : -0.12 * phase;
      bend = rising ? 0.7 : 0.22;
    } else if (running) {
      swing = stride * 0.78 * phase;
      bend = Math.max(0.08, -stride * phase) * 0.95;
    }
    const thigh = Math.PI / 2 + swing;
    const shin = thigh + bend;
    const hipX = back ? -3.4 : 3.2;
    const kneeX = hipX + Math.cos(thigh) * 9;
    const kneeY = hipY + Math.sin(thigh) * 9;
    const ankleX = kneeX + Math.cos(shin) * 8.5;
    const ankleY = Math.min(-2.2, kneeY + Math.sin(shin) * 8.5);
    strokeLimb(ctx, [[hipX, hipY], [kneeX, kneeY], [ankleX, ankleY]], back ? 4.4 : 4.8, back ? "#2457b8" : "#2f6ad4");
    ctx.fillStyle = "#1b2433";
    ctx.strokeStyle = "#142033";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(ankleX + 2.4, ankleY + 1.6, 5.2, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  // Exactly two legs: back, then front.
  legPose(-1, true);
  legPose(1, false);

  const armed = !!p.weapon;
  const recoil = p.recoil || 0;
  const drawArm = (side, phase, fill) => {
    const swing = airborne ? (rising ? -0.4 : 0.22) : -stride * 0.55;
    const upper = Math.PI / 2 + swing * phase;
    const lower = upper + 0.22;
    const sx = side * 8.2;
    const ex = sx + Math.cos(upper) * 8;
    const ey = shoulderY + 2 + Math.sin(upper) * 8;
    const hx = ex + Math.cos(lower) * 7;
    const hy = ey + Math.sin(lower) * 7;
    strokeLimb(ctx, [[sx, shoulderY + 2], [ex, ey], [hx, hy]], 3.6, fill);
    ctx.fillStyle = "#243044";
    ctx.strokeStyle = "#142033";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(hx, hy, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  // Back arm sits behind the torso so the two arms stay distinct.
  if (!armed) drawArm(-1, -1, "#e2b089");

  ctx.save();
  ctx.translate(0, shoulderY);
  ctx.rotate(lean);
  const jacket = ctx.createLinearGradient(-10, -7, 11, 16);
  jacket.addColorStop(0, "#5b96f5");
  jacket.addColorStop(1, "#1d4fb0");
  ctx.fillStyle = jacket;
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-8.5, -5);
  ctx.quadraticCurveTo(-11, 6, -7.5, 15);
  ctx.quadraticCurveTo(0, 17.5, 8.5, 15);
  ctx.quadraticCurveTo(11, 6, 8.5, -5);
  ctx.quadraticCurveTo(0, -8, -8.5, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f3c7a4";
  ctx.beginPath();
  ctx.ellipse(0.5, -6.2, 3.6, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (armed) {
    const handX = 16 - recoil * 5;
    const handY = shoulderY + 6 - recoil * 8;
    // Exactly two arms, both ending on the weapon.
    strokeLimb(ctx, [[-8, shoulderY + 3], [1, handY + 6], [handX - 6, handY + 3]], 3.5, "#d7a57e");
    strokeLimb(ctx, [[8, shoulderY + 1], [13, handY - 1], [handX, handY]], 3.8, "#f0c4a0");
    ctx.fillStyle = "#243044";
    ctx.strokeStyle = "#142033";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(handX, handY, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate(handX + 1, handY - 1);
    drawGunShape(ctx, p.weapon, 1);
    if (p.muzzle > 0) {
      ctx.fillStyle = "#fff4c2";
      ctx.beginPath();
      ctx.arc(p.weapon === "rifle" ? 24 : 16, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffb703";
      ctx.beginPath();
      ctx.arc(p.weapon === "rifle" ? 26 : 18, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    drawArm(1, 1, "#f0c4a0");
  }

  ctx.fillStyle = "#f6d0ae";
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(1, headY, 9.2, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#2a211c";
  ctx.beginPath();
  ctx.ellipse(0.2, headY - 5.2, 9, 5.2, -0.05, Math.PI, 0.2);
  ctx.fill();
  ctx.fillStyle = "#d62839";
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1.2;
  roundRect(ctx, -7.5, headY - 7.2, 17, 3, 1.4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(4.8, headY + 0.6, 2.6, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#1a2744";
  ctx.beginPath();
  ctx.arc(5.5, headY + 0.9, 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(6, headY + 0.3, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#a34b40";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(3.8, headY + 4.4, 2.4, 0.15, Math.PI - 0.35);
  ctx.stroke();

  if (p.reloadT > 0 && p.reloadDur > 0) {
    const done = 1 - p.reloadT / p.reloadDur;
    ctx.strokeStyle = "rgba(20,32,51,0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, headY - 18, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#ffe08a";
    ctx.beginPath();
    ctx.arc(0, headY - 18, 7, -Math.PI / 2, -Math.PI / 2 + done * Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBullets(ctx, game) {
  for (const b of game.bullets || []) {
    const g = ctx.createLinearGradient(b.x, b.y, b.x + b.facing * b.w, b.y);
    g.addColorStop(0, "rgba(255, 230, 140, 0)");
    g.addColorStop(0.4, "#fff4c2");
    g.addColorStop(1, "#ffb703");
    ctx.strokeStyle = g;
    ctx.lineWidth = b.rifle ? 2.4 : 2;
    ctx.beginPath();
    ctx.moveTo(b.x - b.facing * 10, b.y);
    ctx.lineTo(b.x + b.facing * b.w, b.y);
    ctx.stroke();
  }
}

function drawShells(ctx, game) {
  for (const s of game.shells || []) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.globalAlpha = Math.min(1, s.life * 2);
    ctx.fillStyle = "#e0b040";
    roundRect(ctx, -3, -1.2, 6, 2.4, 1);
    ctx.fill();
    ctx.fillStyle = "#fff1b0";
    ctx.fillRect(-2, -0.6, 2, 1.2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function enemyPalette(type) {
  if (type === "hopper") return { body: "#f0b429", dark: "#a86b10", belly: "#ffe08a" };
  if (type === "bat") return { body: "#6d5bd0", dark: "#2c2460", belly: "#b7a8ff" };
  if (type === "wisp") return { body: "#8af0ff", dark: "#3d7cff", belly: "#e8ffff" };
  if (type === "snow") return { body: "#eaf6ff", dark: "#8fb4d0", belly: "#ffffff" };
  if (type === "imp") return { body: "#ff6a32", dark: "#7a220c", belly: "#ffb703" };
  if (type === "flyer") return { body: "#7ec8ff", dark: "#2f6fbf", belly: "#d7f1ff" };
  return { body: "#79d36a", dark: "#2f7a38", belly: "#d9f7b8" };
}

function drawEnemies(ctx, game) {
  for (const e of game.enemies) {
    if (!e.alive) continue;
    if (e.type === "shooter") drawShooter(ctx, e, game);
    else if (e.type === "frog") drawFrog(ctx, e, game);
    else drawCreature(ctx, e, game.time);
  }
}

function drawShooter(ctx, e, game) {
  const winter = game.level?.biome === "winter";
  const fire = game.level?.biome === "lava";
  const coat = winter ? "#d7e7f4" : fire ? "#5a2a22" : "#3d4a3a";
  const pants = winter ? "#6d8498" : fire ? "#2c1814" : "#243044";
  const cx = e.x + e.w / 2;
  const feet = e.y + e.h;
  const step = Math.sin(e.anim) * 0.45;
  const aiming = e.aim > 0;
  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(e.dir < 0 ? -1 : 1, 1);
  if (e.hurt > 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = "rgba(16, 24, 20, 0.26)";
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 12, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  strokeLimb(ctx, [[-3, -16], [-4 + step * 3, -8], [-3, -2]], 4.2, pants);
  strokeLimb(ctx, [[3, -16], [4 - step * 3, -8], [4, -2]], 4.4, pants);
  ctx.fillStyle = "#1b2433";
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-1, -1, 4.4, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(6, -1, 4.6, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = coat;
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1.6;
  roundRect(ctx, -8, -34, 16, 18, 4);
  ctx.fill();
  ctx.stroke();

  const gunY = aiming ? -24 : -18;
  strokeLimb(ctx, [[-6, -30], [-8, -22], [-4, gunY + 4]], 3.2, "#e2b089");
  strokeLimb(ctx, [[6, -30], [12, gunY + 2], [16, gunY]], 3.3, "#f0c4a0");
  ctx.fillStyle = "#2c333c";
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1.2;
  roundRect(ctx, 12, gunY - 3, 16, 5, 1.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c9a06a";
  ctx.fillRect(12, gunY + 1, 4, 6);

  ctx.fillStyle = "#f0c4a0";
  ctx.beginPath();
  ctx.ellipse(1, -40, 7.2, 7.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fire ? "#ff6a32" : "#e23b2f";
  roundRect(ctx, -6, -44, 14, 3.2, 1.2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#1a120c";
  roundRect(ctx, 1, -41, 7, 3.4, 1);
  ctx.fill();
  if (aiming) {
    ctx.fillStyle = "#ffe08a";
    ctx.strokeStyle = "#142033";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -56, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#142033";
    ctx.font = "bold 10px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", 0, -52.5);
  }
  ctx.restore();
}

function drawFrog(ctx, e, game) {
  const night = game.level?.biome === "night";
  const body = night ? "#6d4aa8" : "#2fbf62";
  const belly = night ? "#c9b6f0" : "#d9f7b0";
  const spot = night ? "#3a2468" : "#1d7a3c";
  const puff = e.aim > 0 ? 1 + (0.5 - e.aim) * 0.7 : 1;
  const cx = e.x + e.w / 2;
  const feet = e.y + e.h;
  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(e.dir < 0 ? -1 : 1, 1);
  if (e.hurt > 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = "rgba(16, 24, 20, 0.26)";
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 14, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1.6;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(-10, -6, 7, 4, -0.4, 0, Math.PI * 2);
  ctx.ellipse(10, -6, 7, 4, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, -14, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(1, -11, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = spot;
  ctx.beginPath();
  ctx.arc(-6, -16, 2.2, 0, Math.PI * 2);
  ctx.arc(5, -18, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(-6, -24, 4.2 * puff, 4.2 * puff, 0, 0, Math.PI * 2);
  ctx.ellipse(6, -24, 4.2 * puff, 4.2 * puff, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(-6, -24.5, 2.1, 0, Math.PI * 2);
  ctx.arc(6, -24.5, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#142033";
  ctx.beginPath();
  ctx.arc(-5.4, -24.2, 1.1, 0, Math.PI * 2);
  ctx.arc(6.6, -24.2, 1.1, 0, Math.PI * 2);
  ctx.fill();

  if (e.aim > 0) {
    ctx.fillStyle = night ? "#d7b6ff" : "#b6ff6a";
    ctx.beginPath();
    ctx.ellipse(12, -12, 4.5 * puff, 3.4 * puff, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawShots(ctx, game) {
  for (const s of game.shots || []) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = s.kind === "slime" ? "#b6ff4a" : "#ffb703";
    ctx.fill();
    ctx.strokeStyle = "#142033";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(s.x - 1.4, s.y - 1.4, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSkyHazards(ctx, game) {
  for (const w of game.warnings || []) {
    if (w.life <= 0) continue;
    const y = game.camera.y + 28;
    ctx.fillStyle = w.fire ? "#ffb703" : "#ffe08a";
    ctx.strokeStyle = "#142033";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w.x, y + 12);
    ctx.lineTo(w.x - 8, y);
    ctx.lineTo(w.x + 8, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  for (const m of game.meteors || []) {
    ctx.fillStyle = m.fire ? "#ff6a32" : "#c9b6ff";
    ctx.strokeStyle = "#142033";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawCreature(ctx, e, time) {
  const pal = enemyPalette(e.type);
  const cx = e.x + e.w / 2;
  const feet = e.y + e.h;
  const flap = Math.sin(e.anim);
  const step = Math.sin(e.anim) * 0.55;
  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(e.dir < 0 ? -1 : 1, 1);
  ctx.fillStyle = "rgba(16, 24, 20, 0.26)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 14, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (e.type === "bat" || e.type === "flyer" || e.type === "wisp") {
    capsule(ctx, -6, -18, 2.6 + flap * 0.35, 16, 4.5, pal.belly, pal.body, pal.dark);
    capsule(ctx, 6, -18, 0.4 - flap * 0.35, 16, 4.5, pal.belly, pal.body, pal.dark);
    joint(ctx, -6, -18, 3.2, pal.dark);
    joint(ctx, 6, -18, 3.2, pal.dark);
  } else {
    capsule(ctx, -5, -18, Math.PI / 2 + step, 12, 3.6, pal.belly, pal.body, pal.dark);
    capsule(ctx, 5, -18, Math.PI / 2 - step, 12, 3.6, pal.belly, pal.body, pal.dark);
    joint(ctx, -4, -8, 3.1, pal.dark);
    joint(ctx, 6, -8, 3.1, pal.dark);
    capsule(ctx, -4, -6, Math.PI / 2 + step * 0.3, 8, 3.2, pal.body, pal.dark, "#1a120c");
    capsule(ctx, 5, -6, Math.PI / 2 - step * 0.3, 8, 3.2, pal.body, pal.dark, "#1a120c");
  }

  const body = ctx.createRadialGradient(-4, -24, 2, 0, -20, 16);
  body.addColorStop(0, pal.belly);
  body.addColorStop(0.55, pal.body);
  body.addColorStop(1, pal.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, -20, 14, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.ellipse(-4, -25, 5, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();

  capsule(ctx, -12, -22, 2.5 + step * 0.3, 10, 2.8, pal.belly, pal.body, pal.dark);
  capsule(ctx, 10, -22, 0.5 - step * 0.3, 10, 2.8, pal.belly, pal.body, pal.dark);
  joint(ctx, -12, -22, 2.6, pal.dark);
  joint(ctx, 11, -22, 2.6, pal.dark);

  ctx.fillStyle = shade(ctx, 2, -34, 10, "#fff8", pal.body);
  ctx.beginPath();
  ctx.arc(1, -34, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#142033";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(4.5, -35, 2.4, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(-1.5, -35, 2.2, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a2030";
  ctx.beginPath();
  ctx.arc(5.2, -34.6, 1.3, 0, Math.PI * 2);
  ctx.arc(-0.8, -34.6, 1.2, 0, Math.PI * 2);
  ctx.fill();
  if (e.type === "imp" || e.type === "snow" || e.type === "bat") {
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.moveTo(-3, -41);
    ctx.lineTo(-8, -50);
    ctx.lineTo(0, -42);
    ctx.lineTo(7, -50);
    ctx.lineTo(4, -41);
    ctx.fill();
  }
  ctx.restore();
}

function drawBoss(ctx, game) {
  const b = game.boss;
  const cx = b.x + b.w / 2;
  const feet = b.y + b.h;
  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(b.dir, 1);
  if (b.hurtFlash > 0) ctx.globalAlpha = 0.7;
  ctx.fillStyle = "rgba(20, 8, 6, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 42, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const tell = b.state.includes("Tell");
  if (tell) {
    ctx.strokeStyle = "rgba(255,80,40,0.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -70, 70 + Math.sin(game.time * 12) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  const swing = Math.sin(b.anim) * 0.35;
  capsule(ctx, -16, -70, Math.PI / 2 + swing, 36, 10, "#ffb08a", "#c43b1c", "#5a160c");
  capsule(ctx, 16, -70, Math.PI / 2 - swing, 36, 10, "#ffb08a", "#c43b1c", "#5a160c");
  capsule(ctx, -28, -100, 2.2 + swing, 28, 8, "#ff8a5a", "#a83218", "#4a120a");
  capsule(ctx, 26, -100, 0.8 - swing, 28, 8, "#ff8a5a", "#a83218", "#4a120a");

  const bg = ctx.createLinearGradient(-30, -130, 30, -60);
  bg.addColorStop(0, "#ff8a4a");
  bg.addColorStop(0.5, "#c43316");
  bg.addColorStop(1, "#5c140c");
  ctx.fillStyle = bg;
  roundRect(ctx, -32, -128, 64, 62, 18);
  ctx.fill();
  ctx.fillStyle = "rgba(255,220,140,0.35)";
  ctx.beginPath();
  ctx.ellipse(-8, -116, 12, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = shade(ctx, 0, -146, 24, "#ffd0a8", "#a33a1c");
  ctx.beginPath();
  ctx.arc(0, -146, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a0c08";
  ctx.beginPath();
  ctx.arc(-7, -148, 3.2, 0, Math.PI * 2);
  ctx.arc(8, -148, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = b.vulnerable ? "#ffe08a" : "#ffefc2";
  ctx.beginPath();
  ctx.arc(-6, -149, 1.2, 0, Math.PI * 2);
  ctx.arc(9, -149, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#4a1008";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -138, 8, 0.2, Math.PI - 0.2);
  ctx.stroke();

  if (b.vulnerable) {
    ctx.fillStyle = "rgba(255, 230, 120, 0.85)";
    ctx.font = "bold 16px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★", 0, -176);
  }
  ctx.restore();

  if (game.shock) {
    ctx.strokeStyle = "rgba(255,180,60,0.7)";
    ctx.lineWidth = 4;
    const wave = (0.45 - game.shock.life) * 520;
    ctx.beginPath();
    ctx.arc(game.shock.x, 560, wave, Math.PI, 0);
    ctx.stroke();
  }
}

function drawStar(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
    const b = a + Math.PI / 5;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(b) * r * 0.45, Math.sin(b) * r * 0.45);
  }
  ctx.closePath();
}

function drawGibs(ctx, game) {
  for (const bit of game.fx || []) {
    const t = Math.max(0, bit.life / bit.max);
    ctx.save();
    ctx.translate(bit.x, bit.y);
    ctx.globalAlpha = t;
    if (bit.kind === "puff") {
      ctx.globalAlpha = t * 0.28;
      ctx.fillStyle = bit.color;
      ctx.beginPath();
      ctx.arc(0, 0, bit.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = t;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, bit.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = bit.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, bit.r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.rotate(bit.rot || 0);
      ctx.fillStyle = bit.color;
      ctx.strokeStyle = "#142033";
      ctx.lineWidth = 1.6;
      if (bit.kind === "star") {
        drawStar(ctx, bit.size);
        ctx.fill();
        ctx.stroke();
      } else if (bit.kind === "shard") {
        ctx.beginPath();
        ctx.moveTo(0, -bit.size * 1.15);
        ctx.lineTo(bit.size * 0.62, bit.size * 0.78);
        ctx.lineTo(-bit.size * 0.62, bit.size * 0.78);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (bit.kind === "drop") {
        ctx.beginPath();
        ctx.ellipse(0, 0, bit.size * 0.72, bit.size * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(-bit.size * 1.15, -1.8, bit.size * 2.3, 3.6);
      }
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawFireballs(ctx, game) {
  for (const f of game.fireballs) {
    const g = ctx.createRadialGradient(f.x + 6, f.y + 6, 1, f.x + 6, f.y + 6, 12);
    g.addColorStop(0, "#fff6c8");
    g.addColorStop(0.4, f.hostile ? "#ff5a2a" : "#ffb703");
    g.addColorStop(1, "rgba(255,80,20,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x + 6, f.y + 6, 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (game.level?.biome === "night") {
    ctx.fillStyle = "rgba(255, 236, 140, 0.8)";
    for (let i = 0; i < 16; i++) {
      const x = game.camera.x + ((i * 80 + game.time * 20) % game.view.w);
      const y = 180 + Math.sin(game.time * 2 + i) * 40 + (i % 5) * 30;
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (game.level?.biome === "winter" || game.level?.biome === "lava") {
    const snow = game.level.biome === "winter";
    for (let i = 0; i < 28; i++) {
      const x = game.camera.x + ((i * 70 + game.time * (snow ? 18 : 8)) % (game.view.w + 40));
      const y = ((i * 50 + game.time * (snow ? 40 : -30)) % 640);
      ctx.fillStyle = snow ? "rgba(255,255,255,0.75)" : "rgba(255,140,40,0.7)";
      ctx.fillRect(x, y, snow ? 2 : 2, snow ? 2 : 4);
    }
  }
}

function drawFloaters(ctx, game) {
  ctx.font = "bold 16px Inter, sans-serif";
  ctx.textAlign = "center";
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / 0.8);
    ctx.fillStyle = "#fff";
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawGoal(ctx, game) {
  const g = game.level.goal;
  ctx.fillStyle = "#d9dee8";
  ctx.fillRect(g.x, g.y, 6, 92);
  ctx.fillStyle = "#ff5a45";
  ctx.beginPath();
  ctx.moveTo(g.x + 6, g.y + 6);
  ctx.lineTo(g.x + 42 + Math.sin(game.time * 5) * 3, g.y + 20);
  ctx.lineTo(g.x + 6, g.y + 34);
  ctx.fill();
}

function drawAtmosphere() {}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
