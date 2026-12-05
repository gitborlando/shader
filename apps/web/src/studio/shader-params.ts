import { Service } from '@shader/di-service'
import type { PreviewSnapshot } from 'src/studio/preview-snapshot'

export type BasePreset = 'silver-shell' | 'white' | 'clear' | 'lenticular'
export type LenticularAxis = 'x' | 'y'
export type PrintMap = 'userMapUrl' | 'whiteInkUrl' | 'lenticularMapBUrl'

const defaultBase: BasePreset = 'silver-shell'
const defaultAxis: LenticularAxis = 'x'
const defaults = {
  width: 54,
  height: 86,
  cornerRadius: 3,
  thickness: 0.6,
  basePreset: defaultBase,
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
  lenticularLines: 140,
  lenticularSensitivity: 2.4,
  lenticularAxis: defaultAxis,
  lenticularBump: 0.45,
  wireframe: false,
  autoRotate: false,
}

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
  @observable lenticularMapBUrl: string | null = null
  @observable lenticularLines = defaults.lenticularLines
  @observable lenticularSensitivity = defaults.lenticularSensitivity
  @observable lenticularAxis: LenticularAxis = defaultAxis
  @observable lenticularBump = defaults.lenticularBump
  @observable wireframe = defaults.wireframe
  @observable autoRotate = defaults.autoRotate

  constructor() {
    super()
    autoBind(makeObservable(this))
    this.effect(this.clearPrintMaps)
  }

  setPrintMap(key: PrintMap, file?: File) {
    const previous = this[key]
    this[key] = file ? URL.createObjectURL(file) : null
    if (previous?.startsWith('blob:')) URL.revokeObjectURL(previous)
  }

  async exportSnapshot(
    scene: Pick<PreviewSnapshot, 'background' | 'showGrid' | 'showAxes'>,
  ): Promise<PreviewSnapshot> {
    const params = { ...defaults }
    Object.assign(
      params,
      Object.fromEntries(
        Object.keys(defaults).map((key) => [
          key,
          this[key as keyof typeof defaults],
        ]),
      ),
    )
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

  applySnapshot(snapshot: PreviewSnapshot) {
    this.clearPrintMaps()
    Object.assign(this, snapshot.params)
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

  reset() {
    Object.assign(this, defaults)
    this.clearPrintMaps()
  }
}
