/** What this browser can do. The renderer self-check only (never gameplay): is WebGL2 there? */
export function probeCaps(doc = document) {
  const caps = { webgl2: false, maxTex: 0, renderer: '', error: '' };
  try {
    const c = doc.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (gl) { caps.webgl2 = true; caps.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE); const e = gl.getExtension('WEBGL_debug_renderer_info'); caps.renderer = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  } catch (e) { caps.error = String(e && e.message || e); }
  return caps;
}
