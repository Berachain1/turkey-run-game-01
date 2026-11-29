// Keyboard + mouse input for Gobble Dash. Tracks held keys and edge presses
// (a press counts once until the frame ends), plus pointer position and clicks.
export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this._onDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    };
    this._onUp = (e) => {
      this.held.delete(e.code);
    };
    this._onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / Math.max(1, r.width));
      this.mouseY = (e.clientY - r.top) * (canvas.height / Math.max(1, r.height));
    };
    this._onClick = (e) => {
      this._onMove(e);
      this.clicked = true;
    };
    window.addEventListener('keydown', this._onDown);
    window.addEventListener('keyup', this._onUp);
    canvas.addEventListener('pointermove', this._onMove);
    canvas.addEventListener('pointerdown', this._onClick);
  }

  down(...codes) {
    return codes.some((c) => this.held.has(c));
  }

  hit(...codes) {
    for (const c of codes) {
      if (this.pressed.has(c)) {
        this.pressed.delete(c);
        return true;
      }
    }
    return false;
  }

  anyKey() {
    return this.held.size > 0;
  }

  wasClicked() {
    const c = this.clicked;
    this.clicked = false;
    return c;
  }

  endFrame() {
    this.pressed.clear();
  }
}
