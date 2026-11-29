// The farmer: he patrols the farm, and once he spots the turkey he chases it,
// searches where it vanished, and corners it. Drawn with a straw hat, a
// moustache and eyes that narrow the moment the chase starts.
export class Farmer {
  constructor() {
    this.x = -300;
    this.state = 'patrol';
    this.stateT = 0;
    this.lastSeenX = 0;
    this.walkPhase = 0;
    this.speed = 0;
    this.justSpotted = false;
  }

  distanceTo(turkey) {
    return turkey.x - this.x;
  }

  update(dt, turkey, stageMul, sfx) {
    const dist = turkey.x - this.x;
    const visible = !turkey.hidden && dist > 0 && dist < 720;
    this.justSpotted = false;
    if (this.state === 'patrol') {
      this.speed = 250 * stageMul * 0.92;
      if (visible) {
        this.state = 'chase';
        this.stateT = 0;
        this.justSpotted = true;
        sfx.spotted();
      }
    } else if (this.state === 'chase') {
      this.speed = 302 * stageMul;
      this.stateT += dt;
      if (!visible || dist > 920) {
        this.state = 'search';
        this.stateT = 0;
        this.lastSeenX = turkey.x;
      }
    } else {
      // search: pace around where the turkey was last seen, then give up.
      this.stateT += dt;
      const target = this.lastSeenX + Math.sin(this.stateT * 1.4) * 150;
      const d = target - this.x;
      this.speed = Math.max(-120, Math.min(120, d * 2)) * stageMul;
      if (this.stateT > 3.2) this.state = 'patrol';
      if (visible && dist < 500) {
        this.state = 'chase';
        this.stateT = 0;
        this.justSpotted = true;
        sfx.spotted();
      }
    }
    this.x += this.speed * dt;
    this.walkPhase += dt * Math.abs(this.speed) * 0.06;
    if (visible && dist < 48 && Math.abs(turkey.y - 640) < 90) return 'caught';
    return null;
  }

  draw(ctx, camX, t) {
    const sx = this.x - camX;
    const step = Math.sin(this.walkPhase) * 9;
    const chasing = this.state === 'chase';
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(sx, 652, 36, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs: dark trousers, mid-stride.
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 8, 596);
    ctx.lineTo(sx - 8 + step, 648);
    ctx.moveTo(sx + 8, 596);
    ctx.lineTo(sx + 8 - step, 648);
    ctx.stroke();
    // Overalls.
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(sx - 20, 540, 40, 60);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(sx - 20, 540, 40, 26);
    // Shirt arms.
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(sx - 18, 548);
    ctx.lineTo(sx - 30, 578);
    ctx.moveTo(sx + 18, 548);
    ctx.lineTo(sx + 34, 572);
    ctx.stroke();
    // Head.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(sx, 512, 21, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(sx, 498, 32, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(sx - 16, 478, 32, 20);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(sx - 16, 494, 32, 5);
    // Eyes: narrow slits while chasing, round while patrolling.
    ctx.fillStyle = '#1c1c1c';
    if (chasing) {
      ctx.fillRect(sx - 12, 510, 8, 3);
      ctx.fillRect(sx + 4, 510, 8, 3);
    } else {
      ctx.beginPath();
      ctx.arc(sx - 8, 510, 3.4, 0, Math.PI * 2);
      ctx.arc(sx + 8, 510, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Moustache.
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath();
    ctx.ellipse(sx - 6, 524, 8, 3.4, -0.25, 0, Math.PI * 2);
    ctx.ellipse(sx + 6, 524, 8, 3.4, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Pitchfork in the right hand.
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx + 34, 580);
    ctx.lineTo(sx + 46, 470);
    ctx.stroke();
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + 46 + i * 7, 470);
      ctx.lineTo(sx + 46 + i * 7, 448);
      ctx.stroke();
    }
    // Spotted alert.
    if (this.justSpotted || (chasing && this.stateT < 0.9)) {
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', sx, 452 - Math.sin(t * 6) * 4);
    }
  }
}
