import { Studio } from 'src/studio'
import { StudioContext, useGlobal } from 'src/view/hooks/use-services'
import { StudioHeaderComp } from 'src/view/studio/header'
import { LeftPanelComp } from 'src/view/studio/left-panel'
import { RightPanelComp } from 'src/view/studio/right-panel'
import { StageComp } from 'src/view/studio/stage'

export const StudioComp = () => {
  const global = useGlobal()
  const [studio, setStudio] = useState<Studio>()

  useEffect(() => {
    const studio = new Studio(global)
    setStudio(studio)
    return () => studio.dispose()
  }, [global])

  if (!studio) return null
  return (
    <StudioContext.Provider value={studio}>
      <main className={cls()}>
        <StageComp />
        <header className={cx(cls('surface'), cls('header'))}>
          <StudioHeaderComp />
        </header>
        <LeftPanelComp className={cx(cls('surface'), cls('left'))} />
        <RightPanelComp className={cx(cls('surface'), cls('right'))} />
      </main>
    </StudioContext.Provider>
  )
}

const cls = classes(css`
  @layer local-components {
    position: relative;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    &-surface {
      position: absolute;
      z-index: var(--z-studio-ui);
      min-width: 0;
      min-height: 0;
      overflow: hidden;
      border: var(--border-width) solid var(--border-color);
      border-radius: var(--radius-panel);
      background: var(--bg-surface);
      box-shadow: var(--shadow-md);
    }
    &-header {
      inset: var(--studio-gap) var(--studio-gap) auto;
      width: auto;
      height: var(--studio-header-height);
    }
    &-left {
      top: var(--studio-panel-top);
      left: var(--studio-gap);
      width: var(--studio-left-width);
      height: var(--studio-left-height);
    }
    &-right {
      top: var(--studio-panel-top);
      right: var(--studio-gap);
      bottom: var(--studio-gap);
      width: var(--studio-right-width);
    }
    @media (max-width: 760px) {
      &-left,
      &-right {
        top: auto;
        bottom: var(--studio-gap);
      }
      &-left {
        width: min(var(--studio-left-width), 33vw);
      }
      &-right {
        width: min(var(--studio-right-width), calc(67vw - 3 * var(--studio-gap)));
        height: var(--studio-compact-panel-height);
      }
    }
  }
`)
