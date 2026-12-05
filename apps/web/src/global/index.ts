import { ServiceContainer } from '@shader/di-service'
import { ContextMenuState } from 'src/view/features/context-menu/state'

const services = { contextMenu: ContextMenuState }

export class Global extends ServiceContainer<typeof services> {
  private static instance: Global

  constructor() {
    super(services)
  }

  static getInstance() {
    return (this.instance ??= new Global())
  }
}
