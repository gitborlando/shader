import { GripHorizontal } from 'lucide-react'
import { rgbaFromObject } from 'src/shared/color'
import { backgrounds } from 'src/studio/scene'
import { geometries } from 'src/studio/shader-params'
import { InputNum } from 'src/view/component/control/input-num'
import { Popover } from 'src/view/component/control/popover'
import { ScrollArea } from 'src/view/component/control/scroll-area'
import { Segments } from 'src/view/component/control/segments'
import { Select } from 'src/view/component/control/select'
import { Slider } from 'src/view/component/control/slider'
import { Switch } from 'src/view/component/control/switch'
import { FieldRow } from 'src/view/component/pattern/field-row'
import { Btn } from 'src/view/component/primitive/btn'
import { Lucide } from 'src/view/component/primitive/lucide'
import { useStudioServices } from 'src/view/hooks/use-services'
import { ColorPicker } from 'src/view/studio/common/color-picker'
import { SectionComp } from 'src/view/studio/right-panel/section'

const geometryLabels = {
  sphere: '球体',
  torusKnot: '环面结',
  box: '方块',
  plane: '平面',
}
const backgroundLabels = { light: '浅灰', dark: '深灰', black: '纯黑' }
const colorLabels = { colorA: '颜色 A', colorB: '颜色 B' }
const displayLabels = {
  playing: '播放动画',
  wireframe: '线框',
  autoRotate: '自动旋转',
}

const ranges = {
  speed: { label: '速度', min: 0, max: 4, step: 0.01 },
  scale: { label: '缩放', min: 0.1, max: 12, step: 0.01 },
  intensity: { label: '强度', min: 0, max: 0.65, step: 0.01 },
}

export const RightPanelComp = observer(({ className }: { className: string }) => {
  const { scene, shaderParams: params } = useStudioServices()
  const [openColor, setOpenColor] = useState<'colorA' | 'colorB'>()

  return (
    <aside className={className} aria-label='Shader 参数'>
      <ScrollArea orientation='vertical'>
        <SectionComp title='模型与场景'>
          <Segments
            size='sm'
            fullWidth
            aria-label='几何体'
            options={geometries.map((value) => ({
              value,
              label: geometryLabels[value],
            }))}
            value={params.geometry}
            onChange={params.setGeometry}
          />
          <Select
            size='sm'
            aria-label='背景'
            options={backgrounds.map((value) => ({
              value,
              label: backgroundLabels[value],
            }))}
            value={scene.background}
            onChange={scene.setBackground}
          />
        </SectionComp>
        <SectionComp title='Shader 参数'>
          {(['speed', 'scale', 'intensity'] as const).map((key) => {
            const { label, ...range } = ranges[key]
            return (
              <G key={key} className={cls('parameter')} gap='var(--space-xs)'>
                <span>{label}</span>
                <G
                  horizontal='minmax(0, 1fr) var(--parameter-input-width)'
                  gap='var(--space-md)'
                  ai='center'>
                  <Slider
                    size='sm'
                    aria-label={label}
                    {...range}
                    value={params[key]}
                    onChange={(value) => {
                      params[key] = value
                    }}
                  />
                  <InputNum
                    size='sm'
                    aria-label={label}
                    {...range}
                    value={params[key]}
                    prefix={<Lucide icon={GripHorizontal} />}
                    slideRate={range.step}
                    onChange={(value) => {
                      if (typeof value === 'number')
                        params[key] = Math.min(range.max, Math.max(range.min, value))
                    }}
                  />
                </G>
              </G>
            )
          })}
        </SectionComp>
        <SectionComp title='颜色'>
          {(['colorA', 'colorB'] as const).map((key) => (
            <FieldRow key={key} label={colorLabels[key]} size='sm'>
              <Popover
                placement='left'
                open={openColor === key}
                onOpenChange={(open) => setOpenColor(open ? key : undefined)}
                trigger={
                  <Btn
                    size='sm'
                    variant='outline'
                    aria-label={colorLabels[key]}
                    icon={
                      <span
                        className={cls('swatch')}
                        style={{ background: rgbaFromObject(params[key]) }}
                      />
                    }
                  />
                }>
                {openColor === key && (
                  <ColorPicker
                    color={params[key]}
                    onChange={(value) => {
                      params[key] = value
                    }}
                  />
                )}
              </Popover>
            </FieldRow>
          ))}
        </SectionComp>
        <SectionComp title='显示'>
          {(['playing', 'wireframe', 'autoRotate'] as const).map((key) => (
            <Switch
              key={key}
              size='sm'
              label={displayLabels[key]}
              checked={params[key]}
              onChange={(value) => {
                params[key] = value
              }}
            />
          ))}
          <Switch
            size='sm'
            label='参考网格'
            checked={scene.showGrid}
            onChange={(value) => {
              scene.showGrid = value
            }}
          />
          <Switch
            size='sm'
            label='坐标轴'
            checked={scene.showAxes}
            onChange={(value) => {
              scene.showAxes = value
            }}
          />
          <Btn size='sm' variant='outline' onClick={params.reset}>
            重置参数
          </Btn>
        </SectionComp>
      </ScrollArea>
    </aside>
  )
})

const cls = classes(css`
  @layer local-components {
    &-parameter {
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
    }
    &-swatch {
      width: var(--icon-size-sm);
      aspect-ratio: 1;
      border-radius: var(--radius-sm);
      border: var(--border-width) solid var(--border-color);
    }
  }
`)
