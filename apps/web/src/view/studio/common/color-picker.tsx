import Color from 'color'
import { Pipette } from 'lucide-react'
import type { PointerEvent } from 'react'
import type { IRGBA } from 'src/shared/color'
import { Slider } from 'src/view/component/control/slider'
import { Btn } from 'src/view/component/primitive/btn'
import { Lucide } from 'src/view/component/primitive/lucide'

export const ColorPicker = ({
  color,
  onChange,
}: {
  color: IRGBA
  onChange: (color: IRGBA) => void
}) => {
  const [[hue, saturation, value], setHSV] = useState(() =>
    Color.rgb(color.r, color.g, color.b).hsv().array(),
  )
  const change = (h: number, s: number, v: number, a = color.a) => {
    setHSV([h, s, v])
    const [r, g, b] = Color.hsv(h, s, v).rgb().array()
    onChange({ r: Math.round(r), g: Math.round(g), b: Math.round(b), a })
  }

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (event.clientX - left) / width))
    const y = Math.min(1, Math.max(0, (event.clientY - top) / height))
    change(hue, x * 100, (1 - y) * 100)
  }

  const pick = async () => {
    const { EyeDropper } = window as Window & {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> }
    }
    if (!EyeDropper) return
    try {
      const { sRGBHex } = await new EyeDropper().open()
      const [h, s, v] = Color(sRGBHex).hsv().array()
      change(h, s, v, 1)
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        throw error
    }
  }

  return (
    <G gap='var(--space-md)' className={cls()}>
      <div
        className={cls('square')}
        style={{ backgroundColor: Color.hsl(hue, 100, 50).string() }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          move(event)
        }}
        onPointerMove={move}>
        <span
          className={cls('pointer')}
          style={{ left: `${saturation}%`, top: `${100 - value}%` }}
        />
      </div>
      <G horizontal='auto minmax(0, 1fr)' gap='var(--space-md)' ai='center'>
        <Btn
          size='sm'
          aria-label='吸管'
          title='吸管'
          disabled={!('EyeDropper' in window)}
          icon={<Lucide icon={Pipette} />}
          onClick={pick}
        />
        <G>
          <Slider
            size='sm'
            aria-label='色相'
            min={0}
            max={360}
            value={hue}
            onChange={(hue) => change(hue, saturation, value)}
          />
          <Slider
            size='sm'
            aria-label='不透明度'
            min={0}
            max={1}
            step={0.01}
            value={color.a}
            onChange={(alpha) => change(hue, saturation, value, alpha)}
          />
        </G>
      </G>
    </G>
  )
}

const cls = classes(css`
  @layer local-components {
    width: var(--color-picker-width);
    &-square {
      position: relative;
      height: var(--color-picker-height);
      border-radius: var(--radius-sm);
      background-image:
        linear-gradient(transparent, var(--color-picker-black)),
        linear-gradient(90deg, var(--bg-surface), transparent);
      touch-action: none;
      cursor: crosshair;
    }
    &-pointer {
      position: absolute;
      width: var(--icon-size-sm);
      aspect-ratio: 1;
      border: var(--border-width) solid var(--bg-surface);
      border-radius: 50%;
      box-shadow: var(--shadow-md);
      transform: translate(-50%, -50%);
      pointer-events: none;
    }
  }
`)
