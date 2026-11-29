// The in-play HUD: score and corn (labelled CORN) top-left, the escape
// progress bar and stage top-center, lives top-right, dash meter
// bottom-left, and the alerts that tell the player the farmer spotted
// them or that they are safely hidden.
function heart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 6);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ef4444' : 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function cornIcon(ctx, x, y) {
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(x, y, 6, 9, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 4);
  ctx.lineTo(x + 4, y + 4);
  ctx.moveTo(x + 4, y - 4);
  ctx.lineTo(x - 4, y + 4);
  ctx.stroke();
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 7);
  ctx.lineTo(x, y + 14);
  ctx.lineTo(x + 5, y + 7);
  ctx.closePath();
  ctx.fill();
}

export function drawHud(ctx, g) {
  const W = 1280;
  ctx.fillStyle = 'rgba(20,12,4,0.55)';
  ctx.fillRect(0, 0, W, 64);
  ctx.textBaseline = 'alphabetic';
  // Score + corn, top-left.
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${g.score}`, 20, 32);
  cornIcon(ctx, 30, 50);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${g.corn}`, 42, 57);
  const cornW = ctx.measureText(`${g.corn}`).width;
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('CORN', 50 + cornW, 57);
  // Escape progress, top-center.
  const bx = 400;
  const bw = 480;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(bx, 20, bw, 14);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(bx, 20, bw * Math.min(1, g.meters / 1500), 14);
  ctx.fillStyle = '#fff';
  ctx.fillRect(bx + bw / 3 - 1, 16, 3, 22);
  ctx.fillRect(bx + (bw * 2) / 3 - 1, 16, 3, 22);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${g.stageName}  ·  ${Math.floor(g.meters)} m / 1500 m`, bx + bw / 2, 56);
  // Lives, top-right.
  for (let i = 0; i < 3; i++) {
    heart(ctx, 1150 + i * 42, 34, 1.5, i < g.lives);
  }
  // Dash meter, bottom-left.
  ctx.fillStyle = 'rgba(20,12,4,0.55)';
  ctx.fillRect(18, 748, 196, 34);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DASH [SHIFT]', 26, 770);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(118, 758, 84, 10);
  ctx.fillStyle = g.dashFrac >= 1 ? '#22c55e' : '#f59e0b';
  ctx.fillRect(118, 758, 84 * g.dashFrac, 10);
  // Best escape, bottom-right.
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`BEST ${Math.floor(g.best)} m`, W - 20, 770);
  // Alerts.
  if (g.alert === 'spotted' && g.alertT > 0) {
    const blink = Math.floor(g.alertT * 6) % 2 === 0;
    ctx.fillStyle = blink ? '#ef4444' : '#fca5a5';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPOTTED! RUN!', W / 2, 150);
  }
  if (g.alert === 'hidden') {
    ctx.fillStyle = 'rgba(34,197,94,0.9)';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN — the farmer cannot see you', W / 2, 148);
  }
  // Hit banner: a big centred pill naming what hurt the turkey, mid-screen
  // below the stage banner (y 320) and the spotted alert (y 150).
  if (g.hitMsg && g.hitMsgT > 0) {
    const alpha = Math.min(1, g.hitMsgT * 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(g.hitMsg).width;
    const pw = tw + 64;
    const ph = 68;
    const px = W / 2 - pw / 2;
    const py = 440 - ph / 2;
    ctx.fillStyle = 'rgba(20,8,4,0.82)';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 16);
    ctx.fill();
    ctx.fillStyle = '#fca5a5';
    ctx.fillText(g.hitMsg, W / 2, 440 + 12);
    ctx.restore();
  }
  // Hit highlight: a flashing red outline around the hazard that just
  // cost a life, so the banner's cause is visible next to the turkey
  // instead of floating over empty ground.
  if (g.hitMsg && g.hitMsgT > 0 && g.hitBox) {
    const sx = g.hitBox.x - g.camX;
    const sy = g.hitBox.y;
    const flash = Math.floor(g.hitMsgT * 8) % 2 === 0;
    ctx.save();
    ctx.globalAlpha = flash ? 1 : 0.45;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(sx - 6, sy - 6, g.hitBox.w + 12, g.hitBox.h + 12, 8);
    ctx.stroke();
    if (sy > 494) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 6;
      ctx.strokeText('!', sx + g.hitBox.w / 2, sy - 14);
      ctx.fillText('!', sx + g.hitBox.w / 2, sy - 14);
    }
    ctx.restore();
  }
  if (g.bannerT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, g.bannerT);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 6;
    ctx.strokeText(g.banner, W / 2, 320);
    ctx.fillText(g.banner, W / 2, 320);
    ctx.restore();
  }
}
