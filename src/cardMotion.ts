/**
 * Dealing a card, modelled as a hand moving a rigid card over a table that a camera looks straight
 * down on.
 *
 * Axes are the screen's: x right, y down (towards the dealer), z up off the table.
 * The hand holds the card at its grip: the bottom-left corner while the card is face down, which
 * becomes the bottom-right corner once it is face up. A pose moves the grip away from where it ends
 * up, pitches the card's long axis so the bottom edge comes up, then rolls the card about that axis.
 * Render it with `transform-origin` at the grip.
 */

export type Pose = {
  /** Grip offset from where it is once the card rests face up, px. */
  x: number;
  y: number;
  z: number;
  /** Rotation about the x axis, degrees; positive lifts the bottom edge. */
  pitch: number;
  /** Rotation about the held long edge, degrees; -180 is face down, 0 face up. */
  roll: number;
};

const RADIANS = Math.PI / 180;
/** How far the hand tilts the card up towards itself while carrying it, degrees. */
const CARRY_PITCH = 16;
/** Gap between the card's lowest point and the table at the top of the carry, in card heights. */
const CARRY_LIFT = 0.08;
/**
 * How far the face-down card's right edge, which the card flips over, slides right to left during
 * the flip, in card widths. 0 pivots on that edge where it lies; 1 turns the card about its centre.
 */
const HINGE_SLIDE = 0.5;
/** Unit vector towards the light: overhead, leaning a little towards the top left. */
const LIGHT = (() => {
  const length = Math.hypot(0.3, 0.45, 1);
  return { x: -0.3 / length, y: -0.45 / length, z: 1 / length };
})();

/**
 * Eases 0 → 1 as `s` crosses [start, end], with speed proportional to u^rise · (1 - u)^settle.
 * Speed and acceleration are zero at both ends, so overlapping motions blend without jolts.
 * rise = settle = 2 is the minimum-jerk profile of a reaching hand.
 */
function ease(s: number, start: number, end: number, rise = 2, settle = 2) {
  const u = Math.min(1, Math.max(0, (s - start) / (end - start)));
  // Regularized incomplete beta function I_u(rise + 1, settle + 1).
  const n = rise + settle + 1;
  let total = 0;
  let binomial = 1;
  for (let j = 0; j <= n; j++) {
    if (j > rise) total += binomial * u ** j * (1 - u) ** (n - j);
    binomial = (binomial * (n - j)) / (j + 1);
  }
  return total;
}

/**
 * The pose `s` of the way through the deal (0 to 1). The card starts below the screen with its
 * grip `startY` px below where it ends up. With `flip`, it starts face down, offset left so the
 * flip lands it in place; without, it stays face up throughout, as when swept back off the table.
 *
 * 0.00–0.20  The hand lifts the bottom edge; the top edge stays on the table and slides towards it.
 * 0.14–0.80  The hand lifts the left edge up and over, flipping the card over its right edge, which
 *            stays lowest and slides right to left. The card comes on screen mostly face down, and
 *            the flip finishes as the card lands.
 * 0.14–0.78  The card rises clear of the table, then comes back down top edge first.
 * 0.70–1.00  The bottom edge drops while the top edge slides up the table, until the card lies flat.
 * From 0.14 the hand travels up the screen, quickly at first, then settling.
 */
export function dealPose(
  s: number,
  { width, height, startY, flip }: { width: number; height: number; startY: number; flip: boolean },
): Pose {
  const pitch = CARRY_PITCH * ease(s, 0, 0.2) * (1 - ease(s, 0.7, 1));
  const lift = CARRY_LIFT * height * ease(s, 0.14, 0.36) * (1 - ease(s, 0.56, 0.78));
  const roll = flip ? -180 * (1 - ease(s, 0.14, 0.8)) : 0;
  const p = pitch * RADIANS;
  const r = roll * RADIANS;
  return {
    // The grip swings over the right edge while that edge slides HINGE_SLIDE widths to the left.
    x: -(1 - Math.cos(r)) * width * (1 - HINGE_SLIDE / 2),
    y: startY * (1 - ease(s, 0.14, 1, 2, 4)),
    // Raise the grip until the card's lowest point, the top of the right edge, is `lift` above the table.
    z: height * Math.sin(p) + width * Math.abs(Math.sin(r)) * Math.cos(p) + lift,
    pitch,
    roll,
  };
}

export function poseTransform({ x, y, z, pitch, roll }: Pose) {
  return `translate3d(${x}px, ${y}px, ${z}px) rotateX(${pitch}deg) rotateY(${roll}deg)`;
}

/**
 * Where a dealt card settles, as no hand places two cards quite alike: an offset in fractions of
 * the card's width and height, and a turn about its centre in degrees.
 */
export type Resting = { x: number; y: number; angle: number };

export function randomResting(): Resting {
  // The difference of two uniform draws: usually small, now and then up to the full amount.
  const scatter = () => Math.random() - Math.random();
  return { x: 0.03 * scatter(), y: 0.03 * scatter(), angle: 4 * scatter() };
}

/**
 * Places a card at its resting spot. Put it before the pose's transform so the whole deal arrives
 * along the turned path. The turn is about the card's centre, as transform-origin is at the grip.
 */
export function restingTransform({ x, y, angle }: Resting) {
  return `translate(${(x - 0.5) * 100}%, ${(y - 0.5) * 100}%) rotate(${angle}deg) translate(50%, 50%)`;
}

/** Overlay colours that light each face by its angle to the light, relative to lying flat. */
export function faceShades({ pitch, roll }: Pose) {
  const p = pitch * RADIANS;
  const r = roll * RADIANS;
  // The front face's normal: (0, 0, 1) rolled, then pitched.
  const normal = { x: Math.sin(r), y: -Math.cos(r) * Math.sin(p), z: Math.cos(r) * Math.cos(p) };
  const brightness = (normal.x * LIGHT.x + normal.y * LIGHT.y + normal.z * LIGHT.z) / LIGHT.z;
  return { front: shade(brightness), back: shade(-brightness) };
}

function shade(brightness: number) {
  return brightness < 1
    ? `rgb(0 0 0 / ${Math.min(0.55, (1 - brightness) * 0.55)})`
    : `rgb(255 255 255 / ${Math.min(0.18, (brightness - 1) * 0.6)})`;
}
