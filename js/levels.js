const G = 560;

function ground(x, w, type = "grass") {
  return { x, y: G, w, h: 160, type, solid: true };
}
function plat(x, y, w, type = "grass", extra = {}) {
  return { x, y, w, h: 18, type, oneWay: true, ...extra };
}
function block(x, y, reward) {
  return { x, y, w: 36, h: 36, reward, used: false, bump: 0 };
}
function coin(x, y) { return { x, y, taken: false, bob: Math.random() * 6 }; }
function enemy(type, x, y, range = 120) { return { type, x, y, range, origin: x }; }
function spring(x, y = G - 16) { return { x, y, w: 34, h: 16, cool: 0 }; }
function saw(x, y, r = 22) { return { x, y, r, spin: Math.random() * 6 }; }
function spikes(x, y, w) { return { x, y, w, h: 18 }; }
function check(x, y = G - 54) { return { x, y, active: false }; }
function gun(type, x, y = G - 42) { return { type, x, y, taken: false, bob: Math.random() * 6 }; }
function ammo(x, y = G - 36) { return { x, y, taken: false, bob: Math.random() * 6 }; }

export const LEVELS = [
  {
    id: 1,
    biome: "day",
    name: "Сонячна Долина",
    subtitle: "Тепле сонце, мости й перші вороги",
    width: 7600,
    height: 820,
    spawn: { x: 90, y: 500 },
    killY: 780,
    goal: { x: 7320, y: G - 92 },
    platforms: [
      ground(0, 920), ground(1060, 780), ground(1980, 640), ground(2760, 900),
      ground(3820, 520), ground(4500, 700), ground(5360, 640), ground(6160, 1440),
      plat(250, 500, 92), plat(352, 440, 92), plat(454, 380, 100),
      plat(620, 360, 110),
      { x: 920, y: 532, w: 140, h: 16, type: "wood", oneWay: true },
      { x: 1840, y: 532, w: 140, h: 16, type: "wood", oneWay: true },
      { x: 6000, y: 532, w: 160, h: 16, type: "wood", oneWay: true },
      plat(1280, 450, 120), plat(1480, 380, 120), plat(1680, 450, 110),
      plat(2140, 430, 140), plat(2360, 360, 120),
      { x: 2620, y: 500, w: 140, h: 16, type: "wood", oneWay: true },
      plat(3000, 420, 150), plat(3240, 340, 130), plat(3480, 420, 140),
      { x: 3660, y: 470, w: 160, h: 18, type: "move", oneWay: true, move: { axis: "x", amp: 70, speed: 1.3, base: 3660 } },
      plat(4040, 430, 120), plat(4240, 350, 120),
      { x: 4340, y: 500, w: 160, h: 16, type: "wood", oneWay: true },
      plat(4720, 430, 140), plat(4960, 350, 130), plat(5160, 430, 120),
      { x: 5200, y: 455, w: 150, h: 18, type: "move", oneWay: true, move: { axis: "y", amp: 46, speed: 1.6, base: 455 } },
      plat(5600, 420, 140), plat(5840, 340, 130),
      plat(6400, 430, 150), plat(6660, 360, 140), plat(6920, 430, 130)
    ],
    blocks: [
      block(700, 396, "coin"), block(652, 196, "heart"), block(1322, 286, "double"),
      block(2192, 266, "fire"), block(3056, 256, "coin"), block(4772, 266, "dash"),
      block(5652, 256, "star"), block(6456, 266, "heart")
    ],
    coins: [
      coin(180, 500), coin(220, 500), coin(260, 500), coin(460, 390), coin(650, 320),
      coin(980, 490), coin(1320, 410), coin(1520, 340), coin(1720, 410),
      coin(2060, 500), coin(2180, 390), coin(2400, 320), coin(2680, 460),
      coin(2920, 500), coin(3040, 380), coin(3280, 300), coin(3520, 380),
      coin(3720, 430), coin(4080, 390), coin(4280, 310), coin(4400, 460),
      coin(4680, 500), coin(4760, 390), coin(5000, 310), coin(5280, 410),
      coin(5520, 500), coin(5640, 380), coin(5880, 300), coin(6280, 500),
      coin(6440, 390), coin(6700, 320), coin(6960, 390), coin(7140, 500)
    ],
    enemies: [
      enemy("walker", 520, G - 34, 140), enemy("hopper", 1200, G - 32, 90),
      enemy("frog", 1680, G - 30, 70), enemy("walker", 2100, G - 34, 80),
      enemy("walker", 2900, G - 34, 160), enemy("flyer", 3300, 300, 160),
      enemy("frog", 3480, G - 30, 60), enemy("shooter", 4180, G - 46, 90),
      enemy("hopper", 4700, G - 32, 110), enemy("frog", 5080, G - 30, 70),
      enemy("shooter", 5620, G - 46, 100), enemy("walker", 6300, G - 34, 100),
      enemy("shooter", 6780, G - 46, 110), enemy("frog", 7080, G - 30, 60)
    ],
    springs: [spring(1180), spring(2500), spring(4580), spring(6080)],
    saws: [saw(1760, 500), saw(3480, 500), saw(5900, 390)],
    spikes: [spikes(1880, G - 18, 70), spikes(3720, G - 18, 64), spikes(5280, G - 18, 70)],
    checkpoints: [check(2860), check(5460)],
    weapons: [gun("pistol", 158), gun("rifle", 2060), gun("pistol", 3920), gun("rifle", 5480)],
    ammo: [ammo(700), ammo(1500), ammo(2480), ammo(3380), ammo(4480), ammo(5380), ammo(6360)],
    lava: [],
    icicles: [],
    boss: null,
    decor: "day"
  },
  {
    id: 2,
    biome: "night",
    name: "Зоряна Ніч",
    subtitle: "Світлячки, кристали й летючі тіні",
    width: 7800,
    height: 820,
    spawn: { x: 80, y: 500 },
    killY: 780,
    goal: { x: 7500, y: G - 92 },
    platforms: [
      ground(0, 640, "night"), ground(860, 420, "night"), ground(1500, 380, "night"),
      ground(2140, 460, "night"), ground(2860, 400, "night"), ground(3520, 500, "night"),
      ground(4300, 420, "night"), ground(5000, 480, "night"), ground(5760, 400, "night"),
      ground(6460, 1340, "night"),
      plat(280, 440, 120, "night"), plat(500, 360, 110, "night"),
      { x: 640, y: 470, w: 150, h: 18, type: "move", oneWay: true, move: { axis: "x", amp: 80, speed: 1.8, base: 640 } },
      plat(980, 420, 120, "night"), plat(1180, 340, 120, "night"),
      { x: 1280, y: 430, w: 140, h: 18, type: "move", oneWay: true, move: { axis: "y", amp: 50, speed: 2.1, base: 430 } },
      plat(1680, 400, 120, "night"), plat(1900, 320, 120, "night"),
      { x: 1880, y: 480, w: 160, h: 18, type: "move", oneWay: true, move: { axis: "x", amp: 90, speed: 2.0, base: 1880 } },
      { x: 2060, y: 500, w: 78, h: 16, type: "night", oneWay: true, crumble: true },
      plat(2360, 410, 130, "night"), plat(2580, 330, 120, "night"), plat(2680, 470, 140, "night"),
      plat(3040, 400, 120, "night"), plat(3260, 320, 120, "night"),
      { x: 3260, y: 470, w: 150, h: 18, type: "move", oneWay: true, move: { axis: "x", amp: 70, speed: 2.3, base: 3260 } },
      { x: 3440, y: 500, w: 78, h: 16, type: "night", oneWay: true, crumble: true },
      plat(3720, 410, 130, "night"), plat(3960, 330, 120, "night"),
      { x: 4020, y: 455, w: 150, h: 18, type: "move", oneWay: true, move: { axis: "y", amp: 55, speed: 2.0, base: 455 } },
      plat(4520, 400, 120, "night"), plat(4740, 320, 120, "night"), plat(4840, 460, 150, "night"),
      plat(5200, 410, 130, "night"), plat(5460, 330, 120, "night"),
      { x: 5480, y: 470, w: 160, h: 18, type: "move", oneWay: true, move: { axis: "x", amp: 80, speed: 2.0, base: 5480 } },
      { x: 5680, y: 500, w: 78, h: 16, type: "night", oneWay: true, crumble: true },
      plat(5960, 400, 120, "night"), plat(6180, 320, 120, "night"), plat(6280, 460, 160, "night"),
      plat(6680, 420, 140, "night"), plat(6840, 450, 110, "night"), plat(6960, 340, 130, "night"), plat(7220, 420, 120, "night")
    ],
    blocks: [
      block(322, 276, "coin"), block(1022, 256, "double"), block(1722, 236, "fire"),
      block(2406, 246, "dash"), block(3766, 246, "star"), block(4562, 236, "heart"),
      block(6002, 236, "fire"), block(7006, 176, "coin")
    ],
    coins: [
      coin(160, 500), coin(200, 500), coin(320, 400), coin(530, 320), coin(700, 430),
      coin(920, 500), coin(1020, 380), coin(1220, 300), coin(1360, 390),
      coin(1600, 500), coin(1720, 360), coin(1940, 280), coin(1980, 440),
      coin(2260, 500), coin(2400, 370), coin(2620, 290), coin(2960, 500),
      coin(3080, 360), coin(3300, 280), coin(3360, 430), coin(3640, 500),
      coin(3760, 370), coin(4000, 290), coin(4100, 410), coin(4420, 500),
      coin(4560, 360), coin(4780, 280), coin(5120, 500), coin(5240, 370),
      coin(5500, 290), coin(5560, 430), coin(5880, 500), coin(6000, 360),
      coin(6220, 280), coin(6600, 500), coin(6720, 380), coin(7000, 300), coin(7260, 380)
    ],
    enemies: [
      enemy("bat", 400, 340, 150), enemy("frog", 980, G - 30, 60),
      enemy("shooter", 1040, G - 46, 70), enemy("wisp", 1400, 300, 120),
      enemy("frog", 1760, G - 30, 70), enemy("bat", 1800, 280, 140),
      enemy("hopper", 2300, G - 32, 90), enemy("shooter", 2480, G - 46, 80),
      enemy("bat", 2700, 300, 150), enemy("frog", 3080, G - 30, 60),
      enemy("wisp", 3200, 270, 130), enemy("shooter", 3680, G - 46, 90),
      enemy("hopper", 3900, G - 32, 80), enemy("bat", 4200, 290, 160),
      enemy("frog", 4560, G - 30, 70), enemy("shooter", 5120, G - 46, 70),
      enemy("hopper", 5200, G - 32, 80), enemy("wisp", 5300, 280, 140),
      enemy("shooter", 5680, G - 46, 90), enemy("frog", 5900, G - 30, 60),
      enemy("bat", 6100, 300, 150), enemy("walker", 6700, G - 34, 120),
      enemy("shooter", 7040, G - 46, 100), enemy("frog", 7280, G - 30, 60)
    ],
    meteorZones: [
      { x: 1500, w: 280 }, { x: 2860, w: 300 }, { x: 5000, w: 320 }, { x: 6460, w: 360 }
    ],
    springs: [spring(1100), spring(2700), spring(4900), spring(6360)],
    saws: [saw(1460, 500), saw(2500, 360), saw(4200, 500), saw(6320, 500)],
    spikes: [spikes(760, G - 18, 70), spikes(2000, G - 18, 80), spikes(3400, G - 18, 70), spikes(5600, G - 18, 80)],
    checkpoints: [check(2200), check(5100)],
    weapons: [gun("pistol", 150), gun("rifle", 2140), gun("pistol", 3600), gun("rifle", 5200)],
    ammo: [ammo(620), ammo(1400), ammo(2500), ammo(3400), ammo(4500), ammo(5600), ammo(6500)],
    lava: [],
    icicles: [],
    boss: null,
    decor: "night"
  },
  {
    id: 3,
    biome: "winter",
    name: "Зимова Казка",
    subtitle: "Лід, бурульки й північне сяйво",
    width: 7800,
    height: 820,
    spawn: { x: 80, y: 500 },
    killY: 780,
    goal: { x: 7480, y: G - 92 },
    platforms: [
      ground(0, 700, "ice"), ground(860, 520, "ice"), ground(1540, 480, "ice"),
      ground(2200, 560, "ice"), ground(2940, 460, "ice"), ground(3580, 540, "ice"),
      ground(4300, 500, "ice"), ground(5000, 460, "ice"), ground(5660, 520, "ice"),
      ground(6380, 1420, "ice"),
      plat(300, 440, 130, "ice"), plat(520, 360, 120, "ice"),
      { x: 700, y: 500, w: 150, h: 16, type: "wood", oneWay: true },
      { x: 1380, y: 532, w: 160, h: 16, type: "wood", oneWay: true },
      plat(1000, 420, 130, "ice"), plat(1220, 340, 120, "ice"),
      plat(1680, 420, 130, "ice"), plat(1920, 340, 120, "ice"),
      { x: 2020, y: 455, w: 160, h: 18, type: "move", oneWay: true, move: { axis: "x", amp: 70, speed: 1.1, base: 2020 } },
      plat(2400, 420, 140, "ice"), plat(2640, 340, 120, "ice"), plat(2760, 500, 150, "ice"),
      plat(3120, 410, 130, "ice"), plat(3340, 330, 120, "ice"),
      { x: 3400, y: 470, w: 150, h: 18, type: "move", oneWay: true, move: { axis: "y", amp: 48, speed: 1.3, base: 470 } },
      plat(3780, 420, 140, "ice"), plat(4020, 340, 120, "ice"), plat(4120, 500, 150, "ice"),
      plat(4500, 410, 130, "ice"), plat(4740, 330, 120, "ice"),
      { x: 4800, y: 455, w: 160, h: 18, type: "move", oneWay: true, move: { axis: "x", amp: 75, speed: 1.25, base: 4800 } },
      plat(5180, 420, 130, "ice"), plat(5420, 340, 120, "ice"), plat(5460, 500, 160, "ice"),
      plat(5860, 410, 140, "ice"), plat(6100, 330, 120, "ice"), plat(6180, 500, 160, "ice"),
      plat(6600, 420, 140, "ice"), plat(6760, 450, 110, "ice"), plat(6880, 340, 130, "ice"), plat(7140, 420, 130, "ice")
    ],
    blocks: [
      block(346, 276, "heart"), block(1046, 256, "double"), block(1726, 256, "fire"),
      block(2452, 256, "dash"), block(3832, 256, "star"), block(4546, 246, "heart"),
      block(5912, 246, "fire"), block(6926, 176, "coin")
    ],
    coins: [
      coin(170, 500), coin(210, 500), coin(340, 400), coin(550, 320), coin(760, 460),
      coin(940, 500), coin(1040, 380), coin(1260, 300), coin(1640, 500),
      coin(1720, 380), coin(1960, 300), coin(2100, 420), coin(2320, 500),
      coin(2440, 380), coin(2680, 300), coin(3040, 500), coin(3160, 370),
      coin(3380, 290), coin(3480, 430), coin(3700, 500), coin(3820, 380),
      coin(4060, 300), coin(4420, 500), coin(4540, 370), coin(4780, 290),
      coin(4880, 420), coin(5120, 500), coin(5220, 380), coin(5460, 300),
      coin(5780, 500), coin(5900, 370), coin(6140, 290), coin(6500, 500),
      coin(6640, 380), coin(6920, 300), coin(7180, 380)
    ],
    enemies: [
      enemy("snow", 480, G - 34, 120), enemy("hopper", 1100, G - 32, 90),
      enemy("shooter", 1280, G - 46, 80), enemy("snow", 1700, G - 34, 110),
      enemy("flyer", 2100, 300, 120), enemy("shooter", 2360, G - 46, 90),
      enemy("snow", 2500, G - 34, 130), enemy("hopper", 3200, G - 32, 80),
      enemy("shooter", 3480, G - 46, 80), enemy("snow", 3800, G - 34, 120),
      enemy("flyer", 4200, 290, 140), enemy("shooter", 4480, G - 46, 90),
      enemy("hopper", 4700, G - 32, 90), enemy("snow", 5300, G - 34, 120),
      enemy("shooter", 5520, G - 46, 80), enemy("flyer", 5800, 280, 130),
      enemy("snow", 6600, G - 34, 140), enemy("shooter", 6920, G - 46, 100),
      enemy("hopper", 7100, G - 32, 100)
    ],
    springs: [spring(980), spring(2780), spring(4900), spring(6280)],
    saws: [saw(1460, 500), saw(2860, 500), saw(4210, 500), saw(5580, 500)],
    spikes: [spikes(780, G - 18, 60), spikes(1460, G - 18, 60), spikes(3480, G - 18, 70), spikes(5540, G - 18, 70)],
    checkpoints: [check(2280), check(5080)],
    weapons: [gun("pistol", 150), gun("rifle", 2200), gun("pistol", 3700), gun("rifle", 5300)],
    ammo: [ammo(640), ammo(1400), ammo(2500), ammo(3500), ammo(4500), ammo(5600), ammo(6500)],
    lava: [],
    icicles: [
      { x: 1180, y: 180, hang: 180 }, { x: 1860, y: 160, hang: 160 },
      { x: 2560, y: 170, hang: 170 }, { x: 3260, y: 150, hang: 150 },
      { x: 3960, y: 165, hang: 165 }, { x: 4660, y: 155, hang: 155 },
      { x: 5360, y: 170, hang: 170 }, { x: 6040, y: 160, hang: 160 },
      { x: 6760, y: 175, hang: 175 }
    ],
    gusts: [
      { x: 1540, w: 480, force: 70 }, { x: 3580, w: 540, force: -80 },
      { x: 5660, w: 520, force: 90 }
    ],
    boss: null,
    decor: "winter"
  },
  {
    id: 4,
    biome: "lava",
    name: "Вогняна Цитадель",
    subtitle: "Лава, пилки й фінальний бос",
    width: 8200,
    height: 820,
    spawn: { x: 80, y: 500 },
    killY: 800,
    goal: { x: 7920, y: G - 92 },
    platforms: [
      ground(0, 620, "stone"), ground(820, 360, "stone"), ground(1380, 340, "stone"),
      ground(1940, 380, "stone"), ground(2540, 320, "stone"), ground(3100, 400, "stone"),
      ground(3740, 340, "stone"), ground(4320, 360, "stone"), ground(4920, 340, "stone"),
      ground(5520, 400, "stone"), ground(6200, 2000, "stone"),
      plat(260, 430, 120, "stone"), plat(470, 350, 110, "stone"),
      { x: 620, y: 470, w: 150, h: 18, type: "move", oneWay: true, move: { axis: "x", amp: 70, speed: 1.4, base: 620 } },
      { x: 640, y: 500, w: 86, h: 16, type: "stone", oneWay: true, crumble: true },
      plat(960, 410, 120, "stone"), plat(1160, 330, 110, "stone"),
      { x: 1180, y: 455, w: 150, h: 18, type: "move", oneWay: true, swing: true, move: { axis: "x", amp: 60, speed: 1.6, base: 1180 } },
      plat(1540, 400, 120, "stone"), plat(1740, 320, 110, "stone"),
      { x: 1720, y: 470, w: 150, h: 18, type: "move", oneWay: true, move: { axis: "y", amp: 50, speed: 1.5, base: 470 } },
      plat(2140, 410, 120, "stone"), plat(2340, 330, 110, "stone"),
      { x: 2320, y: 455, w: 150, h: 18, type: "move", oneWay: true, swing: true, move: { axis: "x", amp: 70, speed: 1.3, base: 2320 } },
      { x: 2340, y: 500, w: 86, h: 16, type: "stone", oneWay: true, crumble: true },
      plat(2720, 400, 120, "stone"), plat(2920, 320, 110, "stone"), plat(2940, 490, 150, "stone"),
      plat(3300, 410, 130, "stone"), plat(3520, 330, 120, "stone"),
      { x: 3500, y: 470, w: 160, h: 18, type: "move", oneWay: true, move: { axis: "x", amp: 80, speed: 1.5, base: 3500 } },
      plat(3920, 400, 120, "stone"), plat(4120, 320, 110, "stone"),
      { x: 4080, y: 450, w: 150, h: 18, type: "move", oneWay: true, swing: true, move: { axis: "x", amp: 65, speed: 1.7, base: 4080 } },
      { x: 4100, y: 500, w: 86, h: 16, type: "stone", oneWay: true, crumble: true },
      plat(4500, 410, 120, "stone"), plat(4720, 330, 110, "stone"), plat(4760, 490, 150, "stone"),
      plat(5100, 400, 120, "stone"), plat(5320, 320, 110, "stone"),
      { x: 5260, y: 460, w: 160, h: 18, type: "move", oneWay: true, move: { axis: "y", amp: 46, speed: 1.4, base: 460 } },
      plat(5720, 410, 130, "stone"), plat(5960, 330, 120, "stone"), plat(6020, 490, 160, "stone"),
      plat(6400, 430, 180, "stone"), plat(6588, 470, 100, "stone"), plat(6700, 360, 160, "stone"),
      plat(7000, 430, 200, "stone"), plat(7220, 470, 110, "stone"), plat(7360, 360, 180, "stone")
    ],
    blocks: [
      block(302, 266, "fire"), block(1002, 246, "heart"), block(1582, 236, "dash"),
      block(2182, 246, "star"), block(3346, 246, "fire"), block(3962, 236, "heart"),
      block(4542, 246, "double"), block(5766, 246, "star")
    ],
    coins: [
      coin(160, 500), coin(200, 500), coin(300, 390), coin(500, 310), coin(680, 430),
      coin(900, 500), coin(1000, 370), coin(1200, 290), coin(1260, 420),
      coin(1480, 500), coin(1580, 360), coin(1780, 280), coin(1800, 430),
      coin(2060, 500), coin(2180, 370), coin(2380, 290), coin(2400, 420),
      coin(2660, 500), coin(2760, 360), coin(2960, 280), coin(3220, 500),
      coin(3340, 370), coin(3560, 290), coin(3580, 430), coin(3860, 500),
      coin(3960, 360), coin(4160, 280), coin(4160, 410), coin(4440, 500),
      coin(4540, 370), coin(4760, 290), coin(5040, 500), coin(5140, 360),
      coin(5360, 280), coin(5340, 420), coin(5640, 500), coin(5760, 370),
      coin(6000, 290), coin(6360, 500), coin(6480, 390), coin(6760, 320),
      coin(7080, 390), coin(7420, 320)
    ],
    enemies: [
      enemy("imp", 420, G - 34, 90), enemy("hopper", 980, G - 32, 70),
      enemy("shooter", 1120, G - 46, 70), enemy("imp", 1540, G - 34, 80),
      enemy("flyer", 1900, 290, 120), enemy("shooter", 2080, G - 46, 70),
      enemy("imp", 2300, G - 34, 80), enemy("hopper", 2800, G - 32, 70),
      enemy("shooter", 3180, G - 46, 80), enemy("imp", 3300, G - 34, 90),
      enemy("flyer", 3700, 280, 130), enemy("shooter", 3920, G - 46, 70),
      enemy("imp", 4100, G - 34, 80), enemy("hopper", 4700, G - 32, 70),
      enemy("shooter", 5080, G - 46, 80), enemy("imp", 5200, G - 34, 80),
      enemy("flyer", 5600, 290, 120), enemy("shooter", 5840, G - 46, 80),
      enemy("imp", 5900, G - 34, 90)
    ],
    springs: [spring(900), spring(2480), spring(3660), spring(4860), spring(6080)],
    saws: [saw(1280, 500), saw(1830, 500), saw(2460, 500), saw(3640, 500), saw(4240, 500), saw(5380, 500)],
    spikes: [spikes(700, G - 18, 70), spikes(1260, G - 18, 70), spikes(1820, G - 18, 70), spikes(3000, G - 18, 70), spikes(4200, G - 18, 70), spikes(5400, G - 18, 70)],
    checkpoints: [check(2000), check(4400), check(6000)],
    weapons: [gun("pistol", 150), gun("rifle", 2000), gun("pistol", 3600), gun("rifle", 5400)],
    ammo: [
      ammo(600), ammo(1300), ammo(2400), ammo(3400), ammo(4500), ammo(5600),
      ammo(6400), ammo(6680), ammo(7140), ammo(7520)
    ],
    lava: [
      { x: 620, y: 700, w: 200, h: 120 }, { x: 1180, y: 700, w: 200, h: 120 },
      { x: 1720, y: 700, w: 220, h: 120 }, { x: 2320, y: 700, w: 220, h: 120 },
      { x: 2860, y: 700, w: 240, h: 120 }, { x: 3500, y: 700, w: 240, h: 120 },
      { x: 4080, y: 700, w: 240, h: 120 }, { x: 4680, y: 700, w: 240, h: 120 },
      { x: 5260, y: 700, w: 260, h: 120 }, { x: 5920, y: 700, w: 280, h: 120 }
    ],
    icicles: [],
    geysers: [
      { x: 700 }, { x: 1260 }, { x: 1810 }, { x: 2410 }, { x: 2960 },
      { x: 3600 }, { x: 4180 }, { x: 4780 }, { x: 5360 }, { x: 6040 }
    ],
    meteorZones: [
      { x: 1940, w: 280, fire: true }, { x: 3740, w: 280, fire: true }, { x: 5520, w: 300, fire: true }
    ],
    boss: { x: 7000, y: 390, w: 128, h: 150, hp: 10, maxHp: 10 },
    arena: { x: 6280, w: 1800 },
    decor: "lava"
  }
];

export function cloneLevel(index) {
  return JSON.parse(JSON.stringify(LEVELS[index]));
}
