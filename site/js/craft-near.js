// The collector of today (205 m) for the main 3D view. The shape is the one of the flight (flight/craft.js).
// Two things change here: the main view has no surroundings to mirror, so metal gets plain colours; and all parts that never move against each other are joined, so the picture costs few draw calls.
import * as THREE from '../vendor/three.module.min.js';
import { makeCraft } from '../flight/craft.js';
const L0 = 2.6, L1 = 144.957, cl = x => Math.min(1, Math.max(0, x)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); };

export function createNearLeaf() {
  const leaf = makeCraft(THREE, new THREE.Vector3(0, -1, 0)).makeLeaf(), g = leaf.g, { lid, pods } = leaf.parts, plain = new Map();
  const matte = m => { if (!plain.has(m)) { const c = m.map || m.color.getHex() !== 0xffffff ? m.color : new THREE.Color(0xe8eaee), film = !!m.iridescence || m.clearcoat > 0 || m.side === THREE.BackSide; plain.set(m, new THREE.MeshStandardMaterial({ color: c.clone(), map: m.map, normalMap: m.normalMap, normalScale: m.normalScale?.clone(), roughness: Math.max(film ? 0.5 : 0.55, m.roughness), metalness: 0.05, side: m.side, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity })); } return plain.get(m); };
  leaf.set({ L: L1, wing: 1, lid: 0, beam: 0, glow: 0 }); g.updateMatrixWorld(true);
  // engine lights and the beam are not needed here
  const drop = []; g.traverse(o => { if (o.isSprite || (o.isMesh && (o.material.isMeshBasicMaterial || o.material.isShaderMaterial))) drop.push(o); }); drop.forEach(o => { o.visible = false; });
  const moving = new Set(); g.traverse(o => { if (o.isInstancedMesh || o.frustumCulled === false) moving.add(o); });            // booms, wings and film change their shape
  const tips = new Set(leaf.parts.booms.map(b => b[1]));
  const join = root => {                                                      // one mesh for each material below `root`
    const by = new Map(), inv = root.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), gone = [];
    (function walk(o) { for (const c of o.children) { if (c !== root && (c === lid || pods.includes(c))) continue; walk(c); } if (o.isMesh && !moving.has(o) && !tips.has(o) && !drop.includes(o)) gone.push(o); })(root);
    for (const o of gone) { m4.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m4); const q = by.get(o.material) ?? { p: [], n: [], u: [], i: [] }, a = o.geometry.attributes, k = q.p.length / 3; by.set(o.material, q);
      for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m4); q.p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(n3).normalize(); q.n.push(v.x, v.y, v.z); q.u.push(a.uv.getX(i), a.uv.getY(i)); }
      const id = o.geometry.index; for (let i = 0; i < id.count; i++) q.i.push(k + id.getX(i)); o.removeFromParent(); }
    for (const [mat, q] of by) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); b.setIndex(q.i); root.add(new THREE.Mesh(b, matte(mat))); }
  };
  join(lid); pods.forEach(join); join(g); g.traverse(o => { if (o.isMesh && !plain.has(o.material) && ![...plain.values()].includes(o.material) && !drop.includes(o)) o.material = matte(o.material); });
  drop.forEach(o => o.removeFromParent());
  const turn = new THREE.Group(), root = new THREE.Group(); turn.rotation.x = -Math.PI / 2; turn.add(g); root.add(turn); root.name = 'leaf';     // in the scenes +Z looks at the Sun; in the model +Y looks away from it
  let deploy = -1;
  // 0: folded, as the rocket lets it go. 0.7: whole film. 0.85: cooling wings (in the flight they open six weeks later). 1: laser cover open.
  const api = { object3D: root, film: leaf.film, setDeploy(v) { v = cl(v); if (Math.abs(v - deploy) < 1e-5) return api; deploy = v; leaf.set({ L: L0 + (L1 - L0) * sm(v / 0.7), wing: sm((v - 0.7) / 0.15), lid: sm((v - 0.85) / 0.15), beam: 0, glow: 0 }); return api; } };
  return api.setDeploy(1);
}
