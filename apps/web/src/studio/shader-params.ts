import { Service } from '@shader/di-service'

export const geometries = ['sphere', 'torusKnot', 'box', 'plane'] as const
const defaults = {
  geometry: geometries[0] as (typeof geometries)[number],
  playing: true,
  speed: 1,
  scale: 3,
  intensity: 0.25,
  colorA: { r: 105, g: 65, b: 241, a: 1 },
  colorB: { r: 56, g: 213, b: 240, a: 1 },
  wireframe: false,
  autoRotate: false,
}

@reflection
export class ShaderParams extends Service {
  @observable projectName = ''
  @observable geometry = defaults.geometry
  @observable playing = defaults.playing
  @observable speed = defaults.speed
  @observable scale = defaults.scale
  @observable intensity = defaults.intensity
  @observable.ref colorA = defaults.colorA
  @observable.ref colorB = defaults.colorB
  @observable wireframe = defaults.wireframe
  @observable autoRotate = defaults.autoRotate
  @observable timeResetVersion = 0

  constructor() {
    super()
    autoBind(makeObservable(this))
  }

  setGeometry(value: string) {
    const geometry = geometries.find((item) => item === value)
    if (geometry) this.geometry = geometry
  }

  togglePlayback() {
    this.playing = !this.playing
  }

  toggleWireframe() {
    this.wireframe = !this.wireframe
  }

  resetTime() {
    this.timeResetVersion++
  }

  reset() {
    Object.assign(this, defaults)
    this.resetTime()
  }
}
