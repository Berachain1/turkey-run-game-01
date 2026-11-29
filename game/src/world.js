// The scenery behind the run: autumn sky, drifting clouds, rolling hills, the
// barn silhouette, and the kitchen interior for the last stage. Pure drawing,
// driven by the camera and the current stage's palette.
import { makeRng } from './random.js';
import { GROUND_Y } from './turkey.js';

const treeRng = makeRng(7);
const TREES = [];
for (let i = 0; i < 40; i++) TREES.push({ x: 500 + i * 620 + treeRng() * 260, s: 0.8 + treeRng() * 0.6 });

function skyGradient(ctx, stage) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(1, stage.skyBot);
  return g;
}

export function drawWorld(ctx, stage, camX, t, W, H) {
  ctx.fillStyle = skyGradient(ctx, stage);
  ctx.fillRect(0, 0, W, GROUND_Y);
  if (stage.name === 'The Kitchen') {
    drawKitchen(ctx, camX, t, W);
  } else {
    drawFarmSky(ctx, camX, t, W);
  }
  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, W, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const step = 90;
  const off = -(camX % step);
  for (let x = off; x < W; x += step) {
    ctx.beginPath();
    ctx.ellipse(x + 30, GROUND_Y + 42, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 62, GROUND_Y + 78, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFarmSky(ctx, camX, t, W) {
  // Sun.
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(1080 - camX * 0.02, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(253,230,138,0.35)';
  ctx.beginPath();
  ctx.arc(1080 - camX * 0.02, 110, 72, 0, Math.PI * 2);
  ctx.fill();
  // Clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 430 - camX * 0.25 + t * 8) % 1500 + 1500) % 1500 - 110;
    const cy = 90 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rolling hills.
  ctx.fillStyle = 'rgba(125,160,90,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, GROUND_Y - 70 - Math.sin((x + camX * 0.4) * 0.004) * 42);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Barn silhouette + trees.
  const barnX = 2650 - camX;
  if (barnX > -320 && barnX < W + 320) {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(barnX, GROUND_Y - 190, 220, 190);
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.moveTo(barnX - 16, GROUND_Y - 190);
    ctx.lineTo(barnX + 110, GROUND_Y - 268);
    ctx.lineTo(barnX + 236, GROUND_Y - 190);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(barnX + 88, GROUND_Y - 120, 44, 52);
  }
  for (const tr of TREES) {
    const tx = tr.x - camX * 0.6;
    if (tx < -90 || tx > W + 90) continue;
    ctx.fillStyle = '#92400e';
    ctx.fillRect(tx - 5, GROUND_Y - 78 * tr.s, 10, 78 * tr.s);
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(tx, GROUND_Y - 108 * tr.s, 42 * tr.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(tx - 22 * tr.s, GROUND_Y - 88 * tr.s, 26 * tr.s, 0, Math.PI * 2);
    ctx.arc(tx + 22 * tr.s, GROUND_Y - 88 * tr.s, 26 * tr.s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKitchen(ctx, camX, t, W) {
  // Tiled wall, a window on the farm outside, hanging pans.
  ctx.fillStyle = '#e7c9a2';
  ctx.fillRect(0, 0, W, GROUND_Y);
  ctx.strokeStyle = 'rgba(120,72,30,0.25)';
  ctx.lineWidth = 2;
  for (let y = 0; y < GROUND_Y; y += 56) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let x = -((camX * 0.3) % 112); x < W; x += 112) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
  }
  // Hanging rod: a dark metal rail across the wall, mounted at both ends.
  // Drawn before the window so the window frame covers the rail where the
  // two cross, and full-width so the pans always hang from it even as they
  // drift with their own parallax.
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 250, W, 10);
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(0, 250, W, 3);
  ctx.fillStyle = '#111827';
  ctx.fillRect(18, 244, 12, 22);
  ctx.fillRect(W - 30, 244, 12, 22);
  // Window.
  const wx = 880 - camX * 0.1;
  ctx.fillStyle = '#7c4a1e';
  ctx.fillRect(wx - 8, 92, 216, 176);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(wx, 100, 200, 160);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(wx + 150, 140, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7da05a';
  ctx.beginPath();
  ctx.ellipse(wx + 100, 260, 110, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hanging pans: each pan hangs by its HANDLE from the rod — the handle
  // points straight up from the pan body to the rail, and the hook goes
  // through the hole at the end of the handle, never into the pan body.
  for (let i = 0; i < 3; i++) {
    const px = 180 + i * 150 - (camX * 0.05 % 60);
    // Handle: a vertical grip from the top of the pan body up to the rod.
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(px - 5, 280, 10, 24);
    // Hole at the end of the handle: a small ring the hook passes through.
    ctx.fillStyle = '#e7c9a2';
    ctx.beginPath();
    ctx.arc(px, 274, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Hook from the rod down through the hole in the handle.
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, 258);
    ctx.lineTo(px, 274);
    ctx.stroke();
    // Pan body: filled metal disc with a bright rim and an inner ring.
    ctx.fillStyle = '#4b5563';
    ctx.beginPath();
    ctx.arc(px, 330, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, 330, 21, 0, Math.PI * 2);
    ctx.stroke();
  }
}
