import { useStudioServices } from 'src/view/hooks/use-services'

export const useStudioMenu = () => {
  const { scene, shaderParams } = useStudioServices()
  return [
    [
      { name: '切换自动旋转', callback: shaderParams.toggleAutoRotate },
      { name: '重置相机', callback: scene.resetCamera },
      { name: '重置参数', callback: shaderParams.reset },
      { name: '切换线框', callback: shaderParams.toggleWireframe },
      { name: '切换路径追踪', callback: scene.togglePathTracing },
      { name: '切换环境背景', callback: scene.toggleEnvBackground },
    ],
  ]
}
