/* The whole Weave, live: the same 64 bands, colours and camera as the last picture of the film (movie/shots/sun_end.py, sun_common.py).
   Orbit rule: every point of a ring has the distance r = 1 / (1 + e cos u) from the Sun, u counted from where the ring climbs north through the middle plane.
   Plain WebGL 2, no library. */
const { PI, sin, cos, sqrt, asin } = Math, K = 64, STEPS = 200;
const WIDE = [692,138,392,278,289,314,167,312,250,936,366,299,307,268,234,295,401,311,473,316,341,582,410,284,318,409,667,308,311,481,248,306,461,415,350,428,126,484,242,189,373,433,290,232,342,332,554,440,362,500,315,245,415,415,314,257,367,141,431,402,191,346,242,441];
const TONE = [57,32,62,58,10,44,39,71,9,17,51,40,67,33,20,93,24,15,28,34,23,54,94,13,42,67,88,100,14,54,88,5,59,17,77,94,54,1,6,42,85,24,67,41,27,70,31,37,77,50,78,52,16,44,87,56,96,0,34,77,69,56,66,88];
export function rings(n = K, tilt = 76, em = .18) {
  const st = sin(tilt * PI / 180), sh = sin(tilt * PI / 360), G = PI * (3 - sqrt(5)), O = [];
  for (let k = 0; k < n; k++) { const s = st * sqrt((k + .5) / n), t = asin(s), a = k * G; O.push([s * cos(a), s * sin(a), cos(t), em * sin(t / 2) / sh, a, WIDE[k % K] / 1e4, TONE[k % K] / 100, k]); } return O; }
const VIEW = `uniform vec3 eye;uniform mat3 B;uniform vec4 rect;uniform vec2 tan_;
vec4 look(vec3 p){vec3 c=(p-eye)*B;float z=-c.z;return vec4(z*(2.*rect.x-1.)+c.x/tan_.x*rect.z,z*(1.-2.*rect.y)+c.y/tan_.y*rect.w,(z-1.)*1.02-.4,z);}`;   // rect: middle and size of the film picture on the canvas, 0..1
const BAND = [`#version 300 es
precision highp float;layout(location=0)in vec4 a;layout(location=1)in vec4 b;out vec3 P;out vec3 N;out vec4 q;${VIEW}
void main(){float u=6.2831853*float(gl_VertexID/2)/${STEPS}.-3.14159265,s=float(gl_VertexID&1)*2.-1.;vec3 n=a.xyz,x=vec3(-sin(b.x),cos(b.x),0.),y=cross(n,x);float e=a.w,r=1./(1.+e*cos(u));P=(x*cos(u)+y*sin(u))*r;vec3 T=normalize(-x*sin(u)+y*(cos(u)+e));N=cross(T,n);if(dot(N,P)<0.)N=-N;
float E=2.*atan(sqrt((1.-e)/(1.+e))*sin(u*.5),cos(u*.5));q=vec4(s,(E-e*sin(E))/6.2831853,b.z,b.w);P+=n*s*b.y*.5;gl_Position=look(P);}`, `#version 300 es
precision highp float;in vec3 P;in vec3 N;in vec4 q;out vec4 o;uniform vec3 eye,key;uniform float t,px;
float h(float a){return fract(sin(a*12.9898)*43758.5453);}
void main(){vec3 nm=normalize(N),v=normalize(eye-P),d=normalize(P);float c=dot(nm,v),ac=abs(c),irr=.78/dot(P,P),g;vec3 k;
if(c<0.){float l=pow(ac,5.),f=pow(1.-ac,3.);vec3 vi=mix(mix(vec3(.10,.055,.42),vec3(.25,.06,.46),q.z),vec3(.42,.20,.16),f*.7);k=vi*irr*(.14+1.05*ac*ac)+vec3(1.,.74,.52)*irr*l*.34;g=irr*(.10+l);}
else{float w=max(dot(d,v),0.),f4=pow(w,6.);vec3 am=mix(vec3(1.15,.55,.12),vec3(1.15,.44,.13),q.z);float kl=max(0.,dot(nm,key)),sp=pow(max(0.,dot(nm,normalize(v+key))),30.);k=am*irr*(.035+.42*f4*w)+mix(vec3(.90,.46,.15),vec3(.80,.35,.15),q.z)*.07*(.12+.88*kl*kl+1.5*sp)+vec3(1.,.55,.28)*irr*.32*pow(1.-ac,4.);g=(irr*(.05+.55*f4)+.105*sp)*.8;}
float s=abs(q.x),lane=abs(fract((q.x*.5+.5)*5.)-.5)*2.;k*=.78+.44*(.5+.5*sin(q.y*6.2832*(3.+floor(q.z*5.))+q.w*7.));k*=1.-.28*smoothstep(.72,1.,lane);
float ed=smoothstep(.80,.95,s);k+=ed*(k*vec3(1.3,1.1,.45)+g*vec3(.16,.10,.045));
float m=q.y*190.-t*.010*(.6+.8*q.z)*8.,id=floor(m),r=h(id+q.w*31.),r2=h(id*1.7+q.w*13.),y=(r2*1.6-.8);float tw=.5+.5*sin(t*(1.2+2.6*r2)+r*6.28);float sz=smoothstep(.34,.0,length(vec2((fract(m)-.5)*1.1,(q.x-y)*.9)));k+=g*sz*pow(r,4.)*tw*tw*22.*vec3(1.,.86,.74);
k=max(vec3(0.),mix(vec3(dot(k,vec3(.2126,.7152,.0722))),k,1.14));k*=c<0.?vec3(1.45,1.5,2.1):vec3(1.12,.92,.8);k=1.-exp(-k);o=vec4(pow(k,vec3(.4545)),1.);}`];
const LIGHT = [`#version 300 es
precision highp float;out vec2 q;uniform float size;${VIEW}
void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q*=size;gl_Position=look(vec3(0.));gl_Position.xy+=q*vec2(rect.z/tan_.x,rect.w/tan_.y);}`, `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform float disc;
void main(){float r=length(q);if(disc>.5){float a=smoothstep(.072,.066,r);if(a<.01)discard;o=vec4(1.,.97,.88,a);return;}
float fade=smoothstep(1.7,.6,r);vec3 g=vec3(1.,.95,.84)*exp(-r*r*52.)*1.1+vec3(1.,.74,.46)*exp(-r*7.)*.52+vec3(1.,.50,.20)*exp(-r*2.)*.13;o=vec4(g*fade,1.);}`];
export function mountWeave(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) throw Error('no webgl');
  const make = ([v, f]) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const band = make(BAND), light = make(LIGHT), va = gl.createVertexArray(), none = gl.createVertexArray(), O = rings();
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(O.flat()), gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, 16 * i); gl.vertexAttribDivisor(i, 1); }
  let cam = null, dead = false;
  function draw(t = 0) {
    if (dead || !cam) return; const { W, H, rect, az, el, roll, distance: d, lens } = cam, k = Math.min(devicePixelRatio || 1, 2, sqrt(3e6 / (W * H))), w = Math.round(W * k), h = Math.round(H * k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const A = az * PI / 180, L = el * PI / 180, b = [cos(L) * cos(A), cos(L) * sin(A), sin(L)], r0 = [-sin(A), cos(A), 0], u0 = [b[1] * r0[2] - b[2] * r0[1], b[2] * r0[0] - b[0] * r0[2], b[0] * r0[1] - b[1] * r0[0]], c = cos(roll * PI / 180), s = sin(roll * PI / 180), r = r0.map((x, i) => c * x + s * u0[i]), u = r0.map((x, i) => -s * x + c * u0[i]), tx = 18 / lens;
    let key = u.map((x, i) => x - .6 * r[i] + .7 * b[i]); const n = Math.hypot(...key); key = key.map(x => x / n);
    gl.viewport(0, 0, w, h); gl.clearColor(.012, .009, .012, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const set = q => { gl.useProgram(q.p); gl.uniform3fv(q.u.eye, b.map(x => x * d)); gl.uniformMatrix3fv(q.u.B, false, [...r, ...u, ...b]); gl.uniform4f(q.u.rect, (rect.l + rect.w / 2) / W, (rect.t + rect.h / 2) / H, rect.w / W, rect.h / H); gl.uniform2f(q.u.tan_, tx, tx * 544 / 1280); };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); set(band); gl.uniform3fv(band.u.key, key); gl.uniform1f(band.u.t, t); gl.bindVertexArray(va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (STEPS + 1) * 2, O.length);
    gl.bindVertexArray(none); set(light); gl.uniform1f(light.u.size, .08); gl.uniform1f(light.u.disc, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1f(light.u.size, 1.7); gl.uniform1f(light.u.disc, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
  }
  return { ready: Promise.resolve(), moves: true, setCamera(c) { cam = c; }, draw, dispose() { dead = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
