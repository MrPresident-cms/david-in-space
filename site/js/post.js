// HDR pipeline: scene -> half-float target -> five-step bloom -> exposure, filmic curve, sRGB, fine dither.
import * as THREE from 'three';

const vs = 'varying vec2 u; void main(){ u = position.xy*0.5+0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false });

export function createPost(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; scene.add(quad);
  const opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  let main, who = null, many = 0, chain = [], up = [], n = 6;
  const down = pass(`varying vec2 u; uniform sampler2D t; uniform vec2 s; uniform float first, ex;
    vec3 ok(vec3 c){ return vec3(c.r >= 0.0 && c.r < 6.6e4 ? c.r : 0.0, c.g >= 0.0 && c.g < 6.6e4 ? c.g : 0.0, c.b >= 0.0 && c.b < 6.6e4 ? c.b : 0.0); }
    vec3 f(vec2 o){ vec3 c = ok(texture2D(t, u + o*s).rgb); if(first > 0.5){ c = min(c*ex, vec3(400.0)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.75, 2.2, l); c /= 1.0 + l*0.02; } return c; }
    void main(){ vec3 a = f(vec2(0.0))*4.0 + f(vec2(-1.0,-1.0)) + f(vec2(1.0,-1.0)) + f(vec2(-1.0,1.0)) + f(vec2(1.0,1.0)); gl_FragColor = vec4(a/8.0, 1.0); }`,
    { t: { value: null }, s: { value: new THREE.Vector2() }, first: { value: 0 }, ex: { value: 1 } });
  const upm = pass(`varying vec2 u; uniform sampler2D t, b; uniform vec2 s; uniform float k;
    void main(){ vec3 a = (texture2D(t,u+vec2(-2.,0.)*s).rgb + texture2D(t,u+vec2(2.,0.)*s).rgb + texture2D(t,u+vec2(0.,2.)*s).rgb + texture2D(t,u+vec2(0.,-2.)*s).rgb
      + 2.0*(texture2D(t,u+vec2(-1.,1.)*s).rgb + texture2D(t,u+vec2(1.,1.)*s).rgb + texture2D(t,u+vec2(1.,-1.)*s).rgb + texture2D(t,u+vec2(-1.,-1.)*s).rgb))/12.0;
      gl_FragColor = vec4(texture2D(b,u).rgb + a*k, 1.0); }`,
    { t: { value: null }, b: { value: null }, s: { value: new THREE.Vector2() }, k: { value: 1 } });
  const out = pass(`varying vec2 u; uniform sampler2D t, b, who; uniform float ex, bloom, seed, vig, ar, solid;
    vec3 film(vec3 x){ // ACES fit (Hill), keeps hue at high exposure better than a per-channel clip
      x = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777) * x;
      x = (x*(x+0.0245786)-0.000090537)/(x*(0.983729*x+0.4329510)+0.238081);
      return clamp(mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602) * x, 0.0, 1.0); }
    float h(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056,0.00583715)))); }
    vec3 ok(vec3 c){ return vec3(c.r >= 0.0 && c.r < 6.6e4 ? c.r : 0.0, c.g >= 0.0 && c.g < 6.6e4 ? c.g : 0.0, c.b >= 0.0 && c.b < 6.6e4 ? c.b : 0.0); }
    void main(){ vec3 c = ok(texture2D(t,u).rgb)*ex; c = min(c, vec3(4000.0)) + texture2D(b,u).rgb*bloom;
      vec2 q = (u-0.5)*vec2(ar,1.0); c *= 1.0 - vig*smoothstep(0.35,1.1,length(q));
      c = film(c*1.25); c = mix(c*12.92, 1.055*pow(max(c,1e-6), vec3(1.0/2.4))-0.055, step(0.0031308, c));
      gl_FragColor = vec4(c + (h(gl_FragCoord.xy + seed)-0.5)/255.0, solid >= 0.0 ? solid : texture2D(who, u).a); }`,
    { t: { value: null }, b: { value: null }, who: { value: null }, solid: { value: 1 }, ex: { value: 1 }, bloom: { value: 0.12 }, seed: { value: 0 }, vig: { value: 0.18 }, ar: { value: 1 } });
  const draw = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  return {
    out,
    size(w, h, samples, lean) {                  // lean: the glow starts at a quarter of the size, for slow devices
      [main, who, ...chain, ...up].forEach(r => r?.dispose()); who = null; many = samples; chain = []; up = [];
      main = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: true, samples });
      let a = lean ? w >> 1 : w, b = lean ? h >> 1 : h; n = lean ? 5 : 6;
      for (let i = 0; i < n; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(new THREE.WebGLRenderTarget(a, b, opt)); if (i < n - 1) up.push(new THREE.WebGLRenderTarget(a, b, opt)); }
      out.uniforms.ar.value = w / h;
    },
    /** solid: 1 = a normal picture; 0 = only light, laid over the page behind it; a group = light, but the group covers what is behind it (canvas with alpha) */
    render(sceneMain, camera, exposure, seed, solid = 1) {
      if (typeof solid === 'object') {
        who ||= new THREE.WebGLRenderTarget(main.width, main.height, { depthBuffer: true, samples: many, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
        const old = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(who); renderer.clear(); renderer.render(solid, camera); renderer.setClearAlpha(old); out.uniforms.who.value = who.texture; solid = -1;
      }
      out.uniforms.solid.value = solid;
      renderer.setRenderTarget(main); renderer.clear(); renderer.render(sceneMain, camera);
      let src = main;
      chain.forEach((r, i) => { down.uniforms.t.value = src.texture; down.uniforms.s.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1; down.uniforms.ex.value = exposure; draw(down, r); src = r; });
      for (let i = n - 2; i >= 0; i--) { upm.uniforms.t.value = src.texture; upm.uniforms.b.value = chain[i].texture; upm.uniforms.s.value.set(1 / src.width, 1 / src.height); draw(upm, up[i]); src = up[i]; }
      out.uniforms.t.value = main.texture; out.uniforms.b.value = src.texture; out.uniforms.ex.value = exposure; out.uniforms.seed.value = seed;
      draw(out, null);
    },
  };
}
