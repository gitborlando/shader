import { Service } from '@shader/di-service'

export const backgrounds = ['light', 'dark', 'black'] as const

@reflection
export class Scene extends Service {
  @observable background: (typeof backgrounds)[number] = 'light'
  @observable showGrid = true
  @observable showAxes = false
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

  setBackground(value: string) {
    const background = backgrounds.find((item) => item === value)
    if (background) this.background = background
  }
}
