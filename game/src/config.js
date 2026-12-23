// config.js — every tuning number and the Buttonback Ridge palette in one place.
export const W = 1280;
export const H = 800;
export const SEG_LEN = 200;          // world units per road segment
export const RUMBLE = 3;             // segments per colour band
export const ROAD_W = 2100;          // half-width of the denim road
export const CAM_H = 1380;           // camera height above the road
export const CAM_DEPTH = 0.84;       // focal depth (84 degree feel)
export const PLAYER_Z = CAM_H * CAM_DEPTH;
export const DRAW_SEGMENTS = 150;
export const MAX_SPEED = SEG_LEN * 60;          // 12,000 u/s  ~= 126 km/h on the HUD
export const BOOST_MAX = MAX_SPEED * 1.36;      // ~= 171 km/h
export const ACCEL = MAX_SPEED / 3.1;
export const BRAKE = -MAX_SPEED / 1.1;
export const DECEL = -MAX_SPEED / 6;
export const OFFROAD_LIMIT = MAX_SPEED / 3.4;
export const OFFROAD_DECEL = -MAX_SPEED / 1.4;
export const CENTRIFUGAL = 0.26;
export const TOTAL_LAPS = 3;
export const RACER_COUNT = 12;
export const KMH = 126 / MAX_SPEED;  // HUD conversion

export const PALETTE = {
  skyTop: '#7a4a8f', skyMid: '#ef7d6b', skyLow: '#ffb477', sun: '#fff3c4',
  denimA: '#2b4a63', denimB: '#26435a', denimEdge: '#1d3549',
  grassA: '#c96f4a', grassB: '#c06844', // terracotta felt fields
  zipper: '#f6b844', zipperDark: '#9a6a1d', cream: '#fff1d6',
  coral: '#ef625b', cyan: '#55f6ff', pink: '#ff58ad', ink: '#2a1e2e',
  haze: 'rgba(255,183,140,',
};

// Twelve hand-stitched racers. The player is the red panda, starting 12th.
export const RACERS = [
  { name: 'YOU · Pip', species: 'panda', fur: '#b6542f', belly: '#fff1d6', kart: '#1fb6b2', accent: '#ffd23f' },
  { name: 'Bibi', species: 'rabbit', fur: '#f4e6ef', belly: '#ffffff', kart: '#d6336c', accent: '#ffd6e8' },
  { name: 'Goro', species: 'frog', fur: '#7ac74f', belly: '#eaf7c8', kart: '#8ac926', accent: '#ffea00' },
  { name: 'Momo', species: 'bear', fur: '#a9743f', belly: '#e8c898', kart: '#e0a100', accent: '#7a4a21' },
  { name: 'Suki', species: 'cat', fur: '#b8a6d9', belly: '#f3efff', kart: '#7b5ea7', accent: '#ff8fab' },
  { name: 'Piko', species: 'penguin', fur: '#2e3a59', belly: '#ffffff', kart: '#2f6fd0', accent: '#ffb703' },
  { name: 'Reno', species: 'fox', fur: '#e8762d', belly: '#fff3e2', kart: '#e85d04', accent: '#ffffff' },
  { name: 'Wooly', species: 'sheep', fur: '#f2ead8', belly: '#ffffff', kart: '#e8e0cc', accent: '#c1272d' },
  { name: 'Noctua', species: 'owl', fur: '#3a7ca5', belly: '#dff3ff', kart: '#16425b', accent: '#ffd23f' },
  { name: 'Bramble', species: 'hedgehog', fur: '#6d4c2f', belly: '#f3e2c7', kart: '#386641', accent: '#f2cc8f' },
  { name: 'Dottie', species: 'duck', fur: '#ffd93d', belly: '#fff7d6', kart: '#ff8500', accent: '#ffffff' },
  { name: 'Mimi', species: 'mouse', fur: '#c9c9d6', belly: '#ffffff', kart: '#ef476f', accent: '#ffd6e8' },
];

// AI personalities: base pace (fraction of player max), lane habits, item appetite.
export const AI_TRAITS = [
  null,
  { pace: 0.827, wander: 0.85, itemEvery: [7, 12], drift: 0.8 },   // Bibi hunts pickups
  { pace: 0.797, wander: 0.45, itemEvery: [11, 17], drift: 0.55 },
  { pace: 0.807, wander: 0.25, itemEvery: [12, 18], drift: 0.45 }, // Momo blocks the middle
  { pace: 0.817, wander: 0.7, itemEvery: [9, 15], drift: 0.9 },
  { pace: 0.787, wander: 0.5, itemEvery: [12, 19], drift: 0.5 },
  { pace: 0.832, wander: 0.65, itemEvery: [8, 14], drift: 0.85 },
  { pace: 0.777, wander: 0.9, itemEvery: [13, 20], drift: 0.4 },
  { pace: 0.824, wander: 0.35, itemEvery: [8, 13], drift: 0.7 },   // Noctua flies the racing line
  { pace: 0.790, wander: 0.6, itemEvery: [10, 16], drift: 0.5 },   // Bramble barges through the pack
  { pace: 0.810, wander: 0.75, itemEvery: [9, 14], drift: 0.65 },  // Dottie chases every spool row
  { pace: 0.770, wander: 0.95, itemEvery: [12, 19], drift: 0.45 }, // Mimi darts lane to lane
];

export const ITEMS = {
  bobbin: { label: 'Spring Bobbin', icon: '🧵', colour: '#55f6ff', hint: 'E / Click: +40 km/h for 1.5 s' },
  button: { label: 'Loose Button', icon: '🔘', colour: '#f6b844', hint: 'E / Click: roll it at the kart ahead' },
  pin: { label: 'Safety Pin', icon: '🧷', colour: '#c0c8d8', hint: 'E / Click: shield blocks one hit' },
  tangle: { label: 'Tangleball', icon: '🧶', colour: '#ff58ad', hint: 'E / Click: drop a yarn trap behind' },
  ripcord: { label: 'Ripcord', icon: '🪡', colour: '#ffd23f', hint: 'E / Click: stitch-pull toward the leader' },
  patch: { label: 'Patchwork Star', icon: '⭐', colour: '#ffe45e', hint: 'E / Click: 6 s rainbow star — spin rivals you touch' },
};

// Position-weighted item odds: leaders defend, midfield fights, trailers chase.
// Every band sums to exactly 100; the Patchwork Star is a back-of-pack rescue.
export function itemOdds(position) {
  if (position <= 3) return [['bobbin', 12], ['button', 18], ['pin', 32], ['tangle', 32], ['ripcord', 6], ['patch', 0]];
  if (position <= 8) return [['bobbin', 22], ['button', 22], ['pin', 18], ['tangle', 14], ['ripcord', 16], ['patch', 8]];
  return [['bobbin', 24], ['button', 16], ['pin', 8], ['tangle', 4], ['ripcord', 30], ['patch', 18]];
}

// Drift charge tiers: hold Space through a corner, release for Stitch Boost.
export const DRIFT_TIERS = [
  { at: 2.0, name: 'PINK', colour: '#ff58ad', add: 0.36, time: 1.65 },
  { at: 1.2, name: 'CYAN', colour: '#55f6ff', add: 0.25, time: 1.1 },
  { at: 0.55, name: 'GOLD', colour: '#f6b844', add: 0.15, time: 0.65 },
];

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function overlap(x1, w1, x2, w2, pct = 1) {
  const half = pct / 2;
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
}
// Deterministic RNG so races and screenshot scenes replay identically.
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function fmtTime(sec) {
  if (!isFinite(sec)) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'][n - 1] || `${n}th`;
}
