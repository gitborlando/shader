import { Crosshair } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { Studio } from 'src/studio'
import { previewSnapshotSchema } from 'src/studio/preview-snapshot'
import { Btn } from 'src/view/component/primitive/btn'
import { Lucide } from 'src/view/component/primitive/lucide'
import {
  StudioContext,
  useGlobal,
  useStudioServices,
} from 'src/view/hooks/use-services'
import { SceneCanvasComp } from 'src/view/studio/stage'

export const MobilePreviewPage = () => {
  const global = useGlobal()
  const [query] = useSearchParams()
  const id = query.get('id')
  const [result, setResult] = useState<{ id: string; studio: Studio | null }>()

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    const { signal } = controller
    let studio: Studio | undefined
    const load = async () => {
      try {
        const response = await fetch(
          '/__preview/snapshot?' + new URLSearchParams({ id }),
          { signal },
        )
        if (!response.ok) throw new Error('预览不可用')
        const snapshot = previewSnapshotSchema.parse(await response.json())
        if (signal.aborted) return
        studio = new Studio(global)
        studio.resolve('shaderParams').applySnapshot(snapshot, { persist: false })
        const scene = studio.resolve('scene')
        scene.setBackground(snapshot.background)
        scene.showGrid = snapshot.showGrid
        scene.showAxes = snapshot.showAxes
        scene.pathTracing = snapshot.pathTracing
        scene.setPathTracerMaxSamples(snapshot.pathTracerMaxSamples)
        scene.showEnvBackground = snapshot.showEnvBackground
        setResult({ id, studio })
      } catch {
        if (!signal.aborted) setResult({ id, studio: null })
      }
    }
    void load()
    return () => {
      controller.abort()
      studio?.dispose()
    }
  }, [global, id])

  return (
    <main className={cls()}>
      {!id && <p role='status'>缺少预览链接，请重新扫码。</p>}
      {id && result?.id !== id && <p role='status'>正在加载预览…</p>}
      {id &&
        result?.id === id &&
        (result.studio ? (
          <StudioContext.Provider value={result.studio}>
            <PreviewSceneComp />
          </StudioContext.Provider>
        ) : (
          <p role='status'>预览已失效或无法访问，请在工作台重新生成二维码。</p>
        ))}
    </main>
  )
}

const PreviewSceneComp = () => {
  const { scene } = useStudioServices()
  return (
    <>
      <SceneCanvasComp fitPortrait />
      <Btn
        className={cls('reset')}
        size='md'
        variant='outline'
        aria-label='重置视角'
        title='重置视角'
        icon={<Lucide icon={Crosshair} />}
        onClick={scene.resetCamera}
      />
    </>
  )
}

const cls = classes(css`
  @layer local-components {
    position: relative;
    display: grid;
    width: 100vw;
    height: 100dvh;
    touch-action: none;
    > p {
      place-self: center;
      padding: var(--space-xl);
      font-size: var(--font-size-md);
      text-align: center;
      color: var(--text-secondary);
    }
    &-reset {
      position: absolute;
      right: max(var(--space-xl), env(safe-area-inset-right));
      bottom: max(var(--space-xl), env(safe-area-inset-bottom));
      background: var(--bg-surface);
    }
  }
`)
