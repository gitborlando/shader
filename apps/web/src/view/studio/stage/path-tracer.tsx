import { useFrame, useThree } from '@react-three/fiber'
import { useStudioServices } from 'src/view/hooks/use-services'
import { backgrounds } from 'src/view/studio/stage/backgrounds'
import { cardUnit } from 'src/view/studio/stage/card-geometry'
import type { CardPathTraceData } from 'src/view/studio/stage/card-mesh'
import { getEnvironmentTexture } from 'src/view/studio/stage/environment-texture'
import {
  displayFragment,
  fullscreenVertex,
  pathTracerFragment,
} from 'src/view/studio/stage/path-tracer-shader'
import {
  Camera,
  Color,
  GLSL3,
  FloatType,
  LinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  NearestFilter,
  PerspectiveCamera,
  PlaneGeometry,
  RawShaderMaterial,
  Scene as ThreeScene,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from 'three'

export const pathTracerSample = { current: 0 }

export const PathTracerComp = () => {
  const { scene: sceneState, shaderParams: p } = useStudioServices()
  const { gl, camera, scene } = useThree()
  const state = useRef<ReturnType<typeof createState>>()
  const sample = useRef(0)
  const previousMaxSamples = useRef(sceneState.pathTracerMaxSamples)

  useEffect(() => () => state.current?.dispose(), [])

  useFrame(() => {
    const environment = getEnvironmentTexture()
    const card = scene.getObjectByName('path-trace-card')
    const maps = card?.userData.pathTrace as CardPathTraceData | undefined
    if (
      !sceneState.pathTracing ||
      !environment ||
      !card ||
      !maps ||
      !(camera instanceof PerspectiveCamera) ||
      !gl.extensions.has('EXT_color_buffer_float')
    ) {
      sample.current = pathTracerSample.current = 0
      gl.setRenderTarget(null)
      gl.render(scene, camera)
      return
    }

    let current = state.current
    if (
      !current ||
      current.width !== gl.domElement.width ||
      current.height !== gl.domElement.height
    ) {
      current?.dispose()
      current = state.current = createState(gl)
      sample.current = 0
    }
    card.updateWorldMatrix(true, false)
    camera.updateWorldMatrix(true, false)
    const snapshot = [
      camera.fov,
      camera.aspect,
      camera.zoom,
      sceneState.showEnvBackground,
      sceneState.background,
      p.basePreset,
      p.width,
      p.height,
      p.cornerRadius,
      p.thickness,
      p.roughness,
      p.metalness,
      p.normalScale,
      p.clearcoat,
      p.foilRepeat,
      p.rainbowStrength,
      p.rainbowThreshold,
      p.envIntensity,
      p.envRotation,
      p.useWhiteInk,
      p.invertWhiteInk,
      p.lenticularAxis,
      p.lenticularLines,
      p.lenticularSensitivity,
      p.lenticularBump,
      maps.version,
    ].join('|')
    const changed =
      current.snapshot !== snapshot ||
      current.environment !== environment ||
      current.maps !== maps ||
      !current.cardMatrix.equals(card.matrixWorld) ||
      !current.cameraMatrix.equals(camera.matrixWorld)

    if (changed) {
      sample.current = 0
      current.snapshot = snapshot
      current.environment = environment
      current.maps = maps
      current.cardMatrix.copy(card.matrixWorld)
      current.cameraMatrix.copy(camera.matrixWorld)
      const u = current.trace.uniforms
      u.uEnvironment.value = environment
      u.uCardInverse.value.copy(card.matrixWorld).invert()
      u.uCamPos.value.setFromMatrixPosition(camera.matrixWorld)
      u.uCamRight.value.setFromMatrixColumn(camera.matrixWorld, 0).normalize()
      u.uCamUp.value.setFromMatrixColumn(camera.matrixWorld, 1).normalize()
      u.uCamForward.value
        .setFromMatrixColumn(camera.matrixWorld, 2)
        .normalize()
        .negate()
      u.uTanFov.value = Math.tan(MathUtils.degToRad(camera.fov) / 2) / camera.zoom
      u.uAspect.value = camera.aspect
      u.uHalfSize.value
        .set(p.width, p.height, p.thickness)
        .multiplyScalar(cardUnit / 2)
      u.uCornerRadius.value = p.cornerRadius * cardUnit
      u.uIntensity.value = p.envIntensity
      u.uRotation.value = MathUtils.degToRad(p.envRotation)
      u.uRoughness.value = p.roughness
      u.uMetalness.value = p.metalness
      u.uNormalScale.value = p.normalScale
      u.uClearcoat.value = p.clearcoat
      u.uFoilRepeat.value = p.foilRepeat
      u.uRainbowStrength.value = p.rainbowStrength
      u.uRainbowThreshold.value = p.rainbowThreshold
      u.uUseInk.value = p.useWhiteInk
      u.uInvertInk.value = p.invertWhiteInk
      u.uLenticularAxis.value = p.lenticularAxis === 'x' ? 0 : 1
      u.uLenticularLines.value = p.lenticularLines
      u.uLenticularSensitivity.value = p.lenticularSensitivity
      u.uLenticularBump.value = p.lenticularBump
      u.uBase.value = cardBases[p.basePreset]
      u.uSilverShell.value = p.basePreset === 'silver-shell'
      u.uShellMap.value = maps.albedo
      u.uNormalMap.value = maps.normal
      u.uFoilMap.value = maps.foil
      u.uUserMap.value = maps.userMap
      u.uInkMap.value = maps.inkMap
      u.uLenticularMapB.value = maps.lenticularMapB
      u.uHasUserMap.value = maps.hasUserMap
      u.uHasInkMap.value = maps.hasInkMap
      u.uInkUseAlpha.value = maps.inkUseAlpha
      u.uHasLenticularMapB.value = maps.hasLenticularMapB
      u.uShowEnvironment.value = sceneState.showEnvBackground
      const { r, g, b } = current.background.set(backgrounds[sceneState.background])
      u.uBackground.value.set(r, g, b)
    }

    const maxSamples = sceneState.pathTracerMaxSamples
    if (maxSamples < previousMaxSamples.current) sample.current = 0
    previousMaxSamples.current = maxSamples

    const sppPerFrame = changed ? 1 : 4
    for (let i = 0; i < sppPerFrame && sample.current < maxSamples; i++) {
      const next = 1 - current.active
      current.trace.uniforms.uPrevious.value =
        current.targets[current.active].texture
      current.trace.uniforms.uSample.value = sample.current
      gl.setRenderTarget(current.targets[next])
      gl.render(current.traceScene, current.camera)
      current.active = next
      sample.current++
    }
    pathTracerSample.current = sample.current
    current.display.uniforms.uTexture.value = current.targets[current.active].texture
    gl.setRenderTarget(null)
    gl.render(current.displayScene, current.camera)
  }, 1)
  return null
}

const cardBases = {
  'silver-shell': 0,
  'silver-cloud': 0,
  white: 1,
  clear: 2,
  lenticular: 3,
}

const createState = (gl: WebGLRenderer) => {
  const { width, height } = gl.domElement
  const scale = Math.min(1, 1280 / Math.max(1, width, height))
  const targetWidth = Math.max(1, Math.round(width * scale))
  const targetHeight = Math.max(1, Math.round(height * scale))
  const filter = gl.extensions.has('OES_texture_float_linear')
    ? LinearFilter
    : NearestFilter
  const targets = [0, 1].map(
    () =>
      new WebGLRenderTarget(targetWidth, targetHeight, {
        type: FloatType,
        minFilter: filter,
        magFilter: filter,
        depthBuffer: false,
      }),
  )
  const uniform = <T,>(value: T) => ({ value })
  const texture = () => uniform<Texture | null>(null)
  const pass = {
    vertexShader: fullscreenVertex,
    glslVersion: GLSL3,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  } as const
  const trace = new RawShaderMaterial({
    ...pass,
    fragmentShader: pathTracerFragment,
    uniforms: {
      uPrevious: texture(),
      uEnvironment: texture(),
      uShellMap: texture(),
      uNormalMap: texture(),
      uFoilMap: texture(),
      uUserMap: texture(),
      uInkMap: texture(),
      uLenticularMapB: texture(),
      uCardInverse: uniform(new Matrix4()),
      uCamPos: uniform(new Vector3()),
      uCamRight: uniform(new Vector3()),
      uCamUp: uniform(new Vector3()),
      uCamForward: uniform(new Vector3()),
      uResolution: uniform(new Vector2(targetWidth, targetHeight)),
      uHalfSize: uniform(new Vector3()),
      uBackground: uniform(new Vector3()),
      uTanFov: uniform(0),
      uAspect: uniform(1),
      uCornerRadius: uniform(0),
      uIntensity: uniform(1),
      uRotation: uniform(0),
      uSample: uniform(0),
      uRoughness: uniform(0),
      uMetalness: uniform(0),
      uNormalScale: uniform(0),
      uClearcoat: uniform(0),
      uFoilRepeat: uniform(1),
      uRainbowStrength: uniform(0),
      uRainbowThreshold: uniform(0),
      uLenticularAxis: uniform(0),
      uLenticularLines: uniform(0),
      uLenticularSensitivity: uniform(0),
      uLenticularBump: uniform(0),
      uBase: uniform(0),
      uSilverShell: uniform(false),
      uShowEnvironment: uniform(false),
      uHasUserMap: uniform(false),
      uHasInkMap: uniform(false),
      uInkUseAlpha: uniform(false),
      uUseInk: uniform(false),
      uInvertInk: uniform(false),
      uHasLenticularMapB: uniform(false),
    },
  })
  const display = new RawShaderMaterial({
    ...pass,
    fragmentShader: displayFragment,
    uniforms: { uTexture: texture() },
  })
  const geometry = new PlaneGeometry(2, 2)
  const traceScene = new ThreeScene()
  const displayScene = new ThreeScene()
  const attach = (scene: ThreeScene, material: RawShaderMaterial) => {
    const mesh = new Mesh(geometry, material)
    mesh.frustumCulled = false
    scene.add(mesh)
  }
  attach(traceScene, trace)
  attach(displayScene, display)
  return {
    targets,
    trace,
    display,
    traceScene,
    displayScene,
    camera: new Camera(),
    active: 0,
    width,
    height,
    snapshot: '',
    background: new Color(),
    environment: undefined as Texture | undefined,
    maps: undefined as CardPathTraceData | undefined,
    cardMatrix: new Matrix4(),
    cameraMatrix: new Matrix4(),
    dispose: () => {
      targets.forEach((target) => target.dispose())
      trace.dispose()
      display.dispose()
      geometry.dispose()
    },
  }
}
