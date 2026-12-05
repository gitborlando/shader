import { Service } from '@shader/di-service'
import { createZodStorage } from '@shader/toolkit'
import { z } from 'zod'

const schema = z.object({
  showFPS: z.boolean(),
  devMode: z.boolean(),
  antialias: z.boolean(),
  dpr: z.number().min(1).max(2),
})
const storage = createZodStorage('shader.setting', schema.partial())
const initSetting = () => ({
  showFPS: true,
  devMode: isDEV,
  antialias: true,
  dpr: 2,
})

export interface Setting extends ReturnType<typeof initSetting> {}

@reflection
export class Setting extends Service {
  @observable private settings = { ...initSetting(), ...storage.read() }

  constructor() {
    super()
    autoBind(makeObservable(this))
    this.effect(
      reaction(
        () => ({ ...this.settings }),
        (value) => storage.save(value),
      ),
    )
    return new Proxy(this, {
      get: (target, key, receiver) =>
        Reflect.has(target.settings, key)
          ? Reflect.get(target.settings, key)
          : Reflect.get(target, key, receiver),
      set: (target, key, value, receiver) =>
        Reflect.has(target.settings, key)
          ? Reflect.set(target.settings, key, value)
          : Reflect.set(target, key, value, receiver),
    })
  }
}
