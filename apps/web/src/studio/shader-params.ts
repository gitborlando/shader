import { Service } from '@shader/di-service'
import { createZodStorage } from '@shader/toolkit'
import { z } from 'zod'
import {
  basePresetSchema,
  shaderParamsSchema,
  type PreviewSnapshot,
} from 'src/studio/preview-snapshot'

export type BasePreset = z.infer<typeof basePresetSchema>

export const isFoilPreset = (preset: BasePreset) =>
  preset === 'silver-shell' || preset === 'silver-cloud'
export type LenticularAxis = 'x' | 'y'
export type PrintMap = 'userMapUrl' | 'whiteInkUrl' | 'lenticularMapBUrl'

const defaultBase: BasePreset = 'silver-shell'
const defaultAxis: LenticularAxis = 'x'
type PresetParams = z.infer<typeof shaderParamsSchema>
const paramKeys = shaderParamsSchema.keyof().options
const defaults: PresetParams = {
  width: 54,
  height: 86,
  cornerRadius: 3,
  thickness: 0.6,
  invertWhiteInk: false,
  useWhiteInk: true,
  foilRepeat: 1,
  rainbowStrength: 0.35,
  rainbowThreshold: 0.65,
  normalScale: 1.2,
  roughness: 0.25,
  metalness: 0.85,
  clearcoat: 0.9,
  envIntensity: 1.2,
  envRotation: 0,
  lenticularLines: 140,
  lenticularSensitivity: 2.4,
  lenticularAxis: defaultAxis,
  lenticularBump: 0.45,
  wireframe: false,
  autoRotate: false,
}

const previousSilverShellDefaults: PresetParams[] = [
  {
    ...defaults,
    normalScale: 0.3,
    roughness: 0.28,
    metalness: 0.88,
    clearcoat: 0.45,
    envIntensity: 1.6,
    envRotation: 130,
  },
  {
    ...defaults,
    rainbowStrength: 0.18,
    normalScale: 0.58,
    roughness: 0.43,
    metalness: 0.9,
    clearcoat: 0.08,
    envIntensity: 1.28,
    envRotation: 12,
  },
]

const presetDefaults: Partial<Record<BasePreset, Partial<PresetParams>>> = {
  'silver-shell': {
    rainbowStrength: 0.12,
    normalScale: 0.17,
    roughness: 0.4,
    metalness: 0.94,
    clearcoat: 0.04,
    envIntensity: 0.82,
    // The broad window starts near +20° from +Z in the HDR; aim its soft edge forward.
    envRotation: 4,
  },
  'silver-cloud': { rainbowStrength: 0.28, rainbowThreshold: 0.45, normalScale: 1 },
}

const getPresetDefaults = (preset: BasePreset) => ({
  ...defaults,
  ...presetDefaults[preset],
})

const storage = createZodStorage(
  'shader.params',
  z.object({ basePreset: z.unknown(), presets: z.unknown() }),
)
const savedPresetsSchema = z.record(z.unknown()).catch({})

const parseSavedParams = (preset: BasePreset, saved: unknown) => {
  const params = getPresetDefaults(preset)
  if (!saved || typeof saved !== 'object') return params
  for (const key of paramKeys) {
    const result = shaderParamsSchema.shape[key].safeParse(Reflect.get(saved, key))
    if (result.success) Object.assign(params, { [key]: result.data })
  }
  return params
}

const isPreviousSilverShellDefault = (saved: unknown) =>
  !!saved &&
  typeof saved === 'object' &&
  Object.keys(saved).length === paramKeys.length &&
  previousSilverShellDefaults.some((previous) =>
    paramKeys.every((key) => Reflect.get(saved, key) === previous[key]),
  )

const toDataUrl = async (url: string | null) => {
  if (!url || url.startsWith('data:')) return url
  const response = await fetch(url)
  if (!response.ok) throw new Error('无法读取贴图')
  const blob = await response.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

@reflection
export class ShaderParams extends Service {
  @observable projectName = ''
  @observable width = defaults.width
  @observable height = defaults.height
  @observable cornerRadius = defaults.cornerRadius
  @observable thickness = defaults.thickness
  @observable basePreset: BasePreset = defaultBase
  @observable userMapUrl: string | null = null
  @observable whiteInkUrl: string | null = null
  @observable invertWhiteInk = defaults.invertWhiteInk
  @observable useWhiteInk = defaults.useWhiteInk
  @observable foilRepeat = defaults.foilRepeat
  @observable rainbowStrength = defaults.rainbowStrength
  @observable rainbowThreshold = defaults.rainbowThreshold
  @observable normalScale = defaults.normalScale
  @observable roughness = defaults.roughness
  @observable metalness = defaults.metalness
  @observable clearcoat = defaults.clearcoat
  @observable envIntensity = defaults.envIntensity
  @observable envRotation = defaults.envRotation
  @observable lenticularMapBUrl: string | null = null
  @observable lenticularLines = defaults.lenticularLines
  @observable lenticularSensitivity = defaults.lenticularSensitivity
  @observable lenticularAxis: LenticularAxis = defaultAxis
  @observable lenticularBump = defaults.lenticularBump
  @observable wireframe = defaults.wireframe
  @observable autoRotate = defaults.autoRotate

  private savedPresets: Partial<Record<BasePreset, PresetParams>> = {}
  private persist = true

  constructor() {
    super()
    autoBind(makeObservable(this))
    this.restoreParams()
    this.effect(
      reaction(
        () => ({ basePreset: this.basePreset, params: this.readParams() }),
        ({ basePreset, params }) => {
          this.savedPresets[basePreset] = params
          if (!this.persist) return
          try {
            storage.save({ basePreset, presets: this.savedPresets })
          } catch {
            // Storage may be blocked or full; keep editing in memory.
          }
        },
      ),
    )
    this.effect(this.clearPrintMaps)
  }

  private restoreParams() {
    try {
      const saved = storage.read()
      if (saved) {
        this.basePreset = basePresetSchema.catch(defaultBase).parse(saved.basePreset)
        const presets = savedPresetsSchema.parse(saved.presets)
        const migrate = isPreviousSilverShellDefault(presets['silver-shell'])
        if (migrate) presets['silver-shell'] = getPresetDefaults('silver-shell')
        for (const preset of basePresetSchema.options) {
          if (Object.hasOwn(presets, preset))
            this.savedPresets[preset] = parseSavedParams(preset, presets[preset])
        }
        if (migrate) storage.save({ ...saved, presets })
      }
    } catch {
      // Storage may be unavailable in this browser context.
    }
    Object.assign(
      this,
      this.savedPresets[this.basePreset] ?? getPresetDefaults(this.basePreset),
    )
  }

  private readParams() {
    return Object.fromEntries(
      paramKeys.map((key) => [key, this[key]]),
    ) as PresetParams
  }

  @action
  setBasePreset(preset: BasePreset) {
    if (preset === this.basePreset) return
    this.savedPresets[this.basePreset] = this.readParams()
    this.basePreset = preset
    Object.assign(this, this.savedPresets[preset] ?? getPresetDefaults(preset))
  }

  setPrintMap(key: PrintMap, file?: File) {
    const previous = this[key]
    this[key] = file ? URL.createObjectURL(file) : null
    if (previous?.startsWith('blob:')) URL.revokeObjectURL(previous)
  }

  async exportSnapshot(
    scene: Pick<
      PreviewSnapshot,
      | 'background'
      | 'showGrid'
      | 'showAxes'
      | 'pathTracing'
      | 'pathTracerMaxSamples'
      | 'showEnvBackground'
    >,
  ): Promise<PreviewSnapshot> {
    const params = { ...this.readParams(), basePreset: this.basePreset }
    const [userMapDataUrl, whiteInkDataUrl, lenticularMapBDataUrl] =
      await Promise.all([
        toDataUrl(this.userMapUrl),
        toDataUrl(this.whiteInkUrl),
        toDataUrl(this.lenticularMapBUrl),
      ])
    return {
      ...scene,
      params,
      userMapDataUrl,
      whiteInkDataUrl,
      lenticularMapBDataUrl,
    }
  }

  @action
  applySnapshot(snapshot: PreviewSnapshot, { persist = true } = {}) {
    this.persist = persist
    this.clearPrintMaps()
    const { basePreset, envRotation = 0, ...params } = snapshot.params
    if (basePreset !== this.basePreset)
      this.savedPresets[this.basePreset] = this.readParams()
    this.basePreset = basePreset
    Object.assign(this, parseSavedParams(basePreset, { ...params, envRotation }))
    this.userMapUrl = snapshot.userMapDataUrl
    this.whiteInkUrl = snapshot.whiteInkDataUrl
    this.lenticularMapBUrl = snapshot.lenticularMapBDataUrl
  }

  private clearPrintMaps() {
    this.setPrintMap('userMapUrl')
    this.setPrintMap('whiteInkUrl')
    this.setPrintMap('lenticularMapBUrl')
  }

  toggleAutoRotate() {
    this.autoRotate = !this.autoRotate
  }

  toggleWireframe() {
    this.wireframe = !this.wireframe
  }

  @action
  resetParams() {
    Object.assign(this, getPresetDefaults(this.basePreset))
  }

  @action
  reset() {
    this.resetParams()
    this.clearPrintMaps()
  }
}
