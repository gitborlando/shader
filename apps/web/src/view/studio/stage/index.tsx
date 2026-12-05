import {
  Environment,
  Grid as SceneGrid,
  Lightformer,
  OrbitControls,
} from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useContextMenu } from 'src/view/features/context-menu'
import { useStudioServices } from 'src/view/hooks/use-services'
import { useStudioMenu } from 'src/view/studio/common/use-studio-menu'
import { CardMeshComp } from 'src/view/studio/stage/card-mesh'

const cameraPosition: [number, number, number] = [0, 0.2, 3.6]
const backgrounds = { light: '#f3f4f6', dark: '#242730', black: '#000000' }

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
        camera={{ position, fov: 45 }}>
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
        autoRotate={shaderParams.autoRotate}
      />
      {scene.showGrid && (
        <SceneGrid position={[0, -1.25, 0]} args={[10, 10]} fadeDistance={14} />
      )}
      {scene.showAxes && <axesHelper args={[2]} />}
      <Environment resolution={256}>
        <Lightformer intensity={3} position={[-3, 2, 4]} scale={[2, 5, 1]} />
        <Lightformer
          intensity={2}
          position={[3, -1, 3]}
          rotation={[0, -0.5, 0]}
          scale={[1, 5, 1]}
        />
        <Lightformer
          intensity={2}
          position={[0, 2, -4]}
          rotation={[0, Math.PI, 0]}
          scale={[5, 3, 1]}
        />
      </Environment>
      <ambientLight intensity={0.55} />
      <directionalLight position={[2, 3, 4]} intensity={1.1} />
      <CardMeshComp />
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
