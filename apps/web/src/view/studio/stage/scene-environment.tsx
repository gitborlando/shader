import { Environment, Lightformer } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { MathUtils, PMREMGenerator, type WebGLRenderTarget } from 'three'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { useStudioServices } from 'src/view/hooks/use-services'
import { setEnvironmentTexture } from 'src/view/studio/stage/environment-texture'

const hotelRoomUrl = import.meta.env.BASE_URL + 'hdr/hotel_room_1k.hdr'

export const SceneEnvironmentComp = observer(() => {
  const { scene, shaderParams } = useStudioServices()
  const { basePreset, envIntensity, envRotation } = shaderParams
  const environmentUrl =
    basePreset === 'silver-shell' ? hotelRoomUrl : scene.environmentUrl
  return (
    <HdrEnvironmentComp
      key={environmentUrl}
      url={environmentUrl}
      intensity={envIntensity}
      rotation={envRotation}
      showBackground={scene.showEnvBackground}
    />
  )
})

type EnvironmentControls = {
  intensity: number
  rotation: number
  showBackground: boolean
}

const HdrEnvironmentComp = ({
  url,
  intensity,
  rotation,
  showBackground,
}: EnvironmentControls & { url: string }) => {
  const gl = useThree((state) => state.gl)
  const [map, setMap] = useState<WebGLRenderTarget['texture']>()

  useEffect(() => {
    let active = true
    let target: WebGLRenderTarget | undefined
    let rawTexture: WebGLRenderTarget['texture'] | undefined
    let pendingTexture: WebGLRenderTarget['texture'] | undefined
    void new RGBELoader()
      .loadAsync(url)
      .then((texture) => {
        pendingTexture = texture
        try {
          if (!active) return
          rawTexture = texture
          pendingTexture = undefined
          setEnvironmentTexture(texture)
          const generator = new PMREMGenerator(gl)
          try {
            target = generator.fromEquirectangular(texture)
            setMap(target.texture)
          } finally {
            generator.dispose()
          }
        } finally {
          if (pendingTexture === texture) pendingTexture = undefined
          if (!active && rawTexture !== texture) texture.dispose()
        }
      })
      .catch((error: unknown) => {
        if (active) console.warn('HDR 环境贴图加载失败，将继续使用灯箱。', error)
      })

    return () => {
      active = false
      target?.dispose()
      rawTexture?.dispose()
      pendingTexture?.dispose()
      setEnvironmentTexture(undefined)
    }
  }, [url, gl])

  const environmentRotation: [number, number, number] = [
    0,
    MathUtils.degToRad(rotation),
    0,
  ]
  // Drei's map variant reapplies its scene properties on every render.
  if (map)
    return (
      <Environment
        map={map}
        background={showBackground}
        backgroundIntensity={intensity}
        backgroundRotation={environmentRotation}
        environmentIntensity={intensity}
        environmentRotation={environmentRotation}
      />
    )

  return (
    <Environment
      resolution={256}
      environmentIntensity={intensity}
      environmentRotation={environmentRotation}
      background={showBackground}
      backgroundIntensity={intensity}
      backgroundRotation={environmentRotation}>
      <Lightformer intensity={3} position={[-3, 2, 4]} scale={[2, 5, 1]} />
      <Lightformer
        intensity={2}
        position={[3, -1, 3]}
        rotation={[0, -0.5, 0]}
        scale={[1, 5, 1]}
      />
      <Lightformer
        intensity={2}
        position={[0, 2, -4]}
        rotation={[0, Math.PI, 0]}
        scale={[5, 3, 1]}
      />
    </Environment>
  )
}
