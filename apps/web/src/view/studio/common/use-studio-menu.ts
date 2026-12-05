import { useStudioServices } from 'src/view/hooks/use-services'

export const useStudioMenu = () => {
  const { scene, shaderParams } = useStudioServices()
  return [
    [
      {
        name: shaderParams.playing ? '暂停' : '播放',
        callback: shaderParams.togglePlayback,
      },
      { name: '重置时间', callback: shaderParams.resetTime },
      { name: '重置相机', callback: scene.resetCamera },
      { name: '重置参数', callback: shaderParams.reset },
      { name: '切换线框', callback: shaderParams.toggleWireframe },
      { name: '切换参考网格', callback: scene.toggleGrid },
    ],
  ]
}
