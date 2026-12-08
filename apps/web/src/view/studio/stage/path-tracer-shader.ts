export const fullscreenVertex = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position, 1.0);
}`

export const pathTracerFragment = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 outColor;

uniform sampler2D uPrevious, uEnvironment, uShellMap, uNormalMap, uFoilMap;
uniform sampler2D uUserMap, uInkMap, uLenticularMapB;
uniform mat4 uCardInverse;
uniform vec3 uCamPos, uCamRight, uCamUp, uCamForward, uHalfSize, uBackground;
uniform vec2 uResolution;
uniform float uTanFov, uAspect, uCornerRadius, uIntensity, uRotation;
uniform float uRoughness, uMetalness, uNormalScale, uClearcoat, uFoilRepeat;
uniform float uRainbowStrength, uRainbowThreshold;
uniform float uLenticularLines, uLenticularSensitivity, uLenticularBump;
uniform int uSample, uBase, uLenticularAxis;
uniform bool uShowEnvironment, uSilverShell, uHasUserMap, uHasInkMap;
uniform bool uInkUseAlpha, uUseInk, uInvertInk, uHasLenticularMapB;

const float PI = 3.14159265359;
const float TAU = 2.0 * PI;
const float EPS = 0.00001;
const int MAX_BOUNCES = 4;
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
uint rng;

uint pcg(uint x) {
  uint word = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return (word >> 22u) ^ word;
}

float random() {
  rng = rng * 747796405u + 2891336453u;
  return float(pcg(rng) >> 8u) * (1.0 / 16777216.0);
}

vec2 random2() {
  float x = random();
  return vec2(x, random());
}

// Intersect the extruded rounded rectangle in card space. Keep the original
// world-ray parameter (don't normalize the transformed direction).
bool hitCard(vec3 ro, vec3 rd, out float t, out vec3 n) {
  float nearT = -1e20;
  float farT = 1e20;
  for (int axis = 0; axis < 3; ++axis) {
    if (abs(rd[axis]) < 1e-8) {
      if (abs(ro[axis]) > uHalfSize[axis]) return false;
      continue;
    }
    float a = (-uHalfSize[axis] - ro[axis]) / rd[axis];
    float b = ( uHalfSize[axis] - ro[axis]) / rd[axis];
    nearT = max(nearT, min(a, b));
    farT = min(farT, max(a, b));
  }
  if (nearT > farT || farT <= EPS) return false;

  float r = clamp(uCornerRadius, 0.0, min(uHalfSize.x, uHalfSize.y));
  vec2 inner = uHalfSize.xy - r;
  t = 1e20;
  // Planar end caps and the four flat spans of the border.
  for (int axis = 0; axis < 3; ++axis) {
    if (abs(rd[axis]) < 1e-8) continue;
    for (int side = -1; side <= 1; side += 2) {
      float s = float(side);
      float q = (s * uHalfSize[axis] - ro[axis]) / rd[axis];
      if (q <= EPS || q >= t || q < nearT - EPS || q > farT + EPS) continue;
      vec3 p = ro + q * rd;
      if (axis == 2) {
        vec2 corner = max(abs(p.xy) - inner, 0.0);
        if (length(corner) > r + EPS) continue;
      } else if (abs(p[1 - axis]) > inner[1 - axis] + EPS || abs(p.z) > uHalfSize.z + EPS) {
        continue;
      }
      n = vec3(0.0);
      n[axis] = s;
      t = q;
    }
  }

  // The rounded spans are quarter cylinders. Try both roots, including exits.
  float a = dot(rd.xy, rd.xy);
  if (r > 0.0 && a > 1e-12) {
    for (int i = 0; i < 4; ++i) {
      vec2 quadrant = vec2((i & 1) != 0 ? 1.0 : -1.0, (i & 2) != 0 ? 1.0 : -1.0);
      vec2 oc = ro.xy - quadrant * inner;
      float b = dot(oc, rd.xy);
      float disc = b * b - a * (dot(oc, oc) - r * r);
      if (disc < 0.0) continue;
      float root = sqrt(disc);
      for (int side = -1; side <= 1; side += 2) {
        float q = (-b + float(side) * root) / a;
        if (q <= EPS || q >= t || q < nearT - EPS || q > farT + EPS) continue;
        vec2 radial = oc + q * rd.xy;
        if (any(lessThan(radial * quadrant, vec2(-EPS)))) continue;
        if (abs(ro.z + q * rd.z) > uHalfSize.z + EPS) continue;
        n = vec3(normalize(radial), 0.0);
        t = q;
      }
    }
  }
  return t < 1e20;
}

vec3 sampleEnv(vec3 d, int bounce) {
  if (bounce == 0 && !uShowEnvironment) return uBackground;
  // Three.js samples its PMREM using the inverse of the scene's Y rotation.
  float c = cos(uRotation), s = sin(uRotation);
  d = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
  float longitude = abs(d.x) + abs(d.z) > 1e-7 ? atan(d.z, d.x) : 0.0;
  vec2 uv = vec2(longitude / TAU + 0.5, asin(clamp(d.y, -1.0, 1.0)) / PI + 0.5);
  vec3 radiance = textureLod(uEnvironment, uv, 0.0).rgb * uIntensity;
  if (bounce == 0) return radiance;
  return radiance * min(1.0, 24.0 / max(max(radiance.r, radiance.g), max(radiance.b, EPS)));
}

float foilHash(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float foilGrain(vec2 p) {
  vec2 c = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(foilHash(c), foilHash(c + vec2(1, 0)), f.x),
             mix(foilHash(c + vec2(0, 1)), foilHash(c + 1.0), f.x), f.y) - 0.5;
}

// Explicit mip levels: implicit derivatives aren't reliable after divergent hits.
vec4 sampleMap(sampler2D map, vec2 uv, vec2 footprint) {
  vec2 texels = footprint * vec2(textureSize(map, 0));
  return textureLod(map, uv, log2(max(1.0, max(texels.x, texels.y))));
}

struct Surface {
  vec3 color;
  vec3 normal;
  float roughness;
  float metalness;
  float ink;
  float artworkAlpha;
};

Surface cardSurface(vec2 uv, vec2 footprint, vec3 localView, bool face) {
  Surface m = Surface(vec3(0.855), vec3(0, 0, 1), 0.36, 0.0, 0.0, 0.0);
  if (!face) return m;

  vec4 artwork = vec4(1, 1, 1, 0);
  if (uHasUserMap) artwork = sampleMap(uUserMap, uv, footprint);
  m.artworkAlpha = artwork.a;
  m.roughness = uRoughness;
  if (uBase == 3) {
    float tilt = localView[uLenticularAxis];
    float phase = fract(uv[uLenticularAxis] * uLenticularLines);
    float ridge = 1.0 - smoothstep(0.25, 1.0, footprint[uLenticularAxis] * uLenticularLines);
    float blend = smoothstep(-0.32, 0.32, tilt * uLenticularSensitivity + (phase - 0.5) * 0.22 * ridge);
    vec3 a = uHasUserMap ? artwork.rgb : vec3(0.24, 0.46, 0.92);
    vec3 b = vec3(0.95, 0.36, 0.52);
    if (uHasLenticularMapB) b = sampleMap(uLenticularMapB, uv, footprint).rgb;
    m.color = mix(a, b, blend);
    m.normal[uLenticularAxis] = cos(phase * TAU) * uLenticularBump * ridge;
    m.roughness = min(m.roughness, 0.18);
    return m;
  }

  if (uHasInkMap && uUseInk) {
    vec4 mask = sampleMap(uInkMap, uv, footprint);
    m.ink = uInkUseAlpha ? mask.a : dot(mask.rgb, LUMA);
    if (uInvertInk) m.ink = 1.0 - m.ink;
  }
  vec3 substrate = vec3(1.0);
  if (uBase == 0) {
    vec2 aspect = vec2(uHalfSize.x / uHalfSize.y, 1.0);
    vec2 cardUv = uv * aspect;
    vec2 foilUv = fract(cardUv * uFoilRepeat);
    vec2 foilFootprint = footprint * aspect * uFoilRepeat;
    substrate = sampleMap(uShellMap, foilUv, foilFootprint).rgb;
    m.normal = sampleMap(uNormalMap, foilUv, foilFootprint).xyz * 2.0 - 1.0;
    float foil = sampleMap(uFoilMap, foilUv, foilFootprint).r;
    if (uSilverShell) {
      substrate = vec3(0.94, 0.96, 0.98) * mix(0.91, 1.0, dot(substrate, LUMA));
      vec2 grainUv = cardUv * 440.0;
      vec2 grainFootprint = footprint * aspect * 440.0;
      float grainFade = 1.0 - smoothstep(0.55, 1.55, max(grainFootprint.x, grainFootprint.y));
      vec2 grain = vec2(foilGrain(grainUv), foilGrain(grainUv + 19.3)) * grainFade;
      vec2 wave = sin(vec2(dot(cardUv, vec2(13.0, 7.0)) + 0.7,
                           dot(cardUv, vec2(-9.0, 16.0)) + 1.6));
      m.normal.xy = m.normal.xy * 0.14 + wave * 0.075 + grain * 0.055;
      m.roughness = clamp(m.roughness + (foil - 0.5) * 0.045 + grain.x * 0.025, 0.05, 1.0);
    } else {
      m.roughness = clamp(m.roughness * 0.4 + mix(0.06, 0.55, foil) * 0.8, 0.05, 0.85);
    }
    m.normal.xy *= uNormalScale * (1.0 - m.ink);
    m.metalness = uMetalness * (1.0 - m.ink);
  }
  vec3 printed = mix(vec3(1.0), artwork.rgb, artwork.a);
  m.color = mix(substrate * printed, printed, m.ink);
  m.roughness = mix(m.roughness, 0.72, m.ink);
  return m;
}

mat3 basis(vec3 n) {
  vec3 axis = abs(n.z) < 0.999 ? vec3(0, 0, 1) : vec3(1, 0, 0);
  vec3 t = normalize(cross(axis, n));
  return mat3(t, cross(n, t), n);
}

vec3 fresnel(vec3 f0, float cosine) {
  return f0 + (1.0 - f0) * pow(1.0 - clamp(cosine, 0.0, 1.0), 5.0);
}

float smithG1(float nd, float alpha) {
  return 2.0 * nd / max(nd + sqrt(alpha * alpha + (1.0 - alpha * alpha) * nd * nd), EPS);
}

bool sampleGGX(vec3 n, vec3 v, float roughness, vec3 f0, out vec3 wi, out vec3 weight) {
  float alpha = max(roughness * roughness, 0.0025);
  vec2 xi = random2();
  float phi = TAU * xi.x;
  float nh = sqrt((1.0 - xi.y) / (1.0 + (alpha * alpha - 1.0) * xi.y));
  float sh = sqrt(max(0.0, 1.0 - nh * nh));
  vec3 h = basis(n) * vec3(cos(phi) * sh, sin(phi) * sh, nh);
  float vh = dot(v, h), nv = dot(n, v);
  wi = reflect(-v, h);
  float nl = dot(n, wi);
  if (vh <= 0.0 || nl <= 0.0 || nv <= 0.0) return false;
  // BRDF * cos(theta_i) / pdf, with pdf = D(h) * nh / (4 * vh).
  weight = fresnel(f0, vh) * (smithG1(nv, alpha) * smithG1(nl, alpha) * vh) / max(nv * nh, EPS);
  return true;
}

vec3 sampleCosine(vec3 n) {
  vec2 xi = random2();
  float phi = TAU * xi.x;
  float s = sqrt(xi.y);
  return basis(n) * vec3(cos(phi) * s, sin(phi) * s, sqrt(1.0 - xi.y));
}

vec3 trace(vec3 ro, vec3 rd) {
  vec3 throughput = vec3(1.0);
  mat3 normalMatrix = transpose(mat3(uCardInverse));
  float pathLength = 0.0;
  float rainbowAmount = 0.0, rainbowHue = 0.0;
  for (int bounce = 0; bounce <= MAX_BOUNCES; ++bounce) {
    vec3 localOrigin = (uCardInverse * vec4(ro, 1.0)).xyz;
    vec3 localRay = mat3(uCardInverse) * rd;
    float t;
    vec3 localNormal;
    if (!hitCard(localOrigin, localRay, t, localNormal)) {
      vec3 light = sampleEnv(rd, bounce);
      if (rainbowAmount > 0.001) {
        float glint = smoothstep(uRainbowThreshold, uRainbowThreshold + 0.85, dot(light, LUMA));
        vec3 tint = 0.55 + 0.45 * cos(TAU * (rainbowHue + vec3(0.0, 0.33, 0.67)));
        light *= mix(vec3(1.0), tint * 1.45, glint * rainbowAmount);
      }
      return throughput * light;
    }
    if (bounce == MAX_BOUNCES) break;

    vec3 outward = normalize(normalMatrix * localNormal);
    bool entering = dot(rd, outward) < 0.0;
    vec3 ng = entering ? outward : -outward;
    vec3 pos = ro + t * rd;
    vec3 v = -rd, localView = -normalize(localRay);
    bool face = abs(localNormal.z) > 0.5;
    vec3 p = localOrigin + t * localRay;
    // ExtrudeGeometry UV convention: the back mirrors X, Y stays upright.
    vec2 uv = 0.5 + vec2(localNormal.z * p.x, p.y) / (2.0 * uHalfSize.xy);
    pathLength += t;
    float cone = pathLength * (2.0 * uTanFov / uResolution.y) / max(dot(ng, v), 0.12);
    vec2 footprint = cone * vec2(length(normalMatrix[0]), length(normalMatrix[1])) / (2.0 * uHalfSize.xy);
    Surface m = cardSurface(uv, footprint, localView, face);
    vec3 n = ng;
    if (face) {
      n = normalize(normalMatrix * vec3(localNormal.z * m.normal.x, m.normal.y, localNormal.z * max(m.normal.z, 0.001)));
      if (!entering) n = -n;
      if (dot(n, v) <= EPS) n = ng;
    }

    vec3 wi, weight;
    // Clear plastic is a solid dielectric. Surface printing competes with the
    // clear path only on entry; internal rays still see the plastic boundary.
    if (uBase == 2 && (!entering || random() >= mix(0.48 * m.artworkAlpha, 1.0, m.ink))) {
      const float ior = 1.5;
      float eta = entering ? 1.0 / ior : ior;
      vec3 transmitted = refract(rd, ng, eta);
      float f = fresnel(vec3(0.04), dot(v, ng)).r;
      if (dot(transmitted, transmitted) < EPS || random() < f) {
        wi = reflect(rd, ng);
      } else {
        wi = normalize(transmitted);
        throughput *= eta * eta;
      }
    } else {
      rainbowAmount = 0.0;
      float coat = face ? uClearcoat * (1.0 - m.ink) : 0.0;
      vec3 coatNormal = uBase == 3 ? n : ng;
      float coatF = fresnel(vec3(0.04), dot(coatNormal, v)).r;
      if (coat > 0.001 && random() < coat * coatF) {
        if (!sampleGGX(coatNormal, v, uSilverShell ? 0.45 : 0.04, vec3(0.04), wi, weight)) break;
        throughput *= weight / coatF;
      } else {
        vec3 f0 = mix(vec3(0.04), m.color, m.metalness);
        vec3 f = fresnel(f0, dot(n, v));
        float specChance = mix(clamp(dot(f, LUMA), 0.05, 0.95), 1.0, m.metalness);
        if (random() < specChance) {
          if (!sampleGGX(n, v, m.roughness, f0, wi, weight)) break;
          throughput *= weight / specChance;
          if (face && uBase == 0) {
            rainbowAmount = uRainbowStrength * (1.0 - m.ink) * m.metalness;
            rainbowHue = dot(localView.xy, vec2(0.55, 0.35)) + dot(uv, vec2(0.45, 0.35));
          }
        } else {
          wi = sampleCosine(n);
          throughput *= m.color * (1.0 - f) * (1.0 - m.metalness) / (1.0 - specChance);
        }
      }
      if (dot(wi, ng) <= 0.0) break;
    }
    ro = pos + (dot(wi, outward) > 0.0 ? 1.0 : -1.0) * outward * (4.0 * EPS);
    rd = wi;
  }
  return vec3(0.0);
}

void main() {
  uvec2 pixel = uvec2(gl_FragCoord.xy);
  rng = pixel.x + pixel.y * uint(uResolution.x);
  rng = pcg(rng ^ (uint(uSample) * 0x9e3779b9u));
  vec2 jitter = random2() - 0.5;
  vec2 screen = 2.0 * (gl_FragCoord.xy + jitter) / uResolution - 1.0;
  vec3 rd = normalize(uCamForward + uTanFov * (uCamRight * screen.x * uAspect + uCamUp * screen.y));
  vec3 color = min(trace(uCamPos, rd), vec3(60000.0));
  if (uSample > 0) {
    vec3 previous = texelFetch(uPrevious, ivec2(pixel), 0).rgb;
    color = mix(previous, color, 1.0 / (float(uSample) + 1.0));
  }
  outColor = vec4(color, 1.0);
}`

export const displayFragment = /* glsl */ `
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uTexture;

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 linearToSRGB(vec3 x) {
  return mix(1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, 12.92 * x, lessThanEqual(x, vec3(0.0031308)));
}

void main() {
  outColor = vec4(linearToSRGB(aces(texture(uTexture, vUv).rgb)), 1.0);
}`
