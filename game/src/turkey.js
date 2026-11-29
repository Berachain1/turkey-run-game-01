// The turkey: Gobble Dash's hero. Runs, jumps, dashes and hides, drawn with a
// big expressive face — wide eyes, orange beak, red wattle — because the
// player has to read its panic at a glance.
export const GROUND_Y = 640;
const GRAVITY = 2400;
const JUMP_V = -820;
const RUN_SPEED = 270;

export class Turkey {
  constructor() {
    this.x = 120;
    this.y = GROUND_Y;
    this.vy = 0;
    this.onGround = true;
    this.jumpsUsed = 0;
    this.facing = 1;
    this.legPhase = 0;
    this.dashT = 0;
    this.dashCd = 0;
    this.invulnT = 0;
    this.stumbleT = 0;
    this.hidden = false;
    this.hiddenT = 0;
    this.scared = false;
    this.speed = RUN_SPEED;
  }

  dashReady() {
    return this.dashCd <= 0;
  }

  box() {
    return { x: this.x - 24, y: this.y - 76, w: 48, h: 76 };
  }

  update(dt, input, sfx) {
    if (this.stumbleT > 0) this.stumbleT -= dt;
    if (this.hidden) {
      this.hiddenT += dt;
      if (input.hit('KeyH', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space') || input.wasClicked()) {
        this.hidden = false;
        this.hiddenT = 0;
      }
      return;
    }
    let speed = RUN_SPEED;
    if (input.down('ArrowLeft', 'KeyA')) speed = 185;
    if (input.down('ArrowRight', 'KeyD')) speed = 325;
    if (this.dashT > 0) {
      speed *= 2.2;
      this.dashT -= dt;
    }
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.invulnT > 0) this.invulnT -= dt;
    if (input.hit('ShiftLeft', 'ShiftRight') || input.wasClicked()) {
      if (this.dashCd <= 0) {
        this.dashT = 0.35;
        this.dashCd = 1.6;
        sfx.dash();
      }
    }
    // Double jump: one press on the ground, a second press in the air for
    // a second lift (~0.9x the first), so an oven is cleared with room to
    // spare instead of clipping its top edge. The air jump resets on landing.
    if (input.hit('ArrowUp', 'KeyW', 'Space')) {
      if (this.onGround) {
        this.vy = JUMP_V;
        this.onGround = false;
        this.jumpsUsed = 1;
      } else if (this.jumpsUsed < 2) {
        this.vy = JUMP_V * 0.9;
        this.jumpsUsed = 2;
      }
    }
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      this.jumpsUsed = 0;
    }
    // Jump carry: while airborne the turkey covers 1.5x the ground, so a
    // single jump carries it over an oven instead of dropping it onto the
    // far edge. The double jump gets the same carry. (The jump's height
    // was never the problem — its horizontal reach was.)
    if (!this.onGround) speed *= 1.5;
    this.speed = speed;
    // A stumble freezes the run in place, so the turkey is still next to
    // the hazard that hurt it while the hit banner is up.
    if (this.stumbleT <= 0) {
      this.x += speed * dt;
      this.legPhase += dt * speed * 0.055;
    }
  }

  hide() {
    this.hidden = true;
    this.hiddenT = 0;
  }

  draw(ctx, camX, t) {
    const sx = this.x - camX;
    if (this.hidden) {
      // Only the eyes and beak peek out of the haystack.
      const bob = Math.sin(t * 2.2) * 2;
      ctx.fillStyle = '#5a3a1a';
      ctx.beginPath();
      ctx.ellipse(sx, this.y - 88 + bob, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(sx - 9, this.y - 92 + bob, 7, 0, Math.PI * 2);
      ctx.arc(sx + 9, this.y - 92 + bob, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c1c1c';
      ctx.beginPath();
      ctx.arc(sx - 8, this.y - 92 + bob, 3.2, 0, Math.PI * 2);
      ctx.arc(sx + 10, this.y - 92 + bob, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(sx - 4, this.y - 84 + bob);
      ctx.lineTo(sx + 14, this.y - 80 + bob);
      ctx.lineTo(sx - 4, this.y - 76 + bob);
      ctx.closePath();
      ctx.fill();
      return;
    }
    if (this.invulnT > 0 && Math.floor(t * 14) % 2 === 0) return; // blink while hurt
    const run = this.onGround ? Math.sin(this.legPhase) * 7 : 3;
    const eyeW = this.scared ? 11 : 8.5;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(sx, GROUND_Y + 12, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail feathers, fanned behind.
    ctx.fillStyle = '#7c4a1e';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(sx - 26, this.y - 52);
      ctx.rotate(i * 0.38 - 0.5);
      ctx.beginPath();
      ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#a16207';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(sx - 26, this.y - 52);
      ctx.rotate(i * 0.38 - 0.5);
      ctx.beginPath();
      ctx.ellipse(-13, 0, 15, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 8, this.y - 22);
    ctx.lineTo(sx - 8 + run, this.y - 2);
    ctx.moveTo(sx + 8, this.y - 22);
    ctx.lineTo(sx + 8 - run, this.y - 2);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(sx, this.y - 46, 34, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9713a';
    ctx.beginPath();
    ctx.ellipse(sx + 4, this.y - 40, 24, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing: it flaps hard while the turkey is airborne, so every jump
    // reads as a bird flying, and rests folded while it runs on the ground.
    ctx.save();
    ctx.translate(sx - 4, this.y - 50);
    const flap = this.onGround ? -0.35 : -0.15 + Math.sin(t * 20) * 0.85;
    ctx.rotate(flap);
    ctx.fillStyle = '#6d4423';
    ctx.beginPath();
    ctx.ellipse(-10, 0, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a1e';
    ctx.beginPath();
    ctx.ellipse(-22, 3, 8, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Head.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.arc(sx + 20, this.y - 84, 19, 0, Math.PI * 2);
    ctx.fill();
    // Comb.
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(sx + 16, this.y - 102, 5, 0, Math.PI * 2);
    ctx.arc(sx + 24, this.y - 104, 5, 0, Math.PI * 2);
    ctx.fill();
    // Eye: big and white, pupil looking where the turkey runs.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(sx + 26, this.y - 88, eyeW, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(sx + 26 + this.facing * 3, this.y - 88, 4, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(sx + 36, this.y - 86);
    ctx.lineTo(sx + 56, this.y - 80);
    ctx.lineTo(sx + 36, this.y - 74);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(sx + 38, this.y - 70, 5, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Dash speed lines.
    if (this.dashT > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const ly = this.y - 30 - i * 18;
        ctx.beginPath();
        ctx.moveTo(sx - 40, ly);
        ctx.lineTo(sx - 78 - i * 12, ly);
        ctx.stroke();
      }
    }
  }
}
