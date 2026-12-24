// Reads the GLB files that tools/glb.py writes: 16 bit positions, 8 bit normals with the baked shade beside them, repeated parts as instances.
import * as THREE from '../vendor/three.module.min.js';
const T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
export async function readGLB(url, onPart) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const buf = await r.arrayBuffer(), dv = new DataView(buf), jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), base = 28 + jl, inter = new Map();
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], C = T[a.componentType], n = N[a.type];
    if (v.byteStride) { const k = a.bufferView + '/' + a.componentType; let ib = inter.get(k); if (!ib) inter.set(k, ib = new THREE.InterleavedBuffer(new C(buf, base + v.byteOffset, v.byteLength / C.BYTES_PER_ELEMENT), v.byteStride / C.BYTES_PER_ELEMENT)); return new THREE.InterleavedBufferAttribute(ib, n, (a.byteOffset || 0) / C.BYTES_PER_ELEMENT, !!a.normalized); }
    return new THREE.BufferAttribute(new C(buf, base + v.byteOffset + (a.byteOffset || 0), a.count * n), n, !!a.normalized); };
  const out = [];
  for (const i of J.nodes[0].children) {
    const nd = J.nodes[i], p = J.meshes[nd.mesh].primitives[0], g = new THREE.BufferGeometry(), at = p.attributes; g.setAttribute('position', acc(at.POSITION)); g.setAttribute('normal', acc(at.NORMAL)); g.setAttribute('shade', acc(at._SHADE)); if (at.TEXCOORD_0 !== undefined) g.setAttribute('uv', acc(at.TEXCOORD_0)); g.setIndex(acc(p.indices)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.75);
    const o = { name: nd.name, geometry: g, ...nd.extras }, e = nd.extensions?.EXT_mesh_gpu_instancing;
    if (e) { const t = acc(e.attributes.TRANSLATION).array, q = acc(e.attributes.ROTATION).array, s = acc(e.attributes.SCALE).array, n = t.length / 3, M = new Float32Array(16 * n), m = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Quaternion(), c = new THREE.Vector3(); for (let j = 0; j < n; j++) m.compose(a.fromArray(t, 3 * j), b.fromArray(q, 4 * j), c.fromArray(s, 3 * j)).toArray(M, 16 * j); o.matrices = M; o.count = n; o.size = s[0]; }
    else { o.pos = nd.translation; o.scale = nd.scale[0]; o.size = o.scale; }
    out.push(o); onPart && onPart(o);
  }
  return out;
}
