import type { MaterialId, MaterialSpec, SimulationParams, StructuralResults } from './types'

export const BRACKET_GEOMETRY = {
  horizontalLengthMm: 200,
  verticalHeightMm: 150,
  widthMm: 120,
  defaultThicknessMm: 10,
  gussetSpanReductionMm: 60,
  loadPatchLengthMm: 50,
  loadPatchWidthMm: 120,
  assignedLoadN: 2000,
  nominalPressureBar: 3.5,
  maxAllowedDeflectionMm: 1.0,
  minAllowedFoS: 2.0,
} as const

export const MATERIALS: Record<MaterialId, MaterialSpec> = {
  steel: {
    id: 'steel',
    name: 'Structural Steel',
    grade: 'ASTM A36 / Marine Grade A',
    youngsModulusMPa: 200000,
    yieldStrengthMPa: 250,
    poissonRatio: 0.3,
    densityKgM3: 7850,
    colorHex: '#64748b',
  },
  stainless: {
    id: 'stainless',
    name: 'Stainless Steel',
    grade: 'AISI 316L Marine',
    youngsModulusMPa: 193000,
    yieldStrengthMPa: 290,
    poissonRatio: 0.29,
    densityKgM3: 8000,
    colorHex: '#94a3b8',
  },
  aluminium: {
    id: 'aluminium',
    name: 'Aluminium Alloy',
    grade: '5083-H116 Marine',
    youngsModulusMPa: 70000,
    yieldStrengthMPa: 215,
    poissonRatio: 0.33,
    densityKgM3: 2660,
    colorHex: '#cbd5e1',
  },
}

/**
 * Computes analytical cantilever beam & von Mises structural response
 * for the DME49C Group 10 Sea-Chest Cross-Over Valve L-Bracket.
 *
 * Units: mm, N, MPa (N/mm^2).
 */
export function calculateStructuralResponse(params: SimulationParams): StructuralResults {
  const mat = MATERIALS[params.material]
  const P = Math.max(0, params.loadN)
  const t = Math.max(1, params.thicknessMm)
  const b = BRACKET_GEOMETRY.widthMm
  const L = params.gussetEnabled
    ? BRACKET_GEOMETRY.horizontalLengthMm - BRACKET_GEOMETRY.gussetSpanReductionMm
    : BRACKET_GEOMETRY.horizontalLengthMm

  // M = P * L (N·mm)
  const M = P * L

  // I = b * t^3 / 12 (mm^4)
  const I = (b * Math.pow(t, 3)) / 12

  // sigma_bend = M * (t / 2) / I (MPa)
  const sigmaBend = (M * (t / 2)) / I

  // tau = 1.5 * P / (b * t) (MPa)
  const tau = (1.5 * P) / (b * t)

  // sigma_vm = sqrt(sigma_bend^2 + 3 * tau^2) (MPa)
  const sigmaVm = Math.sqrt(Math.pow(sigmaBend, 2) + 3 * Math.pow(tau, 2))

  // delta = P * L^3 / (3 * E * I) (mm)
  const delta = (P * Math.pow(L, 3)) / (3 * mat.youngsModulusMPa * I)

  // FoS = sigma_y / sigma_vm
  const fos = sigmaVm > 0.0001 ? mat.yieldStrengthMPa / sigmaVm : 99.9

  const isSafe =
    delta <= BRACKET_GEOMETRY.maxAllowedDeflectionMm &&
    fos >= BRACKET_GEOMETRY.minAllowedFoS

  // Approximate bracket mass (L-shape volume + optional triangular gusset)
  const baseVolumeMm3 =
    (BRACKET_GEOMETRY.horizontalLengthMm + BRACKET_GEOMETRY.verticalHeightMm - t) * b * t
  const gussetVolumeMm3 = params.gussetEnabled ? 0.5 * 60 * 60 * t : 0
  const massKg = ((baseVolumeMm3 + gussetVolumeMm3) * 1e-9) * mat.densityKgM3

  return {
    effectiveSpanMm: L,
    widthMm: b,
    bendingMomentNmm: M,
    momentOfInertiaMm4: I,
    bendingStressMPa: sigmaBend,
    shearStressMPa: tau,
    vonMisesStressMPa: sigmaVm,
    deflectionMm: delta,
    factorOfSafety: fos,
    isSafe,
    waterPressureBar: isSafe ? BRACKET_GEOMETRY.nominalPressureBar : 0,
    massKg,
  }
}

/**
 * Generates load sweep data (0 to 4000 N) for Recharts sensitivity visualization.
 */
export function generateLoadSweepData(
  thicknessMm: number,
  material: MaterialId,
  gussetEnabled: boolean,
) {
  const points = []
  for (let load = 0; load <= 4000; load += 250) {
    const res = calculateStructuralResponse({
      loadN: load,
      thicknessMm,
      material,
      gussetEnabled,
    })
    points.push({
      loadN: load,
      deflectionMm: Number(res.deflectionMm.toFixed(3)),
      vonMisesMPa: Number(res.vonMisesStressMPa.toFixed(1)),
      fos: Number(Math.min(res.factorOfSafety, 10).toFixed(2)),
    })
  }
  return points
}
