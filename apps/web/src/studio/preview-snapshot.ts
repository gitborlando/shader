import { z } from 'zod'

const imageData = z
  .string()
  .refine((value) => /^data:image\/[a-z0-9.+-]+;base64,/i.test(value))
  .nullable()

export const previewSnapshotSchema = z.object({
  background: z.enum(['light', 'dark', 'black']),
  showGrid: z.boolean(),
  showAxes: z.boolean(),
  params: z.object({
    width: z.number().positive().max(200),
    height: z.number().positive().max(200),
    cornerRadius: z.number().min(0).max(15),
    thickness: z.number().min(0.1).max(3),
    basePreset: z.enum(['silver-shell', 'white', 'clear', 'lenticular']),
    invertWhiteInk: z.boolean(),
    useWhiteInk: z.boolean(),
    foilRepeat: z.number().min(1).max(8),
    rainbowStrength: z.number().min(0).max(1).default(0.35),
    rainbowThreshold: z.number().min(0.1).max(2).default(0.65),
    normalScale: z.number().min(0).max(4),
    roughness: z.number().min(0).max(1),
    metalness: z.number().min(0).max(1),
    clearcoat: z.number().min(0).max(1),
    envIntensity: z.number().min(0).max(4),
    lenticularLines: z.number().min(40).max(300).default(140),
    lenticularSensitivity: z.number().min(0.5).max(6).default(2.4),
    lenticularAxis: z.enum(['x', 'y']).default('x'),
    lenticularBump: z.number().min(0).max(1.5).default(0.45),
    wireframe: z.boolean(),
    autoRotate: z.boolean(),
  }),
  userMapDataUrl: imageData,
  whiteInkDataUrl: imageData,
  lenticularMapBDataUrl: imageData.default(null),
})

export type PreviewSnapshot = z.infer<typeof previewSnapshotSchema>
