import { useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CheckSquare, ClipboardList, FileDown, GitCompare, Scale, Table2 } from 'lucide-react'
import type { MeshStudyRow, SimulationParams, TeamContribution } from '../types'
import { calculateStructuralResponse, generateLoadSweepData } from '../analytical'

interface AnsysVerificationPanelProps {
  params: SimulationParams
}

const DEFAULT_MESH_ROWS: MeshStudyRow[] = [
  {
    id: 'coarse',
    label: 'Coarse',
    elementSizeMm: '10.0',
    nodes: '4,820',
    maxStressMPa: '191.4',
    maxDeflectionMm: '2.54',
  },
  {
    id: 'medium',
    label: 'Medium',
    elementSizeMm: '5.0',
    nodes: '18,640',
    maxStressMPa: '198.2',
    maxDeflectionMm: '2.63',
  },
  {
    id: 'fine',
    label: 'Fine',
    elementSizeMm: '2.5',
    nodes: '74,110',
    maxStressMPa: '200.1',
    maxDeflectionMm: '2.66',
  },
]

const DEFAULT_CONTRIBUTIONS: TeamContribution[] = [
  {
    id: 's1',
    studentId: 'ALAM024332',
    name: 'Sharon John Lobo',
    role: 'Geometry & Model Development',
    contribution: '3D L-bracket CAD modeling (200x150x120mm, 10mm), valve/pipe assembly & gusset geometry.',
    reflection:
      'Constructing the single-body L-bracket with a 50x120mm load patch highlighted how sharp inner corners concentrate bending stress at the bulkhead root.',
  },
  {
    id: 's2',
    studentId: 'ALAM024326',
    name: 'Shogun Pudhuseri Ravi',
    role: 'Simulation & Verification',
    contribution: 'Boundary conditions (fixed rear face), 2,000 N load application, mesh independence & reaction check.',
    reflection:
      'Verifying the vertical reaction force against 2,000 N and comparing Ansys fine-mesh deflection (2.66 mm) with Euler-Bernoulli theory confirmed model accuracy.',
  },
  {
    id: 's3',
    studentId: 'ALAM024365',
    name: 'Soltana Momtaj Mim',
    role: 'Animation & Communication',
    contribution: 'Deformation visualization, sea-chest alarm UX, Web Speech API warning & technical report assembly.',
    reflection:
      'Translating structural failure into an immediate engine-room pressure-loss alarm makes the consequence of exceeding 1.0 mm deflection clear for marine operators.',
  },
]

const DEFAULT_AI_LOG =
  '[2026-12-01] Analytical baseline verified at P = 2,000 N, t = 10 mm (Steel): δ = 2.667 mm (> 1.0 mm), FoS = 1.25 (< 2.0) -> CRITICAL ALARM.\n[2026-12-01] Recommended mitigation: Activate 60 mm triangular gusset or increase plate thickness to >= 14 mm to restore δ <= 1.0 mm and FoS >= 2.0.'

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function calcPctChange(prevVal: string, currVal: string): string {
  const prev = parseFloat(prevVal)
  const curr = parseFloat(currVal)
  if (!Number.isFinite(prev) || !Number.isFinite(curr) || prev === 0) return '—'
  const pct = ((curr - prev) / Math.abs(prev)) * 100
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`
}

export function AnsysVerificationPanel({ params }: AnsysVerificationPanelProps) {
  const [meshRows, setMeshRows] = useState<MeshStudyRow[]>(() =>
    readStorage('dme49c_g10_mesh_study', DEFAULT_MESH_ROWS),
  )
  const [ansysReactionN, setAnsysReactionN] = useState<string>(() =>
    readStorage('dme49c_g10_reaction_n', '1998.4'),
  )
  const [contributions, setContributions] = useState<TeamContribution[]>(() =>
    readStorage('dme49c_g10_contributions', DEFAULT_CONTRIBUTIONS),
  )
  const [aiLog, setAiLog] = useState<string>(() =>
    readStorage('dme49c_g10_ai_log', DEFAULT_AI_LOG),
  )

  useEffect(() => {
    try {
      localStorage.setItem('dme49c_g10_mesh_study', JSON.stringify(meshRows))
    } catch {
      // ignore storage quota errors
    }
  }, [meshRows])

  useEffect(() => {
    try {
      localStorage.setItem('dme49c_g10_reaction_n', JSON.stringify(ansysReactionN))
    } catch {
      // ignore
    }
  }, [ansysReactionN])

  useEffect(() => {
    try {
      localStorage.setItem('dme49c_g10_contributions', JSON.stringify(contributions))
    } catch {
      // ignore
    }
  }, [contributions])

  useEffect(() => {
    try {
      localStorage.setItem('dme49c_g10_ai_log', JSON.stringify(aiLog))
    } catch {
      // ignore
    }
  }, [aiLog])

  const reactionNum = parseFloat(ansysReactionN)
  const reactionErrorPct =
    Number.isFinite(reactionNum) && reactionNum >= 0
      ? (Math.abs(reactionNum - 2000) / 2000) * 100
      : null

  const baselineResult = useMemo(
    () => calculateStructuralResponse({ ...params, gussetEnabled: false }),
    [params],
  )
  const gussetResult = useMemo(
    () => calculateStructuralResponse({ ...params, gussetEnabled: true }),
    [params],
  )

  const sweepData = useMemo(
    () => generateLoadSweepData(params.thicknessMm, params.material, params.gussetEnabled),
    [params.thicknessMm, params.material, params.gussetEnabled],
  )

  const updateMeshCell = (id: MeshStudyRow['id'], field: keyof MeshStudyRow, value: string) => {
    setMeshRows((rows) => rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  const updateContribution = (id: string, field: 'contribution' | 'reflection', value: string) => {
    setContributions((items) => items.map((c) => (c.id === id ? { ...c, [field]: value } : c)))
  }

  return (
    <section className="marine-panel space-y-6 rounded-2xl p-5 md:p-6">
      {/* Header + Export Report */}
      <div className="flex flex-col gap-3 border-b border-teal-500/20 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold uppercase tracking-wider text-teal-300">
            Ansys Verification, Sensitivity &amp; Group 10 Reporting
          </h2>
          <p className="text-xs text-slate-400">
            Mesh convergence, 2,000 N vertical reaction equilibrium check, gusset comparison &amp; persistent localStorage evidence
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-amber-900/30 transition hover:bg-amber-500"
        >
          <FileDown className="h-4 w-4" />
          Export Report (PDF)
        </button>
      </div>

      {/* Row 1: Mesh Convergence Table + Reaction Check + Modified Design Comparison */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Mesh Independence Table */}
        <div className="print-break-inside-avoid rounded-xl border border-slate-700/70 bg-slate-900/60 p-4 xl:col-span-6">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Table2 className="h-4 w-4" />
            <span>Ansys Mesh Independence Study</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-700 text-[11px] uppercase text-slate-400">
                  <th className="py-2 pr-2">Mesh</th>
                  <th className="py-2 px-2">Size (mm)</th>
                  <th className="py-2 px-2">Max Stress (MPa)</th>
                  <th className="py-2 px-2">Stress Δ%</th>
                  <th className="py-2 px-2">Max Defl. (mm)</th>
                  <th className="py-2 pl-2">Defl. Δ%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {meshRows.map((row, idx) => {
                  const prev = idx > 0 ? meshRows[idx - 1] : null
                  return (
                    <tr key={row.id}>
                      <td className="py-2 pr-2 font-semibold text-slate-200">{row.label}</td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={row.elementSizeMm}
                          onChange={(e) => updateMeshCell(row.id, 'elementSizeMm', e.target.value)}
                          className="w-14 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-xs text-slate-200"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          step="0.1"
                          value={row.maxStressMPa}
                          onChange={(e) => updateMeshCell(row.id, 'maxStressMPa', e.target.value)}
                          className="w-20 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-xs text-amber-300"
                        />
                      </td>
                      <td className="py-2 px-2 font-mono text-[11px] text-teal-300">
                        {prev ? calcPctChange(prev.maxStressMPa, row.maxStressMPa) : 'Base'}
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          step="0.01"
                          value={row.maxDeflectionMm}
                          onChange={(e) => updateMeshCell(row.id, 'maxDeflectionMm', e.target.value)}
                          className="w-20 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-xs text-yellow-300"
                        />
                      </td>
                      <td className="py-2 pl-2 font-mono text-[11px] text-teal-300">
                        {prev ? calcPctChange(prev.maxDeflectionMm, row.maxDeflectionMm) : 'Base'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Reaction Equilibrium Check */}
        <div className="print-break-inside-avoid flex flex-col justify-between rounded-xl border border-slate-700/70 bg-slate-900/60 p-4 xl:col-span-3">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Scale className="h-4 w-4" />
              <span>Reaction Force Check</span>
            </div>
            <p className="mb-3 text-xs text-slate-400">
              Verify Ansys vertical bulkhead reaction against assigned downward load (2,000 N).
            </p>
            <label htmlFor="ansys-reaction-input" className="block text-xs font-semibold text-slate-300">
              Ansys Vertical Reaction R_y (N)
            </label>
            <input
              id="ansys-reaction-input"
              type="number"
              step="0.1"
              value={ansysReactionN}
              onChange={(e) => setAnsysReactionN(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm font-bold text-teal-300 outline-none focus:border-teal-400"
            />
          </div>

          <div className="mt-4 rounded-lg border border-slate-700/80 bg-slate-950/75 p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Target Load:</span>
              <span className="font-mono text-slate-200">2,000.0 N</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-slate-400">Equilibrium Error:</span>
              <span
                className={`font-mono font-bold ${
                  reactionErrorPct !== null && reactionErrorPct <= 2.0 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {reactionErrorPct !== null ? `${reactionErrorPct.toFixed(3)}%` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Modified Design Comparison (Baseline vs Gusset) */}
        <div className="print-break-inside-avoid rounded-xl border border-slate-700/70 bg-slate-900/60 p-4 xl:col-span-3">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <GitCompare className="h-4 w-4" />
            <span>Modified Design Comparison</span>
          </div>
          <p className="mb-2 text-[11px] text-slate-400">
            At P = {params.loadN.toLocaleString()} N, t = {params.thicknessMm} mm:
          </p>

          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-3 border-b border-slate-700 pb-1 text-[11px] font-semibold text-slate-400">
              <span>Metric</span>
              <span className="text-right">Base (200mm)</span>
              <span className="text-right text-yellow-300">Gusset (140mm)</span>
            </div>
            <div className="grid grid-cols-3">
              <span className="text-slate-300">Deflection δ</span>
              <span className="text-right font-mono text-slate-200">{baselineResult.deflectionMm.toFixed(2)} mm</span>
              <span className="text-right font-mono font-bold text-emerald-300">
                {gussetResult.deflectionMm.toFixed(2)} mm
              </span>
            </div>
            <div className="grid grid-cols-3">
              <span className="text-slate-300">von Mises σ</span>
              <span className="text-right font-mono text-slate-200">
                {baselineResult.vonMisesStressMPa.toFixed(1)} MPa
              </span>
              <span className="text-right font-mono font-bold text-emerald-300">
                {gussetResult.vonMisesStressMPa.toFixed(1)} MPa
              </span>
            </div>
            <div className="grid grid-cols-3">
              <span className="text-slate-300">FoS</span>
              <span className="text-right font-mono text-slate-200">{baselineResult.factorOfSafety.toFixed(2)}</span>
              <span className="text-right font-mono font-bold text-emerald-300">
                {gussetResult.factorOfSafety.toFixed(2)}
              </span>
            </div>
            <div className="pt-1 text-[11px] text-teal-300">
              Deflection reduced by{' '}
              <strong>
                {baselineResult.deflectionMm > 0
                  ? (((baselineResult.deflectionMm - gussetResult.deflectionMm) / baselineResult.deflectionMm) * 100).toFixed(1)
                  : '0.0'}
                %
              </strong>{' '}
              with gusset.
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Recharts Sensitivity Curve */}
      <div className="print-break-inside-avoid rounded-xl border border-slate-700/70 bg-slate-900/60 p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-teal-300">
            Load vs. Deflection &amp; von Mises Stress Sweep (0 – 4,000 N)
          </h3>
          <span className="text-[11px] text-slate-400">
            Thickness: {params.thicknessMm} mm · Gusset: {params.gussetEnabled ? 'Active (140 mm)' : 'Off (200 mm)'}
          </span>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sweepData} margin={{ top: 8, right: 20, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="loadN"
                stroke="#94a3b8"
                fontSize={11}
                tickFormatter={(v) => `${v}N`}
              />
              <YAxis yAxisId="left" stroke="#eab308" fontSize={11} unit=" mm" />
              <YAxis yAxisId="right" orientation="right" stroke="#38bdf8" fontSize={11} unit=" MPa" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <ReferenceLine yAxisId="left" y={1.0} stroke="#dc2626" strokeDasharray="4 4" label="δ Limit (1.0 mm)" />
              <ReferenceLine yAxisId="left" x={2000} stroke="#d97706" strokeDasharray="3 3" />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="deflectionMm"
                name="Deflection (mm)"
                stroke="#eab308"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="vonMisesMPa"
                name="von Mises Stress (MPa)"
                stroke="#38bdf8"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 3: Contribution Record, Individual Reflections & AI Log */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="print-break-inside-avoid rounded-xl border border-slate-700/70 bg-slate-900/60 p-4 lg:col-span-8">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-300">
            <CheckSquare className="h-4 w-4" />
            <span>Group 10 Contribution Record &amp; Individual Reflections</span>
          </div>

          <div className="space-y-3">
            {contributions.map((c) => (
              <div key={c.id} className="rounded-lg border border-slate-800 bg-slate-950/65 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-100">
                    {c.name} <span className="font-mono text-teal-300">({c.studentId})</span>
                  </div>
                  <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                    {c.role}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[10px] uppercase tracking-wider text-slate-400">
                      Contribution
                    </label>
                    <textarea
                      rows={2}
                      value={c.contribution}
                      onChange={(e) => updateContribution(c.id, 'contribution', e.target.value)}
                      className="w-full rounded border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-teal-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] uppercase tracking-wider text-slate-400">
                      Individual Reflection
                    </label>
                    <textarea
                      rows={2}
                      value={c.reflection}
                      onChange={(e) => updateContribution(c.id, 'reflection', e.target.value)}
                      className="w-full rounded border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-teal-400"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Log */}
        <div className="print-break-inside-avoid flex flex-col rounded-xl border border-slate-700/70 bg-slate-900/60 p-4 lg:col-span-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-300">
            <ClipboardList className="h-4 w-4" />
            <span>AI &amp; Simulation Log</span>
          </div>
          <textarea
            value={aiLog}
            onChange={(e) => setAiLog(e.target.value)}
            className="min-h-[240px] flex-1 rounded-lg border border-slate-700/80 bg-slate-950/80 p-3 font-mono text-xs leading-relaxed text-slate-200 outline-none focus:border-teal-400"
          />
          <p className="mt-2 text-[11px] text-slate-400">
            All verification entries &amp; reflections auto-save to <code className="text-teal-300">localStorage</code> (prefix:{' '}
            <code className="text-teal-300">dme49c_g10_</code>).
          </p>
        </div>
      </div>
    </section>
  )
}
