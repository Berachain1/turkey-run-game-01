// Gobble Dash: a turkey escapes Thanksgiving dinner. The game runs from a
// title screen into a scrolling farmyard, barn and kitchen, chased by the
// farmer, dodging ovens and falling carving knives, and ends caught or
// escaped with a restart. `?shot=title|play|kitchen|end|escaped` composes one frozen
// frame for screenshots; `?test=flow` runs the scripted state checks.
import { Turkey, GROUND_Y } from './turkey.js';
import { Farmer } from './farmer.js';
import { Hazards } from './hazards.js';
import { drawWorld } from './world.js';
import { drawHud } from './hud.js';
import { drawTitle, drawEnd } from './render.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { stageAt, ESCAPE_METERS } from './stages.js';
import { makeRng, range } from './random.js';

const W = 1280;
const H = 800;
const PX_PER_M = 8;

// What the hit banner says, naming the hazard that cost the life.
const HIT_MESSAGES = {
  oven: 'OUCH! HIT THE OVEN — 1 life lost',
  knife: 'KNIFE! — 1 life lost',
};

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sfx = new Sfx();
    const params = new URLSearchParams(location.search);
    this.seedBase = Number(params.get('seed') || (Math.random() * 1e9) | 0);
    this.rng = makeRng(this.seedBase);
    this.state = 'title';
    this.t = 0;
    this.last = performance.now();
    this.frozen = false;
    this.best = 0;
    try {
      this.best = Number(localStorage.getItem('gobbleDashBest') || 0);
    } catch {
      this.best = 0;
    }
    this.statusEl = document.getElementById('status');
    this.reset();
    this.state = 'title';
  }

  reset() {
    this.rng = makeRng(this.seedBase);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.hazards = new Hazards();
    this.score = 0;
    this.corn = 0;
    this.meters = 0;
    this.lives = 3;
    this.stageIdx = 0;
    this.stageBonus = 0;
    this.camX = 0;
    this.shake = 0;
    this.banner = 'Stage 1 — The Farmyard';
    this.bannerT = 2.2;
    this.alert = '';
    this.alertT = 0;
    this.hitMsg = '';
    this.hitMsgT = 0;
    this.hitBox = null;
    this.floaters = [];
    this.lastHitCause = null;
    this.endCause = null;
    this.result = null;
    this.spawnAt = { knife: 45, oven: 130, hay: 95, corn: 32 };
    this.farmer.x = -320;
  }

  start() {
    this.reset();
    this.state = 'play';
    this.sfx.unlock();
    this.sfx.gobble();
    this._announce('Run! Escape the farmer and reach the woods.');
  }

  _announce(text) {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  // A hit stops the turkey's run for a moment and marks the hazard that
  // caused it, so the banner's cause is still visible next to the turkey
  // instead of scrolling away behind it.
  _hit(cause, box) {
    if (this.turkey.invulnT > 0 || this.turkey.dashT > 0) return;
    this.lives -= 1;
    this.turkey.invulnT = 1.3;
    this.turkey.stumbleT = 0.7;
    this.shake = 12;
    this.sfx.hit();
    this.lastHitCause = cause || null;
    this.hitBox = box || null;
    this.hitMsg = HIT_MESSAGES[cause] || 'OUCH! — 1 life lost';
    this.hitMsgT = 1.4;
    if (this.lives <= 0) this.endGame('outOfLives', cause);
  }

  // A grabbed corn pops a floating "+50" where it was, so the player sees
  // the corn is worth points instead of wondering what the yellow X was.
  _cornPickup(x, y) {
    this.floaters.push({ x, y: y - 12, t: 0.8, text: '+50' });
  }

  endGame(result, cause) {
    if (this.state === 'end') return;
    this.state = 'end';
    this.result = result;
    this.endCause = cause || null;
    this.best = Math.max(this.best, Math.floor(this.meters));
    try {
      localStorage.setItem('gobbleDashBest', String(this.best));
    } catch {
      // Best distance is a nicety, never a crash.
    }
    if (result === 'caught' || result === 'outOfLives') this.sfx.caught();
    else this.sfx.escaped();
    this._announce(
      result === 'caught'
        ? 'Caught by the farmer.'
        : result === 'outOfLives'
          ? 'Out of lives.'
          : 'Escaped to freedom!'
    );
  }

  _spawnAhead(stage) {
    const ahead = this.meters + 75;
    const at = (m) => 120 + m * PX_PER_M;
    while (this.spawnAt.knife < ahead) {
      this.hazards.addKnife(at(this.spawnAt.knife) + range(this.rng, 0, 60));
      this.spawnAt.knife += range(this.rng, stage.knifeEvery[0], stage.knifeEvery[1]);
    }
    while (this.spawnAt.oven < ahead) {
      this.hazards.addOven(at(this.spawnAt.oven));
      this.spawnAt.oven += range(this.rng, stage.ovenEvery[0], stage.ovenEvery[1]);
    }
    while (this.spawnAt.hay < ahead) {
      this.hazards.addHay(at(this.spawnAt.hay));
      this.spawnAt.hay += range(this.rng, stage.hayEvery[0], stage.hayEvery[1]);
    }
    while (this.spawnAt.corn < ahead) {
      const x0 = at(this.spawnAt.corn);
      for (let i = 0; i < 3; i++) {
        this.hazards.addCorn(x0 + i * 46, i % 2 === 0 ? GROUND_Y - 112 : GROUND_Y - 48);
      }
      this.spawnAt.corn += range(this.rng, stage.cornEvery[0], stage.cornEvery[1]);
    }
  }

  update(dt) {
    this.t += dt;
    if (this.input.hit('KeyM')) this.sfx.muted = !this.sfx.muted;
    if (this.state === 'title') {
      if (this.input.hit('Enter', 'Space') || this.input.wasClicked()) this.start();
      return;
    }
    if (this.state === 'end') {
      if (this.input.hit('KeyR', 'Enter', 'Space') || this.input.wasClicked()) this.start();
      return;
    }
    // Playing.
    this.sfx.unlock();
    if (this.input.hit('KeyH') && this.hazards.hayNear(this.turkey.x)) {
      this.turkey.hide();
      this.sfx.gobble();
    }
    this.turkey.update(dt, this.input, this.sfx);
    this.meters = Math.max(0, (this.turkey.x - 120) / PX_PER_M);
    const { index, stage } = stageAt(this.meters);
    if (index !== this.stageIdx) {
      this.stageIdx = index;
      this.stageBonus = index * 250;
      this.banner = `Stage ${index + 1} — ${stage.name}`;
      this.bannerT = 2.4;
      this.sfx.stageClear();
    }
    this.turkey.scared = this.farmer.state === 'chase' && this.farmer.distanceTo(this.turkey) < 520;
    if (this.farmer.update(dt, this.turkey, stage.farmerMul, this.sfx) === 'caught') {
      this.endGame('caught');
      return;
    }
    if (this.farmer.justSpotted) {
      this.alert = 'spotted';
      this.alertT = 1.3;
    }
    if (this.turkey.hidden) this.alert = 'hidden';
    else if (this.alert === 'hidden') this.alert = '';
    if (this.alertT > 0) this.alertT -= dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.hitMsgT > 0) this.hitMsgT -= dt;
    for (const f of this.floaters) f.t -= dt;
    this.floaters = this.floaters.filter((f) => f.t > 0);
    this._spawnAhead(stage);
    this.hazards.update(dt, this.turkey, this.sfx, (cause, box) => this._hit(cause, box), (x, y) => this._cornPickup(x, y));
    this.hazards.clearBehind(this.camX);
    this.corn = this.hazards.corns.filter((c) => c.taken).length;
    this.score = Math.floor(this.meters) * 10 + this.corn * 50 + this.stageBonus;
    // Smooth camera follow: the camera chases the turkey instead of
    // hard-locking to it, so a jump (especially with air carry) visibly
    // moves the turkey forward on screen and the camera catches up after
    // landing. Frozen shots never run update(), so their camX is untouched.
    const targetCamX = Math.max(0, this.turkey.x - 360);
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 4);
    if (this.camX < 0) this.camX = 0;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.meters >= ESCAPE_METERS) this.endGame('escaped');
  }

  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    const { stage } = stageAt(this.meters);
    drawWorld(ctx, stage, this.camX, this.t, W, H);
    this.hazards.drawHay(ctx, this.camX);
    this.turkey.draw(ctx, this.camX, this.t);
    this.farmer.draw(ctx, this.camX, this.t);
    this.hazards.drawRest(ctx, this.camX, this.t);
    this._drawFloaters(ctx);
    if (this.state === 'play') {
      drawHud(ctx, {
        score: this.score,
        corn: this.corn,
        meters: this.meters,
        lives: this.lives,
        dashFrac: this.turkey.dashReady() ? 1 : Math.max(0, Math.min(1, 1 - this.turkey.dashCd / 1.6)),
        stageName: stage.name,
        alert: this.alert,
        alertT: this.alertT,
        banner: this.banner,
        bannerT: this.bannerT,
        hitMsg: this.hitMsg,
        hitMsgT: this.hitMsgT,
        hitBox: this.hitBox,
        camX: this.camX,
        best: this.best,
      });
    }
    if (this.state === 'title') drawTitle(ctx, W, H, this.best, this.t);
    if (this.state === 'end') drawEnd(ctx, W, H, this.result, this.score, this.meters, this.best, this.t, this.endCause);
    ctx.restore();
  }

  _drawFloaters(ctx) {
    for (const f of this.floaters) {
      const sx = f.x - this.camX;
      const rise = (0.8 - f.t) * 36;
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.t / 0.35);
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 5;
      ctx.strokeText(f.text, sx, f.y - rise);
      ctx.fillStyle = '#facc15';
      ctx.fillText(f.text, sx, f.y - rise);
      ctx.restore();
    }
  }

  _frame(now) {
    const dt = Math.min(0.033, Math.max(0.0001, (now - this.last) / 1000));
    this.last = now;
    if (!this.frozen) this.update(dt);
    this.draw();
    this.input.endFrame();
    requestAnimationFrame((n) => this._frame(n));
  }

  composeShot(name) {
    this.frozen = true;
    this.t = 1.2;
    this.best = 312;
    if (name === 'title') {
      this.state = 'title';
      return;
    }
    this.reset();
    // Frozen shots never show the stage-intro banner: it would sit over the
    // middle of the frame (and the kitchen shot would wrongly say Stage 1).
    this.banner = '';
    this.bannerT = 0;
    if (name === 'play') {
      this.state = 'play';
      this.turkey.x = 120 + 320 * PX_PER_M;
      this.turkey.y = GROUND_Y - 118;
      this.turkey.vy = 0;
      this.turkey.onGround = false;
      this.farmer.x = this.turkey.x - 280;
      this.farmer.state = 'chase';
      this.farmer.stateT = 0.4;
      this.hazards.addOven(this.turkey.x + 430);
      this.hazards.addKnife(this.turkey.x + 320);
      this.hazards.knives[0].y = 180;
      this.hazards.addCorn(this.turkey.x + 120, GROUND_Y - 112);
      this.hazards.addCorn(this.turkey.x + 166, GROUND_Y - 112);
      this.hazards.addCorn(this.turkey.x + 212, GROUND_Y - 48);
      this.hazards.addHay(this.turkey.x - 260);
      // Show the +50 the first corn pays, so the shot teaches the pickup.
      this.floaters = [{ x: this.turkey.x + 120, y: GROUND_Y - 160, t: 0.6, text: '+50' }];
      this.meters = 320;
      this.corn = 4;
      this.score = 320 * 10 + 4 * 50;
      this.turkey.dashCd = 0.5;
      this.alert = 'spotted';
      this.alertT = 1.0;
      this.camX = Math.max(0, this.turkey.x - 360);
    } else if (name === 'kitchen') {
      this.state = 'play';
      this.meters = 1150;
      this.stageIdx = 2;
      this.stageBonus = 500;
      this.turkey.x = 120 + 1150 * PX_PER_M;
      this.turkey.dashT = 0.2;
      this.turkey.dashCd = 1.2;
      this.farmer.x = this.turkey.x - 210;
      this.farmer.state = 'chase';
      this.farmer.stateT = 0.5;
      this.hazards.addOven(this.turkey.x + 380);
      this.hazards.addKnife(this.turkey.x + 260);
      this.hazards.knives[0].y = 120;
      this.hazards.addCorn(this.turkey.x + 130, GROUND_Y - 112);
      this.hazards.addHay(this.turkey.x - 300);
      this.lives = 2;
      this.corn = 9;
      this.score = 1150 * 10 + 9 * 50 + 500;
      this.alert = 'spotted';
      this.alertT = 1.0;
      this.camX = Math.max(0, this.turkey.x - 360);
    } else if (name === 'end') {
      this.state = 'end';
      this.result = 'caught';
      this.meters = 212;
      this.score = 1840;
      this.turkey.x = 900;
      this.farmer.x = this.turkey.x - 34;
      this.farmer.state = 'chase';
      this.camX = 0;
    } else if (name === 'escaped') {
      // Bos's own winning run: 1500 m to freedom, score 15550, best 1500 m.
      // Replaces the caught end screen as the entry's fourth screenshot.
      this.state = 'end';
      this.result = 'escaped';
      this.meters = 1500;
      this.score = 15550;
      this.best = 1500;
      this.turkey.x = 900;
      this.farmer.x = this.turkey.x - 34;
      this.farmer.state = 'chase';
      this.camX = 0;
    }
  }

  runTests() {
    const out = [];
    const check = (name, pass) => out.push({ name, pass: !!pass });
    try {
      check('boots on title', this.state === 'title');
      this.start();
      check('enter starts play', this.state === 'play');
      for (let i = 0; i < 120; i++) this.update(1 / 60);
      check('turkey runs, meters and score grow', this.meters > 5 && this.score > 0);
      this.input.pressed.add('ArrowUp');
      this.update(1 / 60);
      check('jump leaves the ground', this.turkey.y < GROUND_Y || this.turkey.vy < 0);
      // A second jump press mid-air lifts the turkey again — the double
      // jump that clears an oven with room to spare.
      this.input.pressed.add('ArrowUp');
      this.update(1 / 60);
      check('double jump fires mid-air', this.turkey.vy < -500 && this.turkey.jumpsUsed === 2);
      this.input.pressed.add('ShiftLeft');
      this.update(1 / 60);
      check('dash fires', this.turkey.dashT > 0);
      this.turkey.invulnT = 0;
      this.turkey.dashT = 0;
      this.lives = 3;
      this._hit();
      check('hit costs a life', this.lives === 2);
      check('hit shows a message', this.hitMsg.length > 0 && this.hitMsgT > 0);
      this.turkey.invulnT = 0;
      this.turkey.dashT = 0;
      this.lives = 3;
      const xBeforeHit = this.turkey.x;
      // The hit test uses the oven's own size, so it stays true whatever
      // the oven measures after a retune.
      this.hazards.addOven(this.turkey.x);
      const ob = this.hazards.ovens[this.hazards.ovens.length - 1];
      this._hit('oven', { x: ob.x, y: 640 - ob.h, w: ob.w, h: ob.h });
      for (let i = 0; i < 10; i++) this.update(1 / 60);
      check('hit stumbles the turkey at the hazard', this.turkey.x === xBeforeHit);
      check('hit marks the hazard that hurt it', this.hitBox !== null && this.hitBox.x === xBeforeHit && this.hitBox.w === ob.w);
      this.turkey.invulnT = 0;
      this.turkey.dashT = 0;
      this.lives = 2;
      this._hit('knife');
      check('knife hit names the knife', this.hitMsg.includes('KNIFE') && this.lastHitCause === 'knife');
      this.turkey.invulnT = 0;
      this.turkey.dashT = 0;
      this._hit('oven');
      check('three hazard hits end out of lives, not caught', this.state === 'end' && this.result === 'outOfLives' && this.endCause === 'oven');
      this.start();
      check('restart works', this.state === 'play' && this.lives === 3);
      this.turkey.x = 120 + 1501 * PX_PER_M;
      this.update(1 / 60);
      check('reaching 1500 m ends escaped', this.state === 'end' && this.result === 'escaped');
      this.start();
      this.hazards.addHay(this.turkey.x);
      this.input.pressed.add('KeyH');
      this.update(1 / 60);
      check('H near a haystack hides the turkey', this.turkey.hidden === true);
      this.start();
      this.farmer.x = this.turkey.x - 300;
      this.update(1 / 60);
      check('farmer chases a visible turkey', this.farmer.state === 'chase');
      this.start();
      this.turkey.y = 640;
      this.farmer.x = this.turkey.x - 20;
      this.update(1 / 60);
      check('farmer catch still ends caught', this.state === 'end' && this.result === 'caught');
      this.start();
      this.turkey.invulnT = 0;
      this.turkey.dashT = 0;
      this.lives = 3;
      this.hazards.addKnife(this.turkey.x);
      const stuck = this.hazards.knives[this.hazards.knives.length - 1];
      stuck.state = 'stuck';
      stuck.y = 640 - 84;
      stuck.t = 0;
      this.update(1 / 60);
      check('stuck knife does not hurt', this.lives === 3 && this.state === 'play');
      this.start();
      this.turkey.invulnT = 0;
      this.turkey.dashT = 0;
      this.lives = 3;
      this.hazards.addKnife(this.turkey.x);
      const falling = this.hazards.knives[this.hazards.knives.length - 1];
      falling.y = 500;
      this.update(1 / 60);
      check('falling knife still hurts', this.lives === 2);
      this.start();
      this.hazards.addCorn(this.turkey.x, this.turkey.y - 40);
      this.update(1 / 60);
      check('corn pickup shows +50 floater', this.corn === 1 && this.floaters.length > 0 && this.floaters[0].text === '+50');
      // Double jump clears an oven: run at it, jump, jump again in the
      // air, and fly over without losing a life.
      this.start();
      this.turkey.invulnT = 0;
      this.turkey.dashT = 0;
      this.lives = 3;
      const ovenX = this.turkey.x + 160;
      this.hazards.addOven(ovenX);
      for (let i = 0; i < 18; i++) this.update(1 / 60);
      this.input.pressed.add('ArrowUp');
      this.update(1 / 60);
      for (let i = 0; i < 10; i++) this.update(1 / 60);
      this.input.pressed.add('ArrowUp');
      this.update(1 / 60);
      for (let i = 0; i < 50; i++) this.update(1 / 60);
      check('double jump clears the oven', this.lives === 3 && this.turkey.x > ovenX + 96);
      // A single jump clears the oven too: run at it, jump once when it
      // is a short hop ahead, and fly over without losing a life. The
      // jump fires mid-window: with jump speed 820 and gravity 2400 the
      // feet stay above the oven's top between t1 and t2 after the jump,
      // and the turkey covers that span at jump-carry speed (1.5x the
      // run speed, turkey.js), so the gap at the jump must sit between
      // the two bounds below. If those bounds cross (lo > hi) no single
      // jump can clear the oven, and this check rightly fails.
      this.start();
      this.turkey.invulnT = 0;
      this.turkey.dashT = 0;
      this.lives = 3;
      this.spawnAt.knife = 1e9;
      this.spawnAt.oven = 1e9;
      this.spawnAt.hay = 1e9;
      this.spawnAt.corn = 1e9;
      const ovenX2 = this.turkey.x + 200;
      this.hazards.addOven(ovenX2);
      const ob2 = this.hazards.ovens[this.hazards.ovens.length - 1];
      const disc = Math.sqrt(820 * 820 - 4800 * ob2.h);
      const t1 = (820 - disc) / 2400;
      const t2 = (820 + disc) / 2400;
      const airSpeed = 270 * 1.5;
      const lo = 24 + t1 * airSpeed;
      const hi = t2 * airSpeed - (ob2.w + 24);
      const gap = (lo + hi) / 2;
      const framesToGap = Math.max(0, Math.round((200 - gap) / 4.5));
      for (let i = 0; i < framesToGap; i++) this.update(1 / 60);
      this.input.pressed.add('ArrowUp');
      this.update(1 / 60);
      for (let i = 0; i < 60; i++) this.update(1 / 60);
      check('single jump clears the oven', this.lives === 3 && this.turkey.x > ovenX2 + ob2.w);
    } catch (e) {
      out.push({ name: 'no exception: ' + e.message, pass: false });
    }
    const json = JSON.stringify(out);
    const pre = document.createElement('pre');
    pre.id = 'testout';
    pre.textContent = json;
    document.body.appendChild(pre);
    document.title = 'TEST:' + json;
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__gobble = game;
const params = new URLSearchParams(location.search);
if (params.get('shot')) game.composeShot(params.get('shot'));
if (params.get('test') === 'flow') setTimeout(() => game.runTests(), 60);
requestAnimationFrame((n) => game._frame(n));
