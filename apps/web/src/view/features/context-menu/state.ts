import { Service } from '@shader/di-service'
import { listen } from '@gitborlando/utils/browser'
import type { MouseEvent } from 'react'
import type { MenuItem } from 'src/view/component/control/menu'

@reflection
export class ContextMenuState extends Service {
  constructor() {
    super()
    autoBind(makeObservable(this))
    this.effect(this.hideMenuWhenRouterChange())
  }

  @observable.ref menus: MenuItem[][] = []

  private ref = null as HTMLDivElement | null

  setRef(ref: HTMLDivElement | null) {
    this.ref = ref
  }

  open(e: MouseEvent) {
    e.preventDefault()
    this.ref?.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        clientX: e.clientX,
        clientY: e.clientY,
      }),
    )
  }

  private hideMenuWhenRouterChange() {
    return listen('popstate', () => (this.menus = []))
  }
}
