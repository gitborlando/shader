import { Service } from '@shader/di-service'

@reflection
export class Viewport extends Service {
  @observable.ref bound = this.measure()

  constructor() {
    super()
    autoBind(makeObservable(this))
    window.addEventListener('resize', this.resize)
    this.effect(() => window.removeEventListener('resize', this.resize))
  }

  private measure() {
    const top = 48
    const left = 0
    const right = 280
    return {
      top,
      left,
      right,
      width: Math.max(0, window.innerWidth - left - right),
      height: Math.max(0, window.innerHeight - top),
    }
  }

  private resize() {
    this.bound = this.measure()
  }
}
