// Windows (Direct3D) writes every loop out in full when it translates 3D code. "+ ZERO" hides the length of a loop, so it stays a loop and a first visit is a minute shorter.
// Everywhere else the plain loop is faster, so there "+ ZERO" is taken out again.
export const setLoops = gl => { const x = gl.getExtension('WEBGL_debug_renderer_info'); globalThis.__keepLoops = /Direct3D|D3D/i.test(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : navigator.userAgent.includes('Windows') ? 'Direct3D' : ''); };
export const loops = s => globalThis.__keepLoops ? s : s.replace(/ \+ ZERO/g, '');
