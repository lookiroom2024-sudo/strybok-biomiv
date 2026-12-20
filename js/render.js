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
    drawGibs(ctx, game);
    drawFireballs(ctx, game);
    drawParticles(ctx, game);
    drawFloaters(ctx, game);
    drawGoal(ctx, game);
  } else {
    drawAttract(ctx, game, camX);
  }
  ctx.restore();
  endInterp(restore);

  drawAtmosphere(ctx, cssW, cssH, biome, game.time);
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
    g.addColorStop(0, "#2a0708");
    g.addColorStop(0.5, "#8a220f");
    g.addColorStop(1, "#ff7a2a");
  } else {
    g.addColorStop(0, "#2f8dff");
    g.addColorStop(0.5, "#8fd4ff");
    g.addColorStop(1, "#ffe2a0");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (biome === "day" || biome === "menu") {
    const sx = w * 0.78, sy = h * 0.18;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 160);
    glow.addColorStop(0, "rgba(255,244,190,0.95)");
    glow.addColorStop(0.25, "rgba(255,210,90,0.45)");
    glow.addColorStop(1, "rgba(255,200,80,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy, 160, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(time * 0.05);
    ctx.fillStyle = "rgba(255,236,170,0.12)";
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(18, 220);
      ctx.lineTo(-18, 220);
      ctx.fill();
    }
    ctx.restore();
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
    const mg = ctx.createRadialGradient(mx, my, 6, mx, my, 70);
    mg.addColorStop(0, "rgba(255,250,230,0.95)");
    mg.addColorStop(1, "rgba(180,200,255,0)");
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(mx, my, 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f4f0d8";
    ctx.beginPath(); ctx.arc(mx, my, 22, 0, Math.PI * 2); ctx.fill();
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
      ctx.strokeStyle = i === 1 ? "rgba(120,255,190,0.35)" : "rgba(140,180,255,0.28)";
      ctx.lineWidth = 16;
      ctx.stroke();
    }
  }

  drawHills(ctx, w, h, biome, camX, time);
}

function drawHills(ctx, w, h, biome, camX, time) {
  const layers = [
    { f: 0.12, amp: 46, y: h * 0.62, c: biome === "lava" ? "#4a120c" : biome === "night" ? "#16123a" : biome === "winter" ? "#9bb8d0" : "#7dcea0" },
    { f: 0.28, amp: 34, y: h * 0.72, c: biome === "lava" ? "#6e1c10" : biome === "night" ? "#22184d" : biome === "winter" ? "#d5e7f5" : "#49a86a" },
    { f: 0.48, amp: 22, y: h * 0.82, c: biome === "lava" ? "#3a0d08" : biome === "night" ? "#120e2c" : biome === "winter" ? "#f4fbff" : "#2f8a4e" }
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
    for (let x = Math.floor(cam / 70) * 70; x < cam + game.view.w + 80; x += 70) {
      drawFlower(ctx, x + 20, 558, game.time + x);
    }
  }
}

function drawTree(ctx, x, ground, time, biome) {
  ctx.fillStyle = "#6b3e22";
  ctx.fillRect(x - 6, ground - 70, 12, 70);
  const sway = Math.sin(time * 1.4) * 4;
  ctx.fillStyle = biome === "day" ? "#2f9a4e" : "#1d6b38";
  ctx.beginPath();
  ctx.ellipse(x + sway, ground - 92, 34, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.ellipse(x + sway - 8, ground - 100, 12, 8, 0, 0, Math.PI * 2);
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
  for (const p of game.level.platforms) drawPlatformShape(ctx, p, game.time, game.level.biome);
  for (const b of game.level.blocks) drawBlock(ctx, b);
  for (const s of game.level.springs) drawSpring(ctx, s);
  for (const c of game.level.checkpoints) drawCheckpoint(ctx, c, game.time);
}

function drawPlatformShape(ctx, p, time, biome) {
  const col = platformColors(p.type === "move" ? "move" : p.type);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(p.x + p.w / 2, p.y + Math.min(p.h, 22) + 8, p.w * 0.46, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  g.addColorStop(0, col.top);
  g.addColorStop(0.35, col.mid);
  g.addColorStop(1, col.dark);
  ctx.fillStyle = g;
  roundRect(ctx, p.x, p.y, p.w, Math.max(p.h, 16), 8);
  ctx.fill();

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
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    for (let x = p.x + 18; x < p.x + p.w - 10; x += 46) {
      ctx.beginPath();
      ctx.ellipse(x, p.y + 48 + ((x / 7) % 18), 10, 5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (p.type === "grass") {
    ctx.fillStyle = "#67c85a";
    for (let x = p.x + 8; x < p.x + p.w - 6; x += 14) {
      const h = 6 + Math.sin(time * 3 + x) * 2;
      ctx.beginPath();
      ctx.moveTo(x, p.y + 2);
      ctx.quadraticCurveTo(x + 2, p.y - h, x + 5, p.y + 1);
      ctx.fill();
    }
  }
  if (p.type === "night") {
    ctx.fillStyle = "rgba(170,160,255,0.55)";
    for (let x = p.x + 10; x < p.x + p.w - 8; x += 22) {
      ctx.fillRect(x, p.y + 3, 8, 2);
    }
  }
  if (p.type === "ice" && p.solid) {
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillRect(p.x, p.y, p.w, 6);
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
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  roundRect(ctx, b.x + 2, y + 4, b.w, b.h, 8);
  ctx.fill();
  ctx.fillStyle = g;
  roundRect(ctx, b.x, y, b.w, b.h, 8);
  ctx.fill();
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
    ctx.fillStyle = shade(ctx, x, y, 16, "#ffffff", "#8eb6d4");
    ctx.beginPath();
    ctx.moveTo(x - 7, ic.fallen ? y - 16 : 40);
    ctx.lineTo(x + 7, ic.fallen ? y - 16 : 40);
    ctx.lineTo(x, y + 8);
    ctx.fill();
  }
}

function drawDecals(ctx, game) {
  for (const d of game.decals) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, d.rx, d.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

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
}

function drawHero(ctx, game) {
  const p = game.player;
  if ((p.hurt > 0 || p.invuln > 0.4) && Math.floor(game.time * 18) % 2 === 0 && p.star <= 0) return;
  const cx = p.x + p.w / 2;
  const feet = p.y + p.h;
  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(p.facing * p.stretch, p.squash);
  ctx.translate(0, -p.h);

  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath();
  ctx.ellipse(0, p.h + 3, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const key = ctx.createRadialGradient(-8, 6, 2, 0, 18, 36);
  key.addColorStop(0, "rgba(255,244,214,0.16)");
  key.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = key;
  ctx.beginPath();
  ctx.arc(0, 18, 36, 0, Math.PI * 2);
  ctx.fill();

  if (p.star > 0 || p.fire || p.maxJumps > 1) {
    const glow = ctx.createRadialGradient(0, 22, 4, 0, 22, 34);
    glow.addColorStop(0, p.star > 0 ? "rgba(255,230,120,0.45)" : "rgba(255,120,60,0.28)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 22, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  const run = p.onGround ? Math.sin(p.run * 2) : 0;
  const air = !p.onGround;
  const legSwing = air ? 0.5 : run * 0.7;
  const armSwing = air ? -0.8 : -run * 0.8;

  // scarf
  ctx.fillStyle = "#ff5a45";
  ctx.beginPath();
  ctx.moveTo(-4, 16);
  ctx.quadraticCurveTo(-18 - run * 6, 20, -26 - Math.abs(p.vx) * 0.02, 28 + run * 3);
  ctx.quadraticCurveTo(-12, 24, -2, 20);
  ctx.fill();

  // back limbs
  capsule(ctx, -2, 34, Math.PI / 2 + legSwing, 14, 4.2, "#f7d2b0", "#e0b089", "#b9845c");
  capsule(ctx, -1, 48, Math.PI / 2 + legSwing * 0.4, 12, 3.8, "#3d7cff", "#2454c7", "#16357e");
  joint(ctx, -1, 46, 3.4, "#d7a57a");

  // torso
  const tg = ctx.createLinearGradient(-10, 16, 10, 36);
  tg.addColorStop(0, "#6ea2ff");
  tg.addColorStop(0.5, "#2f62d6");
  tg.addColorStop(1, "#1a3d8f");
  ctx.fillStyle = tg;
  roundRect(ctx, -10, 16, 20, 22, 8);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.ellipse(-3, 20, 5, 3, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // front leg
  capsule(ctx, 2, 34, Math.PI / 2 - legSwing, 14, 4.4, "#f7d2b0", "#e0b089", "#b9845c");
  capsule(ctx, 3, 48, Math.PI / 2 - legSwing * 0.35, 12, 4, "#4d88ff", "#2a5ad0", "#173a86");
  joint(ctx, 3, 46, 3.5, "#e0b089");
  ctx.fillStyle = "#243656";
  roundRect(ctx, -2, 58, 12, 5, 2);
  ctx.fill();

  // arms
  capsule(ctx, -8, 20, Math.PI / 2 + 0.4 + armSwing, 12, 3.4, "#f7d2b0", "#e6b892", "#c08a62");
  capsule(ctx, 8, 20, Math.PI / 2 - 0.2 - armSwing, 12, 3.6, "#ffe0c2", "#efc09a", "#c79268");
  joint(ctx, 8, 30, 3.2, "#f0c2a0");

  // head
  ctx.fillStyle = shade(ctx, 0, 8, 12, "#ffe2c4", "#d7a078");
  ctx.beginPath();
  ctx.arc(1, 8, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2a22";
  ctx.beginPath();
  ctx.ellipse(0, 1, 11, 6, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(5, 8, 3.1, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a2744";
  ctx.beginPath();
  ctx.arc(6, 8.4, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(6.6, 7.6, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b85a4a";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(4, 12, 3, 0.15, Math.PI - 0.4);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(1, 8, 11, -2.4, -0.8);
  ctx.stroke();

  ctx.restore();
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
    drawCreature(ctx, e, game.time);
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
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.beginPath();
  ctx.ellipse(0, 3, 16, 4, 0, 0, Math.PI * 2);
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
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 4, 48, 8, 0, 0, Math.PI * 2);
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

function drawGibs(ctx, game) {
  for (const g of game.gibs) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.rot);
    ctx.globalAlpha = Math.min(1, g.life);
    if (g.part === "head") {
      ctx.fillStyle = shade(ctx, 0, 0, 8, "#ffe0c8", g.color);
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      capsule(ctx, -g.w / 2, 0, 0, g.w, g.part === "torso" ? 6 : 3.5, "#fff4", g.color, "#3a1010");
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

function drawAtmosphere(ctx, w, h, biome, time) {
  const light = ctx.createLinearGradient(w * 0.15, 0, w * 0.85, h);
  if (biome === "night") {
    light.addColorStop(0, "rgba(140,170,255,0.08)");
    light.addColorStop(1, "rgba(20,10,40,0.12)");
  } else if (biome === "winter") {
    light.addColorStop(0, "rgba(210,235,255,0.12)");
    light.addColorStop(1, "rgba(40,70,110,0.08)");
  } else if (biome === "lava") {
    light.addColorStop(0, "rgba(255,120,40,0.1)");
    light.addColorStop(1, "rgba(40,0,0,0.16)");
  } else {
    light.addColorStop(0, "rgba(255,230,160,0.14)");
    light.addColorStop(0.55, "rgba(255,255,255,0.02)");
    light.addColorStop(1, "rgba(20,40,20,0.08)");
  }
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, biome === "lava" ? "rgba(40,0,0,0.28)" : "rgba(0,0,0,0.18)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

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
