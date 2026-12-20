function haptic() {
  try { navigator.vibrate?.(12); } catch { /* vibration is optional */ }
}

export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, jump: false, action: false };
    this.jumpPressed = false;
    this.actionPressed = false;
    this.pausePressed = false;
    this.anyPressed = false;
    this.dpadPointer = null;
    this.bind();
  }

  bind() {
    window.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Spacebar"].includes(e.key)) e.preventDefault();
      const k = e.key.toLowerCase();
      if (!this.keys.has(k)) {
        if (k === " " || k === "arrowup" || k === "w") this.jumpPressed = true;
        if (k === "shift" || k === "x" || k === "j") this.actionPressed = true;
        if (k === "escape" || k === "p") this.pausePressed = true;
        this.anyPressed = true;
      }
      this.keys.add(k);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => this.releaseAll());

    this.bindDpad();
    this.bindButton("jump", (on) => {
      if (on && !this.touch.jump) this.jumpPressed = true;
      this.touch.jump = on;
    });
    this.bindButton("action", (on) => {
      if (on && !this.touch.action) this.actionPressed = true;
      this.touch.action = on;
    });
  }

  releaseAll() {
    this.keys.clear();
    this.touch.left = this.touch.right = this.touch.jump = this.touch.action = false;
    this.dpadPointer = null;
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
    const clear = () => {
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
    const end = (e) => {
      if (this.dpadPointer !== e.pointerId) return;
      e.preventDefault();
      clear();
    };
    zone.addEventListener("pointerup", end);
    zone.addEventListener("pointercancel", end);
  }

  bindButton(name, apply) {
    const el = document.querySelector(`[data-btn="${name}"]`);
    if (!el) return;
    const down = (e) => {
      e.preventDefault();
      el.classList.add("active");
      el.setPointerCapture?.(e.pointerId);
      apply(true);
      this.anyPressed = true;
      haptic();
    };
    const up = (e) => {
      e.preventDefault();
      el.classList.remove("active");
      apply(false);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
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

  consumePause() {
    const v = this.pausePressed;
    this.pausePressed = false;
    return v;
  }
}
