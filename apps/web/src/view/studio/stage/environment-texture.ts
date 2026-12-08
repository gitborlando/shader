import type { Texture } from 'three'

let texture: Texture | undefined
export const getEnvironmentTexture = () => texture
export const setEnvironmentTexture = (value?: Texture) => {
  texture = value
}
