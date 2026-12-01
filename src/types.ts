export type MaterialId = 'steel' | 'stainless' | 'aluminium'

export interface MaterialSpec {
  id: MaterialId
  name: string
  grade: string
  youngsModulusMPa: number // E in MPa (N/mm^2)
  yieldStrengthMPa: number // sigma_y in MPa
  poissonRatio: number
  densityKgM3: number
  colorHex: string
}

export interface SimulationParams {
  loadN: number // P (0 - 4000 N, default 2000 N)
  thicknessMm: number // t (5 - 20 mm, default 10 mm)
  material: MaterialId
  gussetEnabled: boolean
}

export interface StructuralResults {
  effectiveSpanMm: number // L (200 mm base, 140 mm with gusset)
  widthMm: number // b (120 mm)
  bendingMomentNmm: number // M = P * L
  momentOfInertiaMm4: number // I = b * t^3 / 12
  bendingStressMPa: number // sigma_bend = M * (t / 2) / I
  shearStressMPa: number // tau = 1.5 * P / (b * t)
  vonMisesStressMPa: number // sigma_vm = sqrt(sigma_bend^2 + 3 * tau^2)
  deflectionMm: number // delta = P * L^3 / (3 * E * I)
  factorOfSafety: number // FoS = sigma_y / sigma_vm
  isSafe: boolean // delta <= 1.0 && FoS >= 2.0
  waterPressureBar: number // 3.5 bar nominal, 0 bar on failure
  massKg: number
}

export type CameraPreset = 'iso' | 'front' | 'side' | 'top'

export interface MeshStudyRow {
  id: 'coarse' | 'medium' | 'fine'
  label: string
  elementSizeMm: string
  nodes: string
  maxStressMPa: string
  maxDeflectionMm: string
}

export interface TeamContribution {
  id: string
  studentId: string
  name: string
  role: string
  contribution: string
  reflection: string
}
