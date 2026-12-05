import { ServiceContainer } from '@shader/di-service'
import type { Global } from 'src/global'
import { Scene } from 'src/studio/scene'
import { Session } from 'src/studio/session'
import { Setting } from 'src/studio/setting'
import { ShaderParams } from 'src/studio/shader-params'
import { Viewport } from 'src/studio/viewport'

const services = {
  scene: Scene,
  session: Session,
  setting: Setting,
  shaderParams: ShaderParams,
  viewport: Viewport,
}

export class Studio extends ServiceContainer<typeof services> {
  constructor(global: Global) {
    super(services, global)
    this.resolve('session')
  }
}
