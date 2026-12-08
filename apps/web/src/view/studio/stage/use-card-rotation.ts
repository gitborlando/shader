import { useFrame, useThree } from '@react-three/fiber'
import type { Mesh } from 'three'
import { useStudioServices } from 'src/view/hooks/use-services'

const maxPitch = Math.PI * 0.45

export const useCardRotation = () => {
  const { scene, shaderParams } = useStudioServices()
  const { cameraResetVersion } = scene
  const canvas = useThree(({ gl }) => gl.domElement)
  const mesh = useRef<Mesh>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const rotation = useRef({
    targetYaw: 0,
    targetPitch: 0,
    currentYaw: 0,
    currentPitch: 0,
  })

  useEffect(() => {
    const pointers = new Set<number>()
    const stopDrag = () => {
      const current = drag.current
      if (!current) return
      drag.current = null
      if (canvas.hasPointerCapture?.(current.id)) {
        canvas.releasePointerCapture?.(current.id)
      }
    }
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return
      pointers.add(event.pointerId)
      if (pointers.size !== 1 || !event.isPrimary) {
        stopDrag()
        return
      }
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
      try {
        canvas.setPointerCapture?.(event.pointerId)
      } catch {
        // The browser may no longer consider this pointer active.
      }
    }
    const move = (event: PointerEvent) => {
      const current = drag.current
      if (!current || current.id !== event.pointerId) return
      const dx = event.clientX - current.x
      const dy = event.clientY - current.y
      current.x = event.clientX
      current.y = event.clientY
      const sensitivity = (Math.PI * 1.35) / Math.max(canvas.clientHeight, 1)
      const angles = rotation.current
      angles.targetYaw += dx * sensitivity
      angles.targetPitch = Math.max(
        -maxPitch,
        Math.min(maxPitch, angles.targetPitch + dy * sensitivity),
      )
    }
    const release = (event: PointerEvent) => {
      pointers.delete(event.pointerId)
      if (drag.current?.id === event.pointerId) stopDrag()
    }
    const lostCapture = (event: PointerEvent) => {
      if (drag.current?.id === event.pointerId) drag.current = null
    }
    const cancel = () => {
      pointers.clear()
      stopDrag()
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('lostpointercapture', lostCapture)
    // Uncaptured pointers can end off-canvas after switching to pinch zoom.
    window.addEventListener('pointerup', release, true)
    window.addEventListener('pointercancel', release, true)
    window.addEventListener('blur', cancel)
    return () => {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('lostpointercapture', lostCapture)
      window.removeEventListener('pointerup', release, true)
      window.removeEventListener('pointercancel', release, true)
      window.removeEventListener('blur', cancel)
      cancel()
    }
  }, [canvas])

  useEffect(() => {
    const angles = rotation.current
    angles.targetYaw = 0
    angles.targetPitch = 0
    angles.currentYaw = 0
    angles.currentPitch = 0
    mesh.current?.rotation.set(0, 0, 0, 'XYZ')
  }, [cameraResetVersion])

  useFrame((_, delta) => {
    if (!mesh.current) return
    const angles = rotation.current
    if (shaderParams.autoRotate && !drag.current) {
      angles.targetYaw += (Math.PI / 15) * delta
    }
    const damping = 1 - Math.exp(-14 * delta)
    angles.currentYaw += (angles.targetYaw - angles.currentYaw) * damping
    angles.currentPitch += (angles.targetPitch - angles.currentPitch) * damping
    // XYZ gives R_x(pitch) * R_y(yaw): pitch stays on the fixed horizontal X axis.
    mesh.current.rotation.set(angles.currentPitch, angles.currentYaw, 0, 'XYZ')
  })

  return mesh
}
