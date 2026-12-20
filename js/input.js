function haptic() {
  try { navigator.vibrate?.(12); } catch { /* vibration is optional */ }
}

const JUMP_KEYS = new Set([" ", "arrowup", "w"]);
const SHOOT_KEYS = new Set(["shift", "x", "j", "f"]);

export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, jump: false, action: false, reload: false };
    this.jumpPressed = false;
    this.actionPressed = false;
    this.reloadPressed = false;
    this.pausePressed = false;
    this.anyPressed = false;
    this.dpadPointer = null;
    this.buttonPointers = { jump: null, action: null, reload: null };
    this.bind();
  }

  bind() {
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "spacebar"].includes(k) || SHOOT_KEYS.has(k) || k === "r") {
        e.preventDefault();
      }
      if (!this.keys.has(k)) {
        if (JUMP_KEYS.has(k)) this.jumpPressed = true;
        if (SHOOT_KEYS.has(k)) this.actionPressed = true;
        if (k === "r") this.reloadPressed = true;
        if (k === "escape" || k === "p") this.pausePressed = true;
        this.anyPressed = true;
      }
      this.keys.add(k);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => this.releaseAll());

    this.bindDpad();
    this.bindButton("jump", (on) => {
      if (on) this.jumpPressed = true;
      this.touch.jump = on;
    });
    this.bindButton("action", (on) => {
      if (on) this.actionPressed = true;
      this.touch.action = on;
    });
    this.bindButton("reload", (on) => {
      if (on) this.reloadPressed = true;
      this.touch.reload = on;
    });
  }

  releaseAll() {
    this.keys.clear();
    this.touch.left = this.touch.right = this.touch.jump = this.touch.action = this.touch.reload = false;
    this.dpadPointer = null;
    this.buttonPointers.jump = this.buttonPointers.action = this.buttonPointers.reload = null;
    document.querySelectorAll(".pad.active").forEach((el) => el.classList.remove("active"));
  }

  bindDpad() {
    const zone = document.getElementById("dpad-zone");
    if (!zone) return;
    const paint = (clientX) => {
      const rect = zone.getBoundingClientRect();
      const left = clientX < rect.left + rect.width * 0.5;
      this.touch.left = left;
      this.touch.right = !left;
      zone.querySelector('[data-btn="left"]')?.classList.toggle("active", left);
      zone.querySelector('[data-btn="right"]')?.classList.toggle("active", !left);
      this.anyPressed = true;
    };
    const clear = (e) => {
      if (this.dpadPointer !== e.pointerId) return;
      e.preventDefault();
      this.touch.left = false;
      this.touch.right = false;
      this.dpadPointer = null;
      zone.querySelectorAll(".pad").forEach((el) => el.classList.remove("active"));
    };
    zone.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.dpadPointer = e.pointerId;
      zone.setPointerCapture?.(e.pointerId);
      paint(e.clientX);
      haptic();
    });
    zone.addEventListener("pointermove", (e) => {
      if (this.dpadPointer !== e.pointerId) return;
      e.preventDefault();
      paint(e.clientX);
    });
    zone.addEventListener("pointerup", clear);
    zone.addEventListener("pointercancel", clear);
    zone.addEventListener("lostpointercapture", clear);
  }

  bindButton(name, apply) {
    const el = document.querySelector(`[data-btn="${name}"]`);
    if (!el) return;
    const down = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.buttonPointers[name] = e.pointerId;
      el.classList.add("active");
      try { el.setPointerCapture?.(e.pointerId); } catch { /* capture is optional */ }
      apply(true);
      this.anyPressed = true;
      haptic();
    };
    const up = (e) => {
      if (this.buttonPointers[name] != null && e.pointerId !== this.buttonPointers[name]) return;
      e.preventDefault();
      this.buttonPointers[name] = null;
      el.classList.remove("active");
      apply(false);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
  }

  axis() {
    let x = 0;
    if (this.keys.has("arrowleft") || this.keys.has("a") || this.touch.left) x -= 1;
    if (this.keys.has("arrowright") || this.keys.has("d") || this.touch.right) x += 1;
    return x;
  }

  jumpHeld() {
    return this.keys.has(" ") || this.keys.has("arrowup") || this.keys.has("w") || this.touch.jump;
  }

  actionHeld() {
    return this.touch.action || this.keys.has("shift") || this.keys.has("x") || this.keys.has("j") || this.keys.has("f");
  }

  consumeJump() {
    const v = this.jumpPressed;
    this.jumpPressed = false;
    return v;
  }

  consumeAction() {
    const v = this.actionPressed;
    this.actionPressed = false;
    return v;
  }

  consumeReload() {
    const v = this.reloadPressed;
    this.reloadPressed = false;
    return v;
  }

  consumePause() {
    const v = this.pausePressed;
    this.pausePressed = false;
    return v;
  }
}
