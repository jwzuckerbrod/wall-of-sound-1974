import { wall } from '../data/wall.config';
import { bowlFrame, seatEye, terrainHeight } from '../geometry/bowl';
import type { PlaneAt } from '../geometry/scale';
import { TOUR } from './tour';
/**
 * Named camera positions, so a screenshot can be reproduced exactly rather
 * than hand-orbited. Append ?view=oblique (and &hud=0) to the URL.
 *
 * Positions are meters in the scene frame: +Y up, +Z toward the audience,
 * origin at the center of the stage deck on the wall's front face.
 */
export interface View {
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
  /**
   * Pull the camera back along its own view direction until the whole rig fits,
   * given the current aspect ratio. The declared position then only sets the
   * direction and the eye height. Without this, a portrait window crops the
   * ends off a 60-foot wall.
   */
  fit?: boolean;
  /**
   * This view claims to be a person standing on the stage. verify.mjs checks
   * that the eye really is inside the deck footprint and at human eye height,
   * so a view cannot silently drift off the front of the stage.
   */
  onDeck?: boolean;
}

export const VIEWS = {
  // The first thing anyone sees: low, from the crowd, a little off center, so
  // the Wall reads as forty-odd feet of speakers rather than a flat elevation.
  hero: {
    label: 'From the crowd, house left',
    position: [-15, 6.5, 34],
    target: [0.5, 8.6, 0],
    fov: 40,
    fit: true,
  },
  front: {
    label: 'Front, house center',
    position: [0, 9, 38],
    target: [0, 7.5, -1],
    fov: 40,
    fit: true,
  },
  oblique: {
    label: 'Three-quarter, house left',
    position: [27, 13, 29],
    target: [0, 7, -2],
    fov: 40,
    fit: true,
  },
  close: {
    label: 'Close — the vocal cluster',
    position: [1.5, 6.2, 11],
    target: [0, 8.5, -1],
    fov: 46,
  },
  deck: {
    // Lesh's spot, eye height above the deck, looking back up at the Wall.
    // An earlier version put this at z = 6.4, which is past the downstage edge
    // — it was hovering over the crowd, not standing on the stage.
    // scripts/verify.mjs now enforces onDeck.
    label: 'On the deck, where the band stood',
    position: [-2.4, 4.67, 3.1],
    target: [0.4, 7.2, -2],
    fov: 66,
    onDeck: true,
  },
  aerial: {
    label: 'Above, showing the 64 × 40 footprint',
    position: [4, 33, 30],
    target: [0, 4, -4],
    fov: 38,
  },
  ground: {
    label: 'From the crowd',
    position: [0, 1.7, 52],
    target: [0, 8, 0],
    fov: 46,
    fit: true,
  },
} satisfies Record<string, View>;

export type ViewId = keyof typeof VIEWS;

export function viewFromSearch(search: string): { view: View; id: ViewId; hud: boolean } {
  const p = new URLSearchParams(search);
  // A portrait phone opens straight on: the three-quarter view crops the Wall's far end.
  const portrait = typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
  const raw = p.get('view') ?? (portrait ? 'front' : 'hero');
  const id = (raw in VIEWS ? raw : 'hero') as ViewId;
  return { view: VIEWS[id], id, hud: p.get('hud') !== '0' };
}

/**
 * A view as it stands at a venue. At the Hollywood Bowl the ground rises
 * toward the seats, so a view from the crowd is lifted to a seated eye in the
 * row it stands in, rather than left under the hill.
 */
export function viewIn(id: ViewId, venue: 'arena' | 'hollywoodBowl'): View {
  const v: View = VIEWS[id];
  if (venue !== 'hollywoodBowl') return v;
  const f = bowlFrame();
  const back = v.position[2] - f.front;
  if (back < V_FIRST_ROW) return v;
  const [x, y] = seatEye(v.position[0], back, f);
  return { ...v, position: [x, Math.max(v.position[1], y), v.position[2]] };
}

const V_FIRST_ROW = wall.venues.hollywoodBowl.seating.firstRow;
/** A seated eye above the ground, as seatEye() uses. */
const SEATED_EYE = 1.15;

/**
 * The lowest an eye may sit at a spot on the ground, for FitCamera: at the
 * Hollywood Bowl, a seated eye in the row at that distance. No floor indoors.
 */
export function eyeFloorIn(venue: 'arena' | 'hollywoodBowl'): ((x: number, z: number) => number) | undefined {
  if (venue !== 'hollywoodBowl') return undefined;
  const f = bowlFrame();
  return (x, z) => {
    // The rows are arcs round the stage front, so the distance is radial: off the
    // center line a straight-back distance put the eye under the benches again.
    const back = Math.hypot(x, z - f.front);
    return back < V_FIRST_ROW ? -Infinity : Math.max(seatEye(x, back, f)[1], terrainHeight(x, z, f) + SEATED_EYE);
  };
}

const PIANO = TOUR.find((s) => s.id === 'piano')!;

/**
 * The viewpoints in the bottom bar: where to stand. Flown to, not cut to.
 * Crowd views are a standing eye in the hall; at the Bowl, viewIn() lifts
 * them to a seated eye in the row they stand in.
 */
export const VIEWPOINTS = {
  crowdCentre: { label: 'Crowd, center', position: [0, 1.7, 30], target: [0, 7.8, 0], fov: 50 },
  crowdLeft: { label: 'Crowd, left', position: [-15, 1.7, 34], target: [0, 7.8, 0], fov: 48 },
  crowdRight: { label: 'Crowd, right', position: [18, 1.7, 40], target: [0, 7.8, 0], fov: 46 },
  above: { label: 'Above', position: [4, 33, 30], target: [0, 4, -4], fov: 38 },
  piano: { label: 'At the piano', position: PIANO.position, target: PIANO.target, fov: PIANO.fov },
} satisfies Record<string, View>;

export type ViewpointId = keyof typeof VIEWPOINTS;

const pose = (id: string): View => {
  const t = TOUR.find((s) => s.id === id)!;
  return { label: t.title, position: t.position, target: t.target, fov: t.fov };
};

/**
 * Places to stand, in the explorer's View row: one list, in the story's order,
 * for the camera to fly to. Each has one line, for what the eye lands on and a
 * fact the story doesn't tell; the facts come from the tour's sourced text
 * (tour.ts), whose stops still hold the poses. `crowd`: lift to a seat at the
 * Bowl (standIn).
 */
export const PLACES: { id: string; label: string; caption: string; view: View; crowd?: boolean }[] = [
  { id: 'crowd', label: 'Crowd, center', crowd: true, view: VIEWPOINTS.crowdCentre,
    caption: 'Where the vocal cluster aimed: its curve spread the voices across roughly 140 to 180 degrees.' },
  { id: 'deck', label: 'On the deck', view: pose('behind'),
    caption: 'Where the band stood. No wedge monitors anywhere: the lower half of the Wall fed the players.' },
  { id: 'mics', label: "Weir's microphones", view: pose('mics'),
    caption: 'Two capsules 60 mm apart, wired in opposite polarity: the voice came through, the Wall canceled.' },
  { id: 'vocals', label: 'The vocal cluster', view: pose('vocals'),
    caption: '372 of the 641 drivers carried vocals alone: more than half the system.' },
  { id: 'kick', label: 'The kick drum', view: pose('kick'),
    caption: 'Sixteen fifteens for the bass drum alone. Snare, toms and cymbals ran separately, in stereo.' },
  { id: 'bass', label: "Phil's bass", view: pose('bass'),
    caption: 'Four independent channels, eight fifteen-inch speakers each, sixteen cabinets a side.' },
  { id: 'piano', label: "Keith's piano", view: pose('piano'),
    caption: 'Five pickups inside the grand fed a system of its own: nine fifteens, twelve twelves, thirty-six fives.' },
  { id: 'amps', label: 'At the amps', view: pose('amps'),
    caption: '48 McIntosh MC 2300s, 128 pounds each, named rather than numbered: Budman, M-14, Ketchup, Mustard.' },
  { id: 'above', label: 'Above', crowd: true, view: VIEWPOINTS.above,
    caption: 'Built from a scaffolding drawing dated April 10, 1974: seven-foot bays, 275 couplers, six 22-foot trusses.' },
];
export type Place = (typeof PLACES)[number];

/** A place as it stands at a venue. */
export function placeIn(p: Place, venue: 'arena' | 'hollywoodBowl'): View {
  return p.crowd ? standIn(p.view, venue) : p.view;
}

/** Where to stand for the size comparison: back far enough for the row of buses and the Wall above them. */
export const COMPARE_VIEW: View = { label: 'With the buses', position: [-6, 2.4, 31], target: [0, 6.2, 4], fov: 46 };

/**
 * Where to stand for each of the 737's positions, in a wide window and upright on
 * a phone. Beside: square-on from far back on a long lens, so the two heights
 * compare without perspective taking sides; on a phone it stands closer in on the
 * tail and the Wall and lets the nose run out of the frame. The other two are
 * meant to show what perspective does.
 */
export const PLANE_VIEWS: Record<PlaneAt, { wide: View; tall: View }> = {
  beside: {
    wide: { label: 'Beside', position: [-16, 6, 92], target: [-16, 7, 0], fov: 24 },
    tall: { label: 'Beside', position: [-4, 6, 115], target: [-4, 7, 0], fov: 36 },
  },
  behind: {
    wide: { label: 'Behind', position: [-42, 16, 42], target: [-3, 6, -8], fov: 36 },
    tall: { label: 'Behind', position: [-62, 26, 108], target: [-2, 6, -8], fov: 36 },
  },
  front: {
    wide: { label: 'In front', position: [-16, 7, 72], target: [0, 7, 10], fov: 34 },
    tall: { label: 'In front', position: [-6, 7, 150], target: [0, 7, 10], fov: 36 },
  },
};

/** A viewpoint as it stands at a venue (see viewIn). */
export function viewpointIn(id: ViewpointId, venue: 'arena' | 'hollywoodBowl'): View {
  return standIn(VIEWPOINTS[id], venue);
}

export function standIn(v: View, venue: 'arena' | 'hollywoodBowl'): View {
  if (venue !== 'hollywoodBowl' || v.position[1] > 3) return v;
  const f = bowlFrame();
  const back = v.position[2] - f.front;
  if (back < V_FIRST_ROW) return v;
  const [x, y] = seatEye(v.position[0], back, f);
  return { ...v, position: [x, y, v.position[2]] };
}
