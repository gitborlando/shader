import { z } from 'zod'

const imageData = z
  .string()
  .refine((value) => /^data:image\/[a-z0-9.+-]+;base64,/i.test(value))
  .nullable()

export const basePresetSchema = z.enum([
  'silver-shell',
  'silver-cloud',
  'white',
  'clear',
  'lenticular',
])

export const shaderParamsSchema = z.object({
  width: z.number().positive().max(200),
  height: z.number().positive().max(200),
  cornerRadius: z.number().min(0).max(15),
  thickness: z.number().min(0.1).max(3),
  invertWhiteInk: z.boolean(),
  useWhiteInk: z.boolean(),
  foilRepeat: z.number().min(1).max(8),
  rainbowStrength: z.number().min(0).max(1),
  rainbowThreshold: z.number().min(0.1).max(2),
  normalScale: z.number().min(0).max(4),
  roughness: z.number().min(0).max(1),
  metalness: z.number().min(0).max(1),
  clearcoat: z.number().min(0).max(1),
  envIntensity: z.number().min(0).max(4),
  envRotation: z.number().min(0).max(360),
  lenticularLines: z.number().min(40).max(300),
  lenticularSensitivity: z.number().min(0.5).max(6),
  lenticularAxis: z.enum(['x', 'y']),
  lenticularBump: z.number().min(0).max(1.5),
  wireframe: z.boolean(),
  autoRotate: z.boolean(),
})

export const previewSnapshotSchema = z.object({
  background: z.enum(['light', 'dark', 'black']),
  showGrid: z.boolean(),
  showAxes: z.boolean(),
  pathTracing: z.boolean().default(true),
  pathTracerMaxSamples: z
    .union([z.literal(128), z.literal(256), z.literal(512)])
    .default(256),
  showEnvBackground: z.boolean().default(true),
  params: shaderParamsSchema.extend({
    basePreset: basePresetSchema,
    rainbowStrength: shaderParamsSchema.shape.rainbowStrength.default(0.35),
    rainbowThreshold: shaderParamsSchema.shape.rainbowThreshold.default(0.65),
    envRotation: shaderParamsSchema.shape.envRotation.default(0),
    lenticularLines: shaderParamsSchema.shape.lenticularLines.default(140),
    lenticularSensitivity:
      shaderParamsSchema.shape.lenticularSensitivity.default(2.4),
    lenticularAxis: shaderParamsSchema.shape.lenticularAxis.default('x'),
    lenticularBump: shaderParamsSchema.shape.lenticularBump.default(0.45),
  }),
  userMapDataUrl: imageData,
  whiteInkDataUrl: imageData,
  lenticularMapBDataUrl: imageData.default(null),
})

export type PreviewSnapshot = z.infer<typeof previewSnapshotSchema>
