import { Service } from '@shader/di-service'

@reflection
export class Session extends Service {
  constructor() {
    super()
    autoBind(this)
  }
}
