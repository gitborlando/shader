import { Service } from '@shader/di-service'

export const backgrounds = ['light', 'dark', 'black'] as const
export const pathTracerSampleOptions = [128, 256, 512] as const
export type PathTracerSamples = (typeof pathTracerSampleOptions)[number]

@reflection
export class Scene extends Service {
  @observable background: (typeof backgrounds)[number] = 'light'
  @observable environmentUrl =
    import.meta.env.BASE_URL + 'hdr/studio-small-09-1k.hdr'
  @observable showGrid = true
  @observable showAxes = false
  @observable pathTracing = true
  @observable pathTracerMaxSamples: PathTracerSamples = 256
  @observable showEnvBackground = true
  @observable cameraResetVersion = 0

  constructor() {
    super()
    autoBind(makeObservable(this))
  }

  resetCamera() {
    this.cameraResetVersion++
  }

  toggleGrid() {
    this.showGrid = !this.showGrid
  }

  togglePathTracing() {
    this.pathTracing = !this.pathTracing
  }

  setPathTracerMaxSamples(value: number) {
    const samples = pathTracerSampleOptions.find((option) => option === value)
    if (samples !== undefined) this.pathTracerMaxSamples = samples
  }

  toggleEnvBackground() {
    this.showEnvBackground = !this.showEnvBackground
  }

  setBackground(value: string) {
    const background = backgrounds.find((item) => item === value)
    if (background) this.background = background
  }
}
