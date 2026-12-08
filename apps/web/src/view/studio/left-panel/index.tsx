import type { BasePreset } from 'src/studio/shader-params'
import { Btn } from 'src/view/component/primitive/btn'
import { useStudioServices } from 'src/view/hooks/use-services'
import { ScrollArea } from 'src/view/component/control/scroll-area'

const materials: { value: BasePreset; label: string }[] = [
  { value: 'silver-shell', label: '银月贝壳' },
  { value: 'silver-cloud', label: '银彩云' },
  { value: 'white', label: '白卡' },
  { value: 'clear', label: '透明卡' },
  { value: 'lenticular', label: '光栅变画' },
]

export const LeftPanelComp = observer(({ className }: { className: string }) => {
  const { shaderParams } = useStudioServices()
  return (
    <aside className={cx(className, cls())} aria-label='底材'>
      <G vertical='auto minmax(0, 1fr)'>
        <h2 className={cls('title')}>底材</h2>
        <ScrollArea orientation='vertical'>
          <G
            horizontal='repeat(2, minmax(0, 1fr))'
            gap='var(--space-xs)'
            className={cls('choices')}>
            {materials.map(({ value, label }) => (
              <Btn
                key={value}
                size='xs'
                active={shaderParams.basePreset === value}
                aria-pressed={shaderParams.basePreset === value}
                onClick={() => {
                  shaderParams.setBasePreset(value)
                }}>
                {label}
              </Btn>
            ))}
          </G>
        </ScrollArea>
      </G>
    </aside>
  )
})

const cls = classes(css`
  @layer local-components {
    &-title {
      padding: var(--space-md) var(--space-xl);
      border-bottom: var(--border-width) solid var(--border-color);
      color: var(--text-primary);
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-heading);
    }
    &-choices {
      height: auto;
      padding: var(--space-xs);
    }
  }
`)
