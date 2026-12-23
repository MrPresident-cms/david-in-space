// Where the 1.75 m figure stands in each setting, and the lamps that light him there. Shared so that figure and surroundings match.
import { THREE, V, basis } from './craft-util.js';
import { LAMP_RING } from './craft-leaf.js';
const { PI, cos, sin } = Math;
// Scale figure beside the Steward (Leaf frame, +Y taken as up)
export const SCALE_POS = [3.3, -1.75, -10.3], SCALE_YAW = 2.2;
export const SCALE_QUAT = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), SCALE_YAW), SCALE_MAT = new THREE.Matrix4().compose(V(...SCALE_POS), SCALE_QUAT, V(1, 1, 1));
export function craftLamps(L, on = 1) {              // work lights under the four thruster arms of the Leaf
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, x = LAMP_RING.r * cos(a), y = LAMP_RING.r * sin(a); L.lamp(i, [x, y, LAMP_RING.z], [-x, -y, -7.5], [1, .955, .88], LAMP_RING.power[i] * 5 * on, .86, .4); }
}
// Adam at the flight director's console in the control room (room frame: origin at the floor centre, +Y up, display toward -Z)
export const ROOM = { w: 14, d: 9, h: 4.2, adam: [0, .30, 1.95] };
export const ROOM_QUAT = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), PI), ROOM_MAT = new THREE.Matrix4().compose(V(...ROOM.adam), ROOM_QUAT, V(1, 1, 1));
export function roomLamps(L) {
  const warm = [1, .80, .58], blue = [.55, .78, 1];
  L.lamp(0, [0, 2.0, -4.1], [0, -.05, 1], blue, 9.0, .5, -.4);                                       // the wall display
  L.lamp(1, [-1.2, 4.0, 3.2], [.25, -1, -.35], warm, 17, .80, .30); L.lamp(2, [4.2, 4.0, 1.2], [-.1, -1, -.1], warm, 13, .7, .1); L.lamp(3, [-4.4, 4.0, .4], [.1, -1, -.1], warm, 13, .7, .1);
  L.lamp(4, [0, 1.62, 1.28], [0, .1, 1], [.7, .87, 1], .30, .5, -.2);                                 // Adam's own screens
  L.lamp(5, [2.6, 3.7, -1.6], [-.6, -.8, .8], warm, 9, .75, .2);
  L.lamp(6, [0, 3.95, 4.0], [0, -.55, 1], warm, 4.5, .5, -.1);                                         // wash on the back wall
}
