import type {
  ServiceContainer,
  ServiceInstances,
  ServiceMap,
} from '@shader/di-service'
import { createContext, useContext } from 'react'
import { Studio } from 'src/studio'
import { Global } from 'src/global'

export const GlobalContext = createContext<Global>(null!)
export const StudioContext = createContext<Studio>(null!)

export const useGlobal = () => useContext(GlobalContext)
export const useStudio = () => useContext(StudioContext)

export const useGlobalServices = () => getServiceProxy(useGlobal())
export const useStudioServices = () => getServiceProxy(useStudio())

const serviceProxyMap = new WeakMap<object, object>()

const getServiceProxy = <Map extends ServiceMap>(
  container: ServiceContainer<Map>,
): ServiceInstances<Map> => {
  const existed = serviceProxyMap.get(container)
  if (existed) return existed as ServiceInstances<Map>

  type Key = keyof Map
  type Services = ServiceInstances<Map>

  const cache = new Map<Key, Services[Key]>()
  const proxy = new Proxy({} as Services, {
    get: (_, id) => {
      if (typeof id !== 'string') return

      const serviceId = id as Key
      if (cache.has(serviceId)) return cache.get(serviceId)

      const service = container.resolve(serviceId)
      cache.set(serviceId, service)
      return service
    },
  })

  serviceProxyMap.set(container, proxy)
  return proxy
}
