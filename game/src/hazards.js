// Every danger and treat in the run: ovens to jump, carving knives that fall
// from the sky, fences to clear, corn to grab and haystacks to hide in.
// Each one knows how to draw itself and how it touches the turkey.
export function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// A corn cob that reads as corn at a glance: a golden cob with rows of
// kernels, green husk leaves wrapping its foot and a little stalk. Drawn
// at scale s around (x, y); the same shape serves the world corn and the
// small HUD icon, so the pickup never looks like a yellow X again.
export function drawCornCob(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Husk leaves wrapping the foot of the cob.
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.moveTo(-12, 6);
  ctx.quadraticCurveTo(-20, 22, -8, 30);
  ctx.quadraticCurveTo(-6, 16, -4, 8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, 6);
  ctx.quadraticCurveTo(20, 22, 8, 30);
  ctx.quadraticCurveTo(6, 16, 4, 8);
  ctx.closePath();
  ctx.fill();
  // Golden cob, slightly tapered toward the tip.
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(0, -2, 11, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kernel rows, clipped to the cob so no dot escapes its edge.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -2, 11, 19, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#eab308';
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col <= 1; col++) {
      ctx.beginPath();
      ctx.arc(col * 6, -16 + row * 9, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Pale tip and a short stalk peeking between the leaves.
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.ellipse(0, -20, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#166534';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.lineTo(0, 34);
  ctx.stroke();
  ctx.restore();
}

export class Hazards {
  constructor() {
    this.ovens = [];
    this.knives = [];
    this.fences = [];
    this.corns = [];
    this.hays = [];
  }

  count() {
    return this.ovens.length + this.knives.length + this.fences.length + this.corns.length + this.hays.length;
  }

  clearBehind(camX) {
    const keep = (arr) => arr.filter((o) => o.x > camX - 260);
    this.ovens = keep(this.ovens);
    this.knives = keep(this.knives);
    this.fences = keep(this.fences);
    this.corns = keep(this.corns);
    this.hays = keep(this.hays);
  }

  addOven(x) {
    this.ovens.push({ x, w: 96, h: 118 });
  }

  addFence(x) {
    this.fences.push({ x, w: 62, h: 56 });
  }

  addCorn(x, y) {
    this.corns.push({ x, y, taken: false });
  }

  addHay(x) {
    this.hays.push({ x, w: 140, h: 96 });
  }

  addKnife(x) {
    this.knives.push({ x, y: -70, vy: 940, state: 'falling', t: 0 });
  }

  hayNear(x) {
    for (const h of this.hays) {
      if (Math.abs(x - (h.x + h.w / 2)) < 110) return h;
    }
    return null;
  }

  // Only a knife still falling can hurt: one stuck in the ground is scenery
  // the turkey runs past. Corn calls onCorn(x, y) when taken so the game
  // can show the +50 where it was grabbed.
  update(dt, turkey, sfx, onHit, onCorn) {
    for (const k of this.knives) {
      if (k.state === 'falling') {
        k.y += k.vy * dt;
        if (k.y >= 640 - 84) {
          k.y = 640 - 84;
          k.state = 'stuck';
          k.t = 0;
        }
      } else {
        k.t += dt;
        if (k.t > 1.4) k.state = 'gone';
      }
    }
    this.knives = this.knives.filter((k) => k.state !== 'gone');
    if (turkey.invulnT > 0 || turkey.dashT > 0) return;
    const tb = turkey.box();
    for (const o of this.ovens) {
      if (overlap(tb, { x: o.x, y: 640 - o.h, w: o.w, h: o.h })) {
        onHit('oven', { x: o.x, y: 640 - o.h, w: o.w, h: o.h });
        return;
      }
    }
    for (const f of this.fences) {
      if (overlap(tb, { x: f.x, y: 640 - f.h, w: f.w, h: f.h })) {
        onHit('fence', { x: f.x, y: 640 - f.h, w: f.w, h: f.h });
        return;
      }
    }
    for (const k of this.knives) {
      // The hitbox follows the drawn blade: 16 px wide, from the knife's
      // tip down to where it sticks, never the wider box it used to be.
      if (k.state === 'falling' && overlap(tb, { x: k.x, y: k.y, w: 16, h: 84 })) {
        onHit('knife', { x: k.x, y: k.y, w: 16, h: 84 });
        return;
      }
    }
    for (const c of this.corns) {
      if (!c.taken && Math.abs(turkey.x - c.x) < 46 && Math.abs(turkey.y - 40 - c.y) < 52) {
        c.taken = true;
        sfx.pickup();
        if (onCorn) onCorn(c.x, c.y);
      }
    }
  }

  drawHay(ctx, camX) {
    for (const h of this.hays) {
      const sx = h.x - camX;
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.moveTo(sx, 640);
      ctx.quadraticCurveTo(sx + h.w / 2, 640 - h.h - 26, sx + h.w, 640);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b9822e';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const lx = sx + 16 + i * 19;
        ctx.beginPath();
        ctx.moveTo(lx, 640 - 12);
        ctx.quadraticCurveTo(lx + 6, 600 - i * 4, lx + 2, 566 + i * 3);
        ctx.stroke();
      }
    }
  }

  drawRest(ctx, camX, t) {
    for (const o of this.ovens) {
      const sx = o.x - camX;
      ctx.fillStyle = '#374151';
      ctx.fillRect(sx, 640 - o.h, o.w, o.h);
      ctx.fillStyle = '#111827';
      ctx.fillRect(sx + 10, 640 - o.h + 14, o.w - 20, 62);
      const glow = 0.55 + Math.sin(t * 5 + o.x) * 0.25;
      ctx.fillStyle = `rgba(249,115,22,${glow})`;
      ctx.fillRect(sx + 16, 640 - o.h + 20, o.w - 32, 50);
      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OVEN', sx + o.w / 2, 640 - o.h + 92);
      ctx.fillStyle = '#6b7280';
      ctx.fillRect(sx + o.w / 2 - 4, 640 - o.h - 22, 8, 24);
    }
    for (const f of this.fences) {
      const sx = f.x - camX;
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(sx, 640 - f.h, 8, f.h);
      ctx.fillRect(sx + f.w - 8, 640 - f.h, 8, f.h);
      ctx.fillRect(sx, 640 - f.h + 8, f.w, 9);
      ctx.fillRect(sx, 640 - f.h + 30, f.w, 9);
    }
    for (const k of this.knives) {
      const sx = k.x - camX;
      if (k.state === 'falling') {
        ctx.fillStyle = 'rgba(220,38,38,0.35)';
        ctx.beginPath();
        ctx.ellipse(sx + 7, 640, 26, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const alpha = k.state === 'stuck' ? Math.max(0.25, 1 - k.t * 0.5) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#d1d5db';
      ctx.beginPath();
      ctx.moveTo(sx, k.y);
      ctx.lineTo(sx + 16, k.y + 14);
      ctx.lineTo(sx + 16, k.y + 62);
      ctx.lineTo(sx + 7, k.y + 84);
      ctx.lineTo(sx, k.y + 62);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(sx + 3, k.y - 16, 10, 18);
      ctx.restore();
    }
    for (const c of this.corns) {
      if (c.taken) continue;
      const sx = c.x - camX;
      const bob = Math.sin(t * 3 + c.x) * 4;
      drawCornCob(ctx, sx, c.y + bob, 1);
    }
  }
}
