// The ink renderer. Self-contained so it can move into 3D_engine later: it takes the ink field bytes (2 per cell:
// ink, soak) from the game and draws parchment, glossy ink and stone discs. Imports only three and its own files.
import * as THREE from 'three';
import { VERT, PAPER_FRAG, SHEET_FRAG } from './shaders.mjs';

export function createInkLayer(canvas, { sheetW, sheetH, bytes, budgets, tier }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.PlaneGeometry(2, 2);
  const inkTex = new THREE.DataTexture(bytes, sheetW, sheetH, THREE.RGBAFormat, THREE.UnsignedByteType);
  inkTex.magFilter = THREE.LinearFilter; inkTex.minFilter = THREE.LinearFilter; inkTex.generateMipmaps = false; inkTex.unpackAlignment = 1; inkTex.flipY = false; inkTex.needsUpdate = true;
  let paperRT = null, state = { tier, dpr: 1, paperScale: 1 };
  const lines = [new THREE.Vector4(), new THREE.Vector4()];
  const paperMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: PAPER_FRAG, depthTest: false, depthWrite: false,
    uniforms: { uSheet: { value: new THREE.Vector2(sheetW, sheetH) }, uLine: { value: lines }, uLineOn: { value: [0, 0] } } });
  const discs = Array.from({ length: 4 }, () => new THREE.Vector4()), discsB = Array.from({ length: 4 }, () => new THREE.Vector4(1, 1, 0, 0));
  const sheetMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SHEET_FRAG, depthTest: false, depthWrite: false,
    uniforms: { uInk: { value: inkTex }, uPaper: { value: null }, uSheet: { value: new THREE.Vector2(sheetW, sheetH) }, uDisc: { value: discs }, uDiscB: { value: discsB }, uFx: { value: 1 }, uSoak: { value: 1 }, uClouding: { value: 0 } } });
  const scene = new THREE.Scene(); const mesh = new THREE.Mesh(quad, sheetMat); mesh.frustumCulled = false; scene.add(mesh);
  const bakeScene = new THREE.Scene(); const bakeMesh = new THREE.Mesh(quad, paperMat); bakeMesh.frustumCulled = false; bakeScene.add(bakeMesh);

  function bakePaper(creases) {
    const scale = budgets[state.tier].paper;
    const w = Math.round(sheetW * scale), h = Math.round(sheetH * scale);
    if (!paperRT || paperRT.width !== w) { paperRT?.dispose(); paperRT = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
    state.paperScale = scale; state.creases = creases ?? state.creases ?? [];
    const on = [0, 0];
    state.creases.forEach((c, i) => { if (i < 2) { lines[i].set(c.x, c.y, Math.cos(c.a), Math.sin(c.a)); on[i] = 1; } });
    paperMat.uniforms.uLineOn.value = on;
    renderer.setRenderTarget(paperRT); renderer.render(bakeScene, camera); renderer.setRenderTarget(null);
    sheetMat.uniforms.uPaper.value = paperRT.texture;
  }
  function setSize(cssW, cssH, dprCap) {
    state.dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    renderer.setPixelRatio(state.dpr); renderer.setSize(cssW, cssH, false); state.cssW = cssW; state.cssH = cssH;
  }
  return {
    renderer, state, sheetMat, inkTex,
    setTier(t, cssW, cssH) { state.tier = t; sheetMat.uniforms.uFx.value = budgets[t].fx ? 1 : 0; setSize(cssW ?? state.cssW, cssH ?? state.cssH, budgets[t].dpr); bakePaper(); },
    resize(cssW, cssH) { setSize(cssW, cssH, budgets[state.tier].dpr); },
    bakePaper,
    setSoak(on) { sheetMat.uniforms.uSoak.value = on ? 1 : 0; },
    /** blotters: [{x,y,r,alpha,tone}] up to 4 */
    draw(blotters, { clouding = 0, inkDirty = false } = {}) {
      if (inkDirty) inkTex.needsUpdate = true;
      for (let i = 0; i < 4; i++) { const b = blotters[i]; if (b) { discs[i].set(b.x, b.y, b.r, b.alpha); discsB[i].set(b.thick ?? 1, b.tone ?? 1, 0, 0); } else discs[i].set(0, 0, 0, 0); }
      sheetMat.uniforms.uClouding.value = clouding;
      renderer.render(scene, camera);
    },
    dispose() { paperRT?.dispose(); inkTex.dispose(); quad.dispose(); sheetMat.dispose(); paperMat.dispose(); renderer.dispose(); },
  };
}
