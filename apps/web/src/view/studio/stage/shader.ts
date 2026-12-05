export const vertexShader = `
  uniform float uTime;
  uniform float uScale;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vWave;

  void main() {
    vec3 p = position * uScale;
    vWave = sin(p.x + uTime) * sin(p.y * 1.3 - uTime) * cos(p.z + uTime * 0.4);
    vec4 viewPosition = modelViewMatrix * vec4(position + normal * vWave * uIntensity, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = -viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
  }
`

export const fragmentShader = `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec2 uAlpha;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vWave;

  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.0);
    float blend = clamp(0.45 + vWave * 0.4 + rim * 0.35, 0.0, 1.0);
    gl_FragColor = vec4(mix(uColorA, uColorB, blend), mix(uAlpha.x, uAlpha.y, blend));
    #include <colorspace_fragment>
  }
`
