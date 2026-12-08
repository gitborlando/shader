import { GripHorizontal, Upload, X } from 'lucide-react'
import { pathTracerSampleOptions } from 'src/studio/scene'
import { isFoilPreset, type PrintMap } from 'src/studio/shader-params'
import { InputNum } from 'src/view/component/control/input-num'
import { ScrollArea } from 'src/view/component/control/scroll-area'
import { Segments } from 'src/view/component/control/segments'
import { Slider } from 'src/view/component/control/slider'
import { Switch } from 'src/view/component/control/switch'
import { Btn } from 'src/view/component/primitive/btn'
import { Lucide } from 'src/view/component/primitive/lucide'
import { useStudioServices } from 'src/view/hooks/use-services'
import { SectionComp } from 'src/view/studio/right-panel/section'

const opticalFinish = [
  { key: 'clearcoat', label: '覆膜清漆', min: 0, max: 1, step: 0.01 },
  { key: 'envIntensity', label: '环境光强度', min: 0, max: 4, step: 0.05 },
  { key: 'envRotation', label: 'HDR 旋转 (°)', min: 0, max: 360, step: 1 },
] as const
const lenticularFinish = [
  { key: 'lenticularLines', label: '条纹密度', min: 40, max: 300, step: 1 },
  { key: 'lenticularSensitivity', label: '翻转灵敏度', min: 0.5, max: 6, step: 0.1 },
  { key: 'lenticularBump', label: '条纹凹凸', min: 0, max: 1.5, step: 0.05 },
  ...opticalFinish,
] as const
const finish = [
  { key: 'normalScale', label: '法线强度', min: 0, max: 4, step: 0.05 },
  { key: 'metalness', label: '金属度', min: 0, max: 1, step: 0.01 },
  { key: 'roughness', label: '粗糙度', min: 0, max: 1, step: 0.01 },
  ...opticalFinish,
  { key: 'foilRepeat', label: '底纹缩放', min: 1, max: 8, step: 0.1 },
] as const
const rainbowFinish = [
  { key: 'rainbowStrength', label: '彩虹强度', min: 0, max: 1, step: 0.01 },
  { key: 'rainbowThreshold', label: '闪光阈值', min: 0.1, max: 2, step: 0.05 },
] as const
const size = [
  { key: 'cornerRadius', label: '圆角 (mm)', min: 0, max: 15, step: 0.1 },
  { key: 'thickness', label: '厚度 (mm)', min: 0.1, max: 3, step: 0.1 },
] as const
const sampleOptions = pathTracerSampleOptions.map((samples) => ({
  value: String(samples),
  label: String(samples),
}))

export const RightPanelComp = observer(({ className }: { className: string }) => {
  const { scene, shaderParams: params } = useStudioServices()
  const lenticular = params.basePreset === 'lenticular'
  return (
    <aside className={className} aria-label='卡片参数'>
      <ScrollArea orientation='vertical'>
        <SectionComp title='贴图上传'>
          <UploadComp
            map='userMapUrl'
            label={lenticular ? '图 A（正视偏左）' : '用户图'}
          />
          {lenticular ? (
            <UploadComp map='lenticularMapBUrl' label='图 B（正视偏右）' />
          ) : (
            <>
              <UploadComp map='whiteInkUrl' label='白墨图' />
              <Switch
                size='sm'
                label='启用白墨'
                checked={params.useWhiteInk}
                onChange={(value) => {
                  params.useWhiteInk = value
                }}
              />
              <Switch
                size='sm'
                label='白墨反相'
                checked={params.invertWhiteInk}
                disabled={!params.useWhiteInk || !params.whiteInkUrl}
                onChange={(value) => {
                  params.invertWhiteInk = value
                }}
              />
            </>
          )}
        </SectionComp>
        <SectionComp
          title='工艺质感'
          action={
            <Btn size='xs' variant='outline' onClick={params.resetParams}>
              恢复默认
            </Btn>
          }>
          {lenticular && (
            <Segments
              size='sm'
              fullWidth
              aria-label='翻转方向'
              value={params.lenticularAxis}
              options={[
                { value: 'x', label: '左右翻转' },
                { value: 'y', label: '上下翻转' },
              ]}
              onChange={(axis) => {
                if (axis === 'x' || axis === 'y') params.lenticularAxis = axis
              }}
            />
          )}
          {(lenticular ? lenticularFinish : finish).map(({ key, ...range }) => (
            <ParameterComp
              key={key}
              {...range}
              value={params[key]}
              onChange={(value) => {
                params[key] = value
              }}
            />
          ))}
          {isFoilPreset(params.basePreset) &&
            rainbowFinish.map(({ key, ...range }) => (
              <ParameterComp
                key={key}
                {...range}
                value={params[key]}
                onChange={(value) => {
                  params[key] = value
                }}
              />
            ))}
        </SectionComp>
        <SectionComp title='卡片尺寸与显示'>
          <span className={cls('label')}>
            {params.width} × {params.height} mm
          </span>
          {size.map(({ key, ...range }) => (
            <ParameterComp
              key={key}
              {...range}
              value={params[key]}
              onChange={(value) => {
                params[key] = value
              }}
            />
          ))}
          <Switch
            size='sm'
            label='线框'
            checked={params.wireframe}
            onChange={params.toggleWireframe}
          />
          <Switch
            size='sm'
            label='自动旋转'
            checked={params.autoRotate}
            onChange={params.toggleAutoRotate}
          />
          <Switch
            size='sm'
            label='参考网格'
            checked={scene.showGrid}
            onChange={scene.toggleGrid}
          />
          {scene.pathTracing && (
            <G gap='var(--space-xs)'>
              <span className={cls('label')}>路径追踪采样</span>
              <Segments
                size='sm'
                fullWidth
                aria-label='路径追踪采样'
                value={String(scene.pathTracerMaxSamples)}
                options={sampleOptions}
                onChange={(value) => scene.setPathTracerMaxSamples(Number(value))}
              />
            </G>
          )}
          <Btn size='sm' variant='outline' onClick={params.reset}>
            重置参数
          </Btn>
        </SectionComp>
      </ScrollArea>
    </aside>
  )
})

const UploadComp = observer(({ map, label }: { map: PrintMap; label: string }) => {
  const { shaderParams: params } = useStudioServices()
  const input = useRef<HTMLInputElement>(null)
  const url = params[map]
  return (
    <G horizontal='auto minmax(0, 1fr) auto auto' ai='center' gap='var(--space-sm)'>
      <input
        hidden
        ref={input}
        type='file'
        accept='image/*'
        aria-label={label}
        onChange={({ currentTarget }) => {
          const file = currentTarget.files?.[0]
          if (file?.type.startsWith('image/')) params.setPrintMap(map, file)
          currentTarget.value = ''
        }}
      />
      <div className={cls('preview')}>{url && <img src={url} alt='' />}</div>
      <span className={cls('label')}>{label}</span>
      <Btn
        size='xs'
        aria-label={`上传${label}`}
        title={`上传${label}`}
        icon={<Lucide icon={Upload} />}
        onClick={() => input.current?.click()}
      />
      <Btn
        size='xs'
        aria-label={`清除${label}`}
        title={`清除${label}`}
        icon={<Lucide icon={X} />}
        disabled={!url}
        onClick={() => params.setPrintMap(map)}
      />
    </G>
  )
})

const ParameterComp = ({
  label,
  value,
  onChange,
  ...range
}: {
  label: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step: number
}) => (
  <G gap='var(--space-xs)'>
    <span className={cls('label')}>{label}</span>
    <G
      horizontal='minmax(0, 1fr) var(--parameter-input-width)'
      ai='center'
      gap='var(--space-md)'>
      <Slider
        size='sm'
        aria-label={label}
        {...range}
        value={value}
        onChange={onChange}
      />
      <InputNum
        size='sm'
        aria-label={label}
        {...range}
        value={value}
        prefix={<Lucide icon={GripHorizontal} />}
        slideRate={range.step}
        onChange={(next) => {
          if (typeof next === 'number')
            onChange(Math.min(range.max, Math.max(range.min, next)))
        }}
      />
    </G>
  </G>
)

const cls = classes(css`
  @layer local-components {
    &-label {
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
    }
    &-preview {
      width: var(--size-lg);
      height: var(--size-lg);
      border: var(--border-width) solid var(--border-color);
      border-radius: var(--radius-sm);
      background: var(--bg-subtle);
      overflow: hidden;
      img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
    }
  }
`)
