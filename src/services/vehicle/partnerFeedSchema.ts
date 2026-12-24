/**
 * Contrato e validação (Zod) para feeds voluntários de parceiros B2B
 * (marcas e importadores oficiais em Portugal — apenas carros novos).
 */
import { z } from 'zod'

const httpsUrl = z
  .string()
  .trim()
  .refine((value) => {
    try {
      return new URL(value).protocol === 'https:'
    } catch {
      return false
    }
  }, 'Tem de ser um URL HTTPS válido.')

export const partnerVehicleSchema = z.object({
  id: z.string().trim().min(2).max(120),
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(120),
  version: z.string().trim().max(120).optional(),
  year: z.number().int().min(2020).max(2100),
  /** Código de homologação europeia (chave recomendada para validação cruzada). */
  typeApproval: z.string().trim().min(4).max(80).optional(),
  bodyStyle: z.enum(['Sedan', 'SUV', 'Hatchback', 'Estate', 'Coupe']),
  fuelType: z.enum(['EV', 'PHEV', 'HEV', 'Petrol', 'Diesel']),
  /** Preço de venda recomendado em Portugal (EUR, IVA incluído). */
  priceEur: z.number().int().positive().max(5_000_000),
  /** Link direto para a página oficial do modelo (para onde o utilizador segue). */
  officialUrl: httpsUrl,

  dimensionsMm: z
    .object({
      lengthMm: z.number().int().min(2000).max(7000),
      widthMm: z.number().int().min(1200).max(2400),
      widthWithMirrorsMm: z.number().int().min(1400).max(2800).optional(),
      heightMm: z.number().int().min(1000).max(2800),
      wheelbaseMm: z.number().int().min(1600).max(4500),
    })
    .optional(),

  massKg: z
    .object({
      emptyKg: z.number().int().min(400).max(4500).optional(),
      runningOrderKg: z.number().int().min(400).max(4500).optional(),
      maxPermissibleKg: z.number().int().min(500).max(6000).optional(),
    })
    .optional(),

  practicality: z
    .object({
      doors: z.number().int().min(2).max(6).optional(),
      seats: z.number().int().min(1).max(9).optional(),
      bootLitres: z.number().int().min(50).max(4000).optional(),
      frunkLitres: z.number().int().min(0).max(500).optional(),
    })
    .optional(),

  energy: z
    .object({
      batteryKwh: z.number().positive().max(250).optional(),
      rangeWltpKm: z.number().int().min(30).max(2000).optional(),
      consumptionValue: z.number().positive().max(60).optional(),
      consumptionUnit: z.enum(['l/100 km', 'kWh/100 km']).optional(),
      chargeAcKw: z.number().positive().max(100).optional(),
      chargeDcKw: z.number().positive().max(1000).optional(),
      charge10to80Min: z.number().int().min(5).max(180).optional(),
      co2Gkm: z.number().min(0).max(1000).optional(),
    })
    .optional(),

  performance: z
    .object({
      powerHp: z.number().int().min(20).max(2500).optional(),
      torqueNm: z.number().int().min(50).max(2000).optional(),
      accel0to100S: z.number().min(1).max(30).optional(),
      topSpeedKmh: z.number().int().min(50).max(500).optional(),
    })
    .optional(),

  /** IDs canónicos definidos em src/lib/extractFeatures.ts. */
  features: z.array(z.string().trim().min(2).max(40)).max(60).optional(),
  /** Atualização desta ficha pelo parceiro (ISO 8601). */
  updatedAt: z.string().trim().optional(),
})

export const partnerFeedSchema = z.object({
  schemaVersion: z.literal('1.0'),
  partner: z.object({
    name: z.string().trim().min(2).max(120),
    website: httpsUrl,
    contactEmail: z.string().trim().includes('@'),
    /** Confirmação expressa de autorização para exibição e comparação no AXIS // 3D. */
    authorized: z.literal(true),
    authorizedAt: z.string().trim().min(10),
    scope: z.literal('new_vehicles_pt'),
  }),
  generatedAt: z.string().trim().min(10),
  vehicles: z.array(partnerVehicleSchema).min(1).max(2000),
})

export type PartnerVehicle = z.infer<typeof partnerVehicleSchema>
export type PartnerFeed = z.infer<typeof partnerFeedSchema>

export function validatePartnerFeed(input: unknown): {
  ok: true
  data: PartnerFeed
} | {
  ok: false
  issues: string[]
} {
  const parsed = partnerFeedSchema.safeParse(input)
  if (parsed.success) return { ok: true, data: parsed.data }
  return {
    ok: false,
    issues: parsed.error.issues.map((issue) => `${issue.path.join('.') || 'feed'}: ${issue.message}`),
  }
}
