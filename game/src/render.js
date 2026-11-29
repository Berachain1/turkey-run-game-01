// Title and end screens for Gobble Dash, plus the little rounded-rectangle
// helper the panels share. The title shows the turkey hero and the farmer
// peeking in from the side; the end screens say plainly whether the run
// ended caught or escaped.
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function turkeyFace(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#7c4a1e';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.38 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-30, -6, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 40, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.arc(26, -34, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(22, -54, 5.5, 0, Math.PI * 2);
  ctx.arc(31, -56, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(33, -38, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(36, -38, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(44, -36);
  ctx.lineTo(66, -29);
  ctx.lineTo(44, -22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(46, -18, 5.5, 10, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function blink(t) {
  return Math.floor(t * 1.6) % 2 === 0;
}

export function drawTitle(ctx, W, H, best, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(60,28,4,0.55)');
  g.addColorStop(0.55, 'rgba(60,28,4,0.25)');
  g.addColorStop(1, 'rgba(60,28,4,0.6)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  turkeyFace(ctx, 1010, 560, 1.7);
  // The farmer peeking in from the left edge.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(84, 620, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(84, 592, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(58, 560, 52, 32);
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(72, 618, 5, 0, Math.PI * 2);
  ctx.arc(98, 618, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.beginPath();
  ctx.ellipse(78, 634, 12, 5, -0.25, 0, Math.PI * 2);
  ctx.ellipse(92, 634, 12, 5, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  const titleGrad = ctx.createLinearGradient(0, 150, 0, 260);
  titleGrad.addColorStop(0, '#fde68a');
  titleGrad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = titleGrad;
  ctx.font = 'bold 104px sans-serif';
  ctx.fillText('GOBBLE DASH', W / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText("A turkey's great escape from Thanksgiving dinner", W / 2, 300);
  // The goal, in plain words: where to run, what to dodge, and what the
  // yellow corn is worth, so no pickup is a mystery.
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Run 1500 m to the woods — 3 lives.', W / 2, 340);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText("Jump the ovens and fences, dodge the falling knives, don't let the farmer catch you.", W / 2, 372);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Yellow corn = +50 points each — optional, grab it if you like.', W / 2, 404);
  ctx.fillStyle = 'rgba(20,12,4,0.72)';
  rr(ctx, W / 2 - 330, 420, 660, 186, 18);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('ARROWS / WASD — move and jump', W / 2, 458);
  ctx.fillText('Press jump twice in the air — double jump', W / 2, 492);
  ctx.fillText('SHIFT or CLICK — dash', W / 2, 526);
  ctx.fillText('H near a haystack — hide from the farmer', W / 2, 560);
  const show = blink(t);
  ctx.fillStyle = show ? '#fff' : '#fcd34d';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('Press ENTER or click to play', W / 2, 646);
  if (best > 0) {
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`Best escape: ${Math.floor(best)} m`, W / 2, 704);
  }
}

// What the out-of-lives end screen says, naming the hazard that finished
// the run. The 'at X m' suffix is added by drawEnd.
const OUT_OF_LIVES_LINES = {
  oven: 'The oven got you one time too many',
  knife: 'The third knife finished the run',
  fence: 'The fence tripped you for the last time',
};

export function drawEnd(ctx, W, H, result, score, meters, best, t, cause) {
  ctx.fillStyle = result === 'escaped' ? 'rgba(16,60,24,0.82)' : 'rgba(64,10,10,0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  if (result === 'escaped') {
    turkeyFace(ctx, W / 2, 330, 1.4);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 96px sans-serif';
    ctx.fillText('ESCAPED!', W / 2, 180);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`You made it ${Math.floor(meters)} m to freedom!`, W / 2, 480);
  } else if (result === 'outOfLives') {
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 96px sans-serif';
    ctx.fillText('OUT OF LIVES!', W / 2, 180);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`${OUT_OF_LIVES_LINES[cause] || 'Three hits ended the run'} at ${Math.floor(meters)} m.`, W / 2, 300);
    ctx.font = '26px sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('So close — one more run and the woods are yours.', W / 2, 348);
  } else {
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 96px sans-serif';
    ctx.fillText('CAUGHT!', W / 2, 180);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`The farmer got you at ${Math.floor(meters)} m.`, W / 2, 300);
    ctx.font = '26px sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('So close — one more run and the woods are yours.', W / 2, 348);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`Score ${score}`, W / 2, 540);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`Best escape: ${Math.floor(best)} m`, W / 2, 588);
  const show = blink(t);
  ctx.fillStyle = show ? '#fff' : '#fcd34d';
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText('Press R or click to run again', W / 2, 668);
}
