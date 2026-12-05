import { ExtrudeGeometry, Shape } from 'three'

const unit = 0.025

export const createCardGeometry = (
  width: number,
  height: number,
  cornerRadius: number,
  thickness: number,
) => {
  const x = (width * unit) / 2
  const y = (height * unit) / 2
  const r = Math.min(cornerRadius * unit, x, y)
  const depth = thickness * unit
  const shape = new Shape()
  shape.moveTo(-x + r, -y)
  shape.lineTo(x - r, -y)
  shape.quadraticCurveTo(x, -y, x, -y + r)
  shape.lineTo(x, y - r)
  shape.quadraticCurveTo(x, y, x - r, y)
  shape.lineTo(-x + r, y)
  shape.quadraticCurveTo(-x, y, -x, y - r)
  shape.lineTo(-x, -y + r)
  shape.quadraticCurveTo(-x, -y, -x + r, -y)

  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  geometry.translate(0, 0, -depth / 2)
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const z = normal.getZ(i)
    if (Math.abs(z) < 0.5) continue
    uv.setXY(
      i,
      0.5 + (z * position.getX(i)) / (2 * x),
      0.5 + position.getY(i) / (2 * y),
    )
  }
  return geometry
}
