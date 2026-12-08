import { ContactShadows, Grid as SceneGrid, OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useContextMenu } from 'src/view/features/context-menu'
import { useStudioServices } from 'src/view/hooks/use-services'
import { useStudioMenu } from 'src/view/studio/common/use-studio-menu'
import { backgrounds } from 'src/view/studio/stage/backgrounds'
import { CardMeshComp } from 'src/view/studio/stage/card-mesh'
import { SceneEnvironmentComp } from 'src/view/studio/stage/scene-environment'
import { PathTracerComp, pathTracerSample } from 'src/view/studio/stage/path-tracer'

const cameraPosition: [number, number, number] = [0, 0.2, 3.6]
const floorY = -1.25
const foilShadowScale: [number, number] = [3, 0.9]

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
      <SceneCanvasComp />
      {setting.showFPS && <FPSComp />}
      <PathTracerStatusComp />
    </G>
  )
})

export const SceneCanvasComp = observer(
  ({ fitPortrait = false }: { fitPortrait?: boolean }) => {
    const { setting } = useStudioServices()
    const aspect = Math.min(1, window.innerWidth / window.innerHeight)
    const position: [number, number, number] = fitPortrait
      ? [0, 0.2, Math.max(cameraPosition[2], 2.1 / aspect)]
      : cameraPosition

    return (
      <Canvas
        key={String(setting.antialias)}
        gl={{ antialias: setting.antialias }}
        dpr={[1, setting.dpr]}
        camera={{ position, fov: 45 }}
        style={{ userSelect: 'none', touchAction: 'none' }}>
        <SceneContentComp />
      </Canvas>
    )
  },
)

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
        enableRotate={false}
        enablePan={false}
        enableZoom
      />
      {scene.showGrid && (
        <SceneGrid position={[0, floorY, 0]} args={[10, 10]} fadeDistance={14} />
      )}
      {scene.showAxes && <axesHelper args={[2]} />}
      <SceneEnvironmentComp />
      <ambientLight intensity={0.55} />
      <directionalLight position={[2, 3, 4]} intensity={1.1} />
      <CardMeshComp />
      <PathTracerComp />
      {shaderParams.basePreset === 'silver-shell' &&
        scene.background !== 'black' && (
          <ContactShadows
            position={[0, floorY + 0.002, 0]}
            opacity={scene.background === 'light' ? 0.25 : 0.18}
            scale={foilShadowScale}
            blur={2.8}
            far={2.7}
            resolution={256}
            frames={1}
          />
        )}
    </>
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

const PathTracerStatusComp = observer(() => {
  const { scene } = useStudioServices()
  const enabled = scene.pathTracing
  const sampleLabel = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!enabled) return
    let frame = 0
    const tick = () => {
      if (sampleLabel.current)
        sampleLabel.current.innerText = String(pathTracerSample.current)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [enabled])
  if (!enabled) return null
  return (
    <output className={cls('path-tracer-status')}>
      路径追踪 · <span ref={sampleLabel}>0</span> / {scene.pathTracerMaxSamples} spp
    </output>
  )
})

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
    &-path-tracer-status {
      position: absolute;
      top: var(--studio-panel-top);
      left: calc(50% + 86px);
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
