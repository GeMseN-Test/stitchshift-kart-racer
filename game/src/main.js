// main.js — boot, input (keyboard + mouse), fixed-step loop, event wiring.
// ?seed=N fixes the race; ?shot=grid|drift|needle|finish stages a screenshot.
import { W, H, MAX_SPEED, clamp } from './config.js';
import { createRace, updateParticles, burst } from './state.js';
import { updateRace } from './physics.js';
import { useItem } from './items.js';
import { render } from './render.js';
import { drawHUD, drawTitle, drawResults, START_BUTTON, ITEM_SLOT } from './hud.js';
import { GameAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
let state = createRace(seed);
const audio = new GameAudio();

const keys = new Set();
const mouse = { down: false, x: W / 2, y: H / 2 };
let paused = false;

function announce(msg) { if (status) status.textContent = msg; }

function startRace() {
  audio.ensure();
  state = createRace(seed);
  state.phase = 'countdown';
  state.countdown = 3.999;
  paused = false;
  announce('Race starting. Twelve racers, three laps. You start twelfth.');
}
function toTitle() {
  state = createRace(seed);
  state.phase = 'title';
  paused = false;
}

function input() {
  let steer = 0;
  if (keys.has('arrowleft') || keys.has('a')) steer -= 1;
  if (keys.has('arrowright') || keys.has('d')) steer += 1;
  if (mouse.down && state.phase === 'race') {
    // Hold the mouse and lean toward it to steer.
    steer = clamp((mouse.x - W / 2) / (W * 0.28), -1, 1);
  }
  return {
    steer,
    up: keys.has('arrowup') || keys.has('w'),
    down: keys.has('arrowdown') || keys.has('s'),
    drift: keys.has(' '),
  };
}

function handleEvents(events) {
  for (const event of events) {
    audio.play(event);
    if (event.type === 'go') announce('Go! Lap 1 of 3.');
    if (event.type === 'lap') announce(`Lap ${event.lap} of 3. Position ${state.position} of 12.`);
    if (event.type === 'itemReady') announce(`Item ready: ${event.item}. Press E to use it.`);
    if (event.type === 'finish') announce(`Finished ${event.position} of 12.`);
    if (event.type === 'spark') {
      state.particles.push({
        x: W / 2 + (state.rng() - 0.5) * 220, y: H - 24,
        vx: (state.rng() - 0.5) * 160, vy: -60 - state.rng() * 120,
        life: 0.4, age: 0, colour: '#ffd23f', size: 4, confetti: false, rot: 0,
      });
    }
    if (event.type === 'hitPlayer') burst(state, W / 2, H - 170, '#ff58ad', 18, 1.1);
  }
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (shot) { draw(); return; }
  if (!paused) {
    accumulator += dt;
    const step = 1 / 60;
    while (accumulator >= step) {
      accumulator -= step;
      const events = [];
      const before = state.racers[0].progress;
      updateRace(state, step, input(), events);
      handleEvents(events);
      updateParticles(state, step);
      // Parallax scroll follows how much road the kart ate.
      const moved = state.racers[0].progress - before;
      const curve = state.track.segments[
        Math.floor(((state.racers[0].progress % state.track.trackLength) + state.track.trackLength)
          % state.track.trackLength / 200) % state.track.segments.length].curve;
      state.skyScroll += curve * moved * 0.000012;
      state.hillScroll += curve * moved * 0.00002;
      state.mirror = keys.has('q');
    }
    audio.setEngine(state.player.speed / MAX_SPEED, state.phase === 'race');
  }
  draw();
}

function draw() {
  render(state, ctx);
  if (state.phase === 'title') drawTitle(state, ctx);
  else if (state.phase === 'finished' && !shot) { drawHUD(state, ctx); drawResults(state, ctx); }
  else drawHUD(state, ctx);
  if (paused) {
    ctx.fillStyle = 'rgba(42,24,44,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff1d6';
    ctx.fillText('PAUSED', W / 2, H / 2 - 30);
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText('Esc to resume · R to restart · M mute', W / 2, H / 2 + 34);
  }
}

addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  if (e.repeat) return;
  keys.add(key);
  audio.ensure();
  if (key === 'enter' && state.phase === 'title') startRace();
  if (key === 'r' && state.phase !== 'title') startRace();
  if (key === 'escape') {
    if (state.phase === 'race' || state.phase === 'countdown') paused = !paused;
    else if (state.phase === 'finished') toTitle();
  }
  if (key === 'm') { audio.muted = !audio.muted; announce(audio.muted ? 'Sound off.' : 'Sound on.'); }
  if (key === 'e') { const events = []; useItem(state, events); handleEvents(events); }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H };
}
canvas.addEventListener('mousemove', (e) => { Object.assign(mouse, canvasPos(e)); });
canvas.addEventListener('mousedown', (e) => {
  audio.ensure();
  const pos = canvasPos(e);
  Object.assign(mouse, pos);
  if (e.button === 2) { keys.add('q'); return; }
  if (state.phase === 'title') {
    const b = START_BUTTON;
    if (pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h) startRace();
    return;
  }
  if (state.phase === 'finished') { startRace(); return; }
  if (state.phase === 'race') {
    const s = ITEM_SLOT;
    if (pos.x >= s.x && pos.x <= s.x + s.w && pos.y >= s.y && pos.y <= s.y + s.h) {
      const events = []; useItem(state, events); handleEvents(events);
      return;
    }
    mouse.down = true; // hold to steer toward the cursor
  }
});
addEventListener('mouseup', (e) => {
  mouse.down = false;
  if (e.button === 2) keys.delete('q');
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
// Click (quick press without steering) also fires the item, per the HUD hint.
let downAt = 0;
canvas.addEventListener('mousedown', () => { downAt = performance.now(); });
canvas.addEventListener('mouseup', () => {
  if (state.phase === 'race' && performance.now() - downAt < 180 && state.player.item) {
    const events = []; useItem(state, events); handleEvents(events);
  }
});

if (shot) {
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.borderRadius = '0';
  stageShot(state, shot);
  draw();
  draw(); // paint twice so fonts/gradients settle before capture
  window.__shotReady = true;
} else {
  announce('Stitchshift. Press Enter or click Start Race.');
  requestAnimationFrame(frame);
}
