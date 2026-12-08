import { ExtrudeGeometry, Shape } from 'three'

export const cardUnit = 0.025

export const createCardGeometry = (
  width: number,
  height: number,
  cornerRadius: number,
  thickness: number,
) => {
  const x = (width * cardUnit) / 2
  const y = (height * cardUnit) / 2
  const r = Math.min(cornerRadius * cardUnit, x, y)
  const depth = thickness * cardUnit
  const shape = new Shape()
  shape.moveTo(-x + r, -y)
  shape.lineTo(x - r, -y)
  if (r) shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  shape.lineTo(x, y - r)
  if (r) shape.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  shape.lineTo(-x + r, y)
  if (r) shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  shape.lineTo(-x, -y + r)
  if (r) shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)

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
