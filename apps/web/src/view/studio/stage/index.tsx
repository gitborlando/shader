import { Grid as SceneGrid, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Color, DoubleSide, ShaderMaterial, SRGBColorSpace, Vector2 } from 'three'
import { useContextMenu } from 'src/view/features/context-menu'
import { useStudioServices } from 'src/view/hooks/use-services'
import { useStudioMenu } from 'src/view/studio/common/use-studio-menu'
import { fragmentShader, vertexShader } from 'src/view/studio/stage/shader'

const cameraPosition: [number, number, number] = [0, 1.5, 4]
const backgrounds = { light: '#f3f4f6', dark: '#242730', black: '#000000' }
const geometryNodes = {
  sphere: <sphereGeometry args={[1, 96, 64]} />,
  torusKnot: <torusKnotGeometry args={[0.72, 0.26, 160, 32]} />,
  box: <boxGeometry args={[1.6, 1.6, 1.6, 32, 32, 32]} />,
  plane: <planeGeometry args={[2.2, 2.2, 64, 64]} />,
}

export const StageComp = observer(() => {
  const { setting } = useStudioServices()
  const menus = useStudioMenu()
  const contextMenu = useContextMenu()
  return (
    <G
      className={cls()}
      onContextMenu={(event) => {
        contextMenu.menus = menus
        contextMenu.open(event)
      }}>
      <Canvas
        key={String(setting.antialias)}
        gl={{ antialias: setting.antialias }}
        dpr={[1, setting.dpr]}
        camera={{ position: cameraPosition, fov: 45 }}>
        <SceneContentComp />
      </Canvas>
      {setting.showFPS && <FPSComp />}
    </G>
  )
})

const SceneContentComp = observer(() => {
  const { scene, shaderParams } = useStudioServices()
  const { cameraResetVersion } = scene
  const controls = useRef<React.ElementRef<typeof OrbitControls>>(null)
  useEffect(() => controls.current?.reset(), [cameraResetVersion])

  return (
    <>
      <color attach='background' args={[backgrounds[scene.background]]} />
      <OrbitControls
        ref={controls}
        enableDamping
        autoRotate={shaderParams.autoRotate}
      />
      {scene.showGrid && (
        <SceneGrid position={[0, -1.25, 0]} args={[10, 10]} fadeDistance={14} />
      )}
      {scene.showAxes && <axesHelper args={[2]} />}
      <DemoShaderMeshComp />
    </>
  )
})

const DemoShaderMeshComp = observer(() => {
  const { shaderParams: params } = useStudioServices()
  const material = useRef<ShaderMaterial>(null)
  const lastReset = useRef(params.timeResetVersion)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScale: { value: 3 },
      uIntensity: { value: 0.25 },
      uColorA: { value: new Color() },
      uColorB: { value: new Color() },
      uAlpha: { value: new Vector2(1, 1) },
    }),
    [],
  )

  useFrame((_, delta) => {
    if (!material.current) return
    const { uTime, uScale, uIntensity, uColorA, uColorB, uAlpha } =
      material.current.uniforms
    if (lastReset.current !== params.timeResetVersion) {
      lastReset.current = params.timeResetVersion
      uTime.value = 0
    } else if (params.playing) {
      uTime.value += Math.min(delta, 0.1) * params.speed
    }
    uScale.value = params.scale
    uIntensity.value = params.intensity
    const { colorA, colorB } = params
    uColorA.value.setRGB(
      colorA.r / 255,
      colorA.g / 255,
      colorA.b / 255,
      SRGBColorSpace,
    )
    uColorB.value.setRGB(
      colorB.r / 255,
      colorB.g / 255,
      colorB.b / 255,
      SRGBColorSpace,
    )
    uAlpha.value.set(colorA.a, colorB.a)
  })

  return (
    <mesh>
      {geometryNodes[params.geometry]}
      <shaderMaterial
        ref={material}
        {...{ uniforms, vertexShader, fragmentShader }}
        wireframe={params.wireframe}
        side={DoubleSide}
        transparent={params.colorA.a < 1 || params.colorB.a < 1}
      />
    </mesh>
  )
})

const FPSComp = () => {
  const label = useRef<HTMLOutputElement>(null)
  useEffect(() => {
    let start = performance.now()
    let count = 0
    let frame: number
    const tick = (now: number) => {
      count++
      if (now - start >= 500) {
        if (label.current)
          label.current.innerText = `${Math.round((count * 1000) / (now - start))} FPS`
        start = now
        count = 0
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <output className={cls('fps')} ref={label}>
      FPS
    </output>
  )
}

const cls = classes(css`
  @layer local-components {
    position: absolute;
    inset: 0;
    overflow: hidden;
    &-fps {
      position: absolute;
      top: var(--studio-panel-top);
      left: 50%;
      transform: translateX(-50%);
      padding: var(--space-xs) var(--space-md);
      border-radius: var(--radius-sm);
      background: var(--bg-surface);
      box-shadow: var(--shadow-sm);
      color: var(--text-secondary);
      font-size: var(--font-size-xs);
      font-variant-numeric: tabular-nums;
      pointer-events: none;
    }
  }
`)
