// Shaders: the paper bake (one pass at start) and the sheet (ink, discs, paper shading), after the approved stills.
export const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p, int o){ float f = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ if (i >= o) break; f += a * vn(p); p *= 2.03; a *= 0.5; } return f; }
`;

// Bakes the lit parchment: grain, age blotches, vignette, and 0-2 random fold creases.
export const PAPER_FRAG = `precision highp float;
varying vec2 vUv;
uniform vec2 uSheet;
uniform vec4 uLine[2];   // point (xy) and unit direction (zw) of a crease
uniform float uLineOn[2];
${NOISE}
float height(vec2 p){
  float v = fbm(p * 0.012, 4) * 2.2 + fbm(p * 0.09, 3) * 0.55 + vn(p * 0.6) * 0.12;
  for (int k = 0; k < 2; k++){
    if (uLineOn[k] > 0.5){
      vec2 d = p - uLine[k].xy; float t = d.x * uLine[k].w - d.y * uLine[k].z;
      t += (fbm(p * 0.02, 2) - 0.5) * 10.0;
      v -= 1.6 * exp(-t * t / 120.0);
    }
  }
  return v;
}
void main(){
  vec2 p = vec2(vUv.x * uSheet.x, (1.0 - vUv.y) * uSheet.y);
  float gx = (height(p + vec2(1.0, 0.0)) - height(p - vec2(1.0, 0.0))) * 0.9;
  float gy = (height(p + vec2(0.0, 1.0)) - height(p - vec2(0.0, 1.0))) * 0.9;
  vec3 n = normalize(vec3(-gx, -gy, 1.0));
  vec3 L = normalize(vec3(-0.55, -0.62, 0.56));
  float dif = max(0.0, dot(n, L));
  vec2 e = vUv - 0.5;
  float vig = min(1.0, pow(max(abs(e.x) * 2.0, abs(e.y) * 2.0), 5.0) * 0.55 + dot(e, e) * 0.35);
  float blot = fbm(p * 0.004 + vec2(7.0, 3.0), 3);
  float age = max(0.0, blot - 0.52) * 1.4 + vig;
  vec3 c = vec3(0.935 - 0.22 * age, 0.905 - 0.27 * age, 0.83 - 0.36 * age);
  float grain = 0.94 + 0.1 * fbm(p * 0.15, 2);
  c *= (0.42 + 0.68 * dif) * grain;
  gl_FragColor = vec4(c, 1.0);
}`;

export const SHEET_FRAG = `precision highp float;
varying vec2 vUv;
uniform sampler2D uInk;     // r = ink shape field, g = soak, b = pigment density
uniform sampler2D uPaper;   // baked lit parchment
uniform vec2 uSheet;
uniform vec4 uDisc[4];      // x, y, radius, alpha (alpha 0 = unused)
uniform vec4 uDiscB[4];     // thickness 0..1, tone, 0, 0
uniform float uFx;          // 1 = studio-strip reflection
uniform float uSoak;        // 1 = soak look on
uniform float uClouding;
const float THR = 0.37;
${NOISE}
float field(vec2 p){ return texture2D(uInk, vec2(p.x / uSheet.x, p.y / uSheet.y)).r * 1.5; }
vec4 inkAt(vec2 p){ return texture2D(uInk, vec2(p.x / uSheet.x, p.y / uSheet.y)); }
float soakAt(vec2 p){ return inkAt(p).g; }
float densAt(vec2 p){ return inkAt(p).b; }
float hgt(float f){ return 13.0 * sqrt(clamp((f - THR) / 0.9, 0.0, 1.0)); }
float maskOf(float f){ float a = clamp((f - THR + 0.035) / 0.07, 0.0, 1.0); return a * a * (3.0 - 2.0 * a); }
void main(){
  vec2 p = vec2(vUv.x * uSheet.x, (1.0 - vUv.y) * uSheet.y);
  vec3 paper = texture2D(uPaper, vUv).rgb;
  vec3 L = normalize(vec3(-0.55, -0.62, 0.56));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float f = field(p);
  float m = maskOf(f);
  float g = uSoak * soakAt(p);
  vec3 col = paper;
  // contact shadow of the ink, cast away from the light
  float so = 0.0;
  so += maskOf(field(p - vec2(4.0, 4.0)));
  so += maskOf(field(p - vec2(8.0, 8.0)));
  so += maskOf(field(p - vec2(12.0, 12.0)));
  so /= 3.0;
  col *= 1.0 - 0.38 * so * (1.0 - m);
  // a thin bleed halo at fresh edges; soaked ink leaves a grey ghost in the paper
  float halo = smoothstep(0.22, 0.36, f) * (1.0 - m) * 0.45;
  col *= vec3(1.0 - halo, 1.0 - 1.05 * halo, 1.0 - 1.1 * halo);
  if (m > 0.0) {
    float dens = densAt(p);
    float hR = hgt(field(p + vec2(2.5, 0.0))), hL = hgt(field(p - vec2(2.5, 0.0)));
    float hD = hgt(field(p + vec2(0.0, 2.5))), hU = hgt(field(p - vec2(0.0, 2.5)));
    vec3 N = normalize(vec3(-(hR - hL) / 5.0 * 1.4, -(hD - hU) / 5.0 * 1.4, 1.0));
    float ndh = max(0.0, dot(N, H));
    float full = smoothstep(0.55, 0.95, dens);          // 1 = fresh glossy black ink
    float gloss = (1.0 - 0.7 * g) * full;
    float spec = (pow(ndh, 220.0) * 2.4 + pow(ndh, 28.0) * 0.10) * gloss;
    vec3 R = vec3(2.0 * N.z * N.x, 2.0 * N.z * N.y, 2.0 * N.z * N.z - 1.0);
    float strip = uFx * max(0.0, 1.0 - abs(R.x + R.y * 0.35 + 0.42) / 0.09) * max(0.0, 1.0 - abs(R.y + 0.25) / 0.35) * gloss;
    float fres = 0.04 + 0.96 * pow(1.0 - N.z, 5.0);
    float env = 0.10 + 0.10 * (-R.y) + 0.22 * pow(max(0.0, 1.0 - length(vec2(R.x + 0.25, R.y + 0.3)) / 0.5), 2.0) * uFx;
    float inkc = 0.028 + fres * env * gloss + strip * 0.55 * (0.4 + fres) + spec;
    vec3 ink = vec3(inkc, inkc, inkc * 1.03 + 0.004);
    ink = mix(ink, vec3(0.16, 0.14, 0.13) * 0.9, g * 0.35); // soaked ink: browner, flatter
    // fading: black ink -> warm grey wash -> damp paper (darker, a little sheen) -> bare paper
    vec3 grey = mix(paper * 0.80, vec3(0.30, 0.29, 0.28), smoothstep(0.25, 0.60, dens));
    vec3 damp = paper * (1.0 - 0.20 * smoothstep(0.0, 0.20, dens)) + 0.05 * pow(ndh, 30.0) * smoothstep(0.02, 0.4, dens);
    vec3 faded = mix(damp, grey, smoothstep(0.14, 0.45, dens));
    vec3 body = mix(faded, ink, full);
    col = mix(col, body, m);
  }
  // stone discs
  for (int k = 0; k < 4; k++){
    float a = uDisc[k].w; if (a <= 0.0) continue;
    vec2 c = uDisc[k].xy; float r = uDisc[k].z * (1.0 + 0.06 * (1.0 - a));
    // soft shadow, offset away from the light
    float sd = length(p - (c + vec2(8.0, 9.0) * (1.0 + 0.8 * (1.0 - a))));
    col *= 1.0 - 0.5 * a * (1.0 - smoothstep(r - 6.0, r + 12.0, sd));
    vec2 d = p - c; float dl = length(d);
    float cover = clamp(r + 0.5 - dl, 0.0, 1.0) * a;
    if (cover > 0.0) {
      float bev = r * 0.20, e = r - dl;
      vec3 N = vec3(0.0, 0.0, 1.0);
      if (e < bev) { float q = 1.0 - e / bev; float s2 = sin(q * 1.2); N = vec3(d / max(dl, 0.001) * s2, cos(q * 1.2)); }
      N.xy += (vec2(vn(p * 0.35 + c), vn(p * 0.35 + c.yx)) - 0.5) * 0.10;
      N = normalize(N);
      float df = max(0.0, dot(N, L));
      float sp = pow(max(0.0, dot(N, H)), 18.0) * 0.07;
      float mott = 0.88 + 0.2 * fbm(p * 0.03 + c, 4);
      float spk = vn(p * 1.3) > 0.88 ? 0.8 : 1.0;
      vec3 tone = vec3(0.60, 0.58, 0.54) * uDiscB[k].y;
      vec3 stone = tone * (0.30 + 0.78 * df) * mott * spk + sp;
      col = mix(col, stone, cover);
    }
  }
  col = mix(col, col * vec3(0.93, 0.93, 0.92) + vec3(0.03), uClouding);
  gl_FragColor = vec4(col, 1.0);
}`;
