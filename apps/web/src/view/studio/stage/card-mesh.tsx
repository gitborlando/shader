import { useTexture } from '@react-three/drei'
import {
  MeshPhysicalMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three'
import { useStudioServices } from 'src/view/hooks/use-services'
import { createCardGeometry } from 'src/view/studio/stage/card-geometry'
import { createCardMaterial, shellPath } from 'src/view/studio/stage/card-material'
import { useCardRotation } from 'src/view/studio/stage/use-card-rotation'

const foilFolders = {
  'silver-shell': 'silver-shell',
  'silver-cloud': 'silver-cloud',
} as const
const bases = {
  'silver-shell': 0,
  'silver-cloud': 0,
  white: 1,
  clear: 2,
  lenticular: 3,
}
const textureUrls = Object.values(foilFolders).flatMap((folder) =>
  ['albedo.png', 'normal.png', 'foil.png'].map(
    (file) => shellPath.replace('silver-shell/', folder + '/') + file,
  ),
)

const hasTransparency = (image: HTMLImageElement) => {
  const scale = Math.min(1, 256 / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) return false

  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) return true
  }
  return false
}

export const CardMeshComp = observer(() => {
  const mesh = useCardRotation()
  const { shaderParams: params } = useStudioServices()
  const { width, height, cornerRadius, thickness, basePreset } = params
  const textures = useTexture(textureUrls)
  const [shellAlbedo, shellNormal, shellFoil, cloudAlbedo, cloudNormal, cloudFoil] =
    textures
  shellAlbedo.colorSpace = SRGBColorSpace
  cloudAlbedo.colorSpace = SRGBColorSpace
  const cloud = basePreset === 'silver-cloud'
  const albedo = cloud ? cloudAlbedo : shellAlbedo
  const normal = cloud ? cloudNormal : shellNormal
  const foil = cloud ? cloudFoil : shellFoil
  const userMap = usePrintTexture(params.userMapUrl, true)
  const inkMap = usePrintTexture(params.whiteInkUrl, false)
  const lenticularMapB = usePrintTexture(params.lenticularMapBUrl, true)
  const geometry = useMemo(
    () => createCardGeometry(width, height, cornerRadius, thickness),
    [width, height, cornerRadius, thickness],
  )
  const { material, uniforms } = useMemo(
    () => createCardMaterial(albedo, normal, foil),
    [],
  )
  const edge = useMemo(() => new MeshPhysicalMaterial({ color: '#eeeeee' }), [])

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(
    () => () => {
      material.dispose()
      edge.dispose()
    },
    [material, edge],
  )

  const clear = basePreset === 'clear'
  uniforms.shellMap.value = albedo
  uniforms.foilMap.value = foil
  material.normalMap = normal
  uniforms.userMap.value = userMap?.texture ?? albedo
  uniforms.inkMap.value = inkMap?.texture ?? foil
  uniforms.lenticularMapB.value = lenticularMapB?.texture ?? albedo
  uniforms.hasLenticularMapB.value = !!lenticularMapB
  uniforms.lenticularLines.value = params.lenticularLines
  uniforms.lenticularSensitivity.value = params.lenticularSensitivity
  uniforms.lenticularAxis.value = params.lenticularAxis === 'x' ? 0 : 1
  uniforms.lenticularBump.value = params.lenticularBump
  uniforms.hasUserMap.value = !!userMap
  uniforms.hasInkMap.value = !!inkMap
  uniforms.inkUseAlpha.value = inkMap?.hasAlpha ?? false
  uniforms.useInk.value = params.useWhiteInk
  uniforms.invertInk.value = params.invertWhiteInk
  uniforms.cardBase.value = bases[basePreset]
  uniforms.isSilverShell.value = basePreset === 'silver-shell'
  uniforms.foilRepeat.value = params.foilRepeat
  uniforms.cardAspect.value = width / height
  uniforms.rainbowStrength.value = params.rainbowStrength
  uniforms.rainbowThreshold.value = params.rainbowThreshold
  material.normalScale.setScalar(params.normalScale)
  material.roughness = params.roughness
  material.metalness = params.metalness
  material.clearcoat = params.clearcoat
  material.clearcoatRoughness = basePreset === 'silver-shell' ? 0.45 : 0
  material.transparent = clear
  material.depthWrite = !clear
  material.wireframe = params.wireframe
  edge.transparent = clear
  edge.opacity = clear ? 0.4 : 1
  edge.wireframe = params.wireframe

  const pathTrace = useMemo(
    () => ({
      albedo,
      normal,
      foil,
      userMap: userMap?.texture ?? albedo,
      inkMap: inkMap?.texture ?? foil,
      lenticularMapB: lenticularMapB?.texture ?? albedo,
      hasUserMap: !!userMap,
      hasInkMap: !!inkMap,
      inkUseAlpha: inkMap?.hasAlpha ?? false,
      hasLenticularMapB: !!lenticularMapB,
      version: 0,
    }),
    [albedo, normal, foil, userMap, inkMap, lenticularMapB],
  )
  const pathTraceVersion = useRef(0)
  useLayoutEffect(() => {
    if (!mesh.current) return
    mesh.current.userData.pathTrace = {
      ...pathTrace,
      version: ++pathTraceVersion.current,
    } satisfies CardPathTraceData
  }, [
    mesh,
    pathTrace,
    basePreset,
    width,
    height,
    cornerRadius,
    thickness,
    params.roughness,
    params.metalness,
    params.normalScale,
    params.clearcoat,
    params.foilRepeat,
    params.rainbowStrength,
    params.rainbowThreshold,
    params.envIntensity,
    params.envRotation,
    params.useWhiteInk,
    params.invertWhiteInk,
    params.lenticularAxis,
    params.lenticularLines,
    params.lenticularSensitivity,
    params.lenticularBump,
  ])

  return (
    <mesh
      ref={mesh}
      name='path-trace-card'
      geometry={geometry}
      material={[material, edge]}
      dispose={null}
    />
  )
})

export type CardPathTraceData = {
  albedo: Texture
  normal: Texture
  foil: Texture
  userMap: Texture
  inkMap: Texture
  lenticularMapB: Texture
  hasUserMap: boolean
  hasInkMap: boolean
  inkUseAlpha: boolean
  hasLenticularMapB: boolean
  version: number
}

const usePrintTexture = (url: string | null, srgb: boolean) => {
  const [loaded, setLoaded] = useState<{
    url: string
    texture: Texture
    hasAlpha: boolean
  }>()
  useEffect(() => {
    if (!url) return
    let active = true
    const texture = new TextureLoader().load(
      url,
      (texture) => {
        if (!active) return
        if (srgb) texture.colorSpace = SRGBColorSpace
        setLoaded({
          url,
          texture,
          hasAlpha: !srgb && hasTransparency(texture.image),
        })
      },
      undefined,
      () => {
        if (active) setLoaded(undefined)
      },
    )
    return () => {
      active = false
      texture.dispose()
    }
  }, [url, srgb])
  return loaded?.url === url ? loaded : undefined
}
