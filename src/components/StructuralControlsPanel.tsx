import { BellRing, RotateCcw, ShieldPlus, Sliders } from 'lucide-react'
import type { MaterialId, SimulationParams, StructuralResults } from '../types'
import { MATERIALS } from '../analytical'

interface StructuralControlsPanelProps {
  params: SimulationParams
  results: StructuralResults
  onChange: (next: SimulationParams) => void
  onReset: () => void
}

export function StructuralControlsPanel({
  params,
  results,
  onChange,
  onReset,
}: StructuralControlsPanelProps) {
  const mat = MATERIALS[params.material]

  return (
    <aside className="marine-panel flex h-full flex-col justify-between gap-4 rounded-2xl p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-teal-300">
              <Sliders className="h-4 w-4" />
              Structural Controls
            </h2>
            <p className="text-xs text-slate-400">Parameters &amp; Analytical Math</p>
          </div>

          <button
            type="button"
            onClick={onReset}
            title="Reset to 2,000 N Base Case"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Base
          </button>
        </div>

        {/* Inline AI Warning when parameters enter real-life danger */}
        {!results.isSafe && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/60 bg-red-950/50 p-2.5 text-[11px] text-red-200">
            <BellRing className="mt-0.5 h-4 w-4 shrink-0 animate-bounce text-red-400" />
            <div>
              <span className="font-bold uppercase text-red-300">AI Warning — Unsafe Parameters:</span>{' '}
              Current settings exceed real-life sea-chest bracket limits. Increase plate thickness or enable the Gusset.
            </div>
          </div>
        )}

        {/* Load P Slider */}
        <div className="space-y-1.5 rounded-xl border border-slate-700/70 bg-slate-900/60 p-3">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="load-slider" className="font-semibold text-slate-200">
              Applied Load (P)
            </label>
            <span className="font-mono font-bold text-amber-400">{params.loadN.toLocaleString()} N</span>
          </div>
          <input
            id="load-slider"
            type="range"
            min={0}
            max={4000}
            step={50}
            value={params.loadN}
            onChange={(e) => onChange({ ...params, loadN: Number(e.target.value) })}
            className="marine-slider w-full"
          />
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>0 N</span>
            <span className="text-amber-300">Assigned: 2,000 N</span>
            <span>4,000 N</span>
          </div>
        </div>

        {/* Plate Thickness t Slider */}
        <div className="space-y-1.5 rounded-xl border border-slate-700/70 bg-slate-900/60 p-3">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="thickness-slider" className="font-semibold text-slate-200">
              Plate Thickness (t)
            </label>
            <span className="font-mono font-bold text-teal-300">{params.thicknessMm.toFixed(1)} mm</span>
          </div>
          <input
            id="thickness-slider"
            type="range"
            min={5}
            max={20}
            step={0.5}
            value={params.thicknessMm}
            onChange={(e) => onChange({ ...params, thicknessMm: Number(e.target.value) })}
            className="marine-slider w-full"
          />
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>5 mm</span>
            <span>Default: 10 mm</span>
            <span>20 mm</span>
          </div>
        </div>

        {/* Material Dropdown */}
        <div className="space-y-1.5 rounded-xl border border-slate-700/70 bg-slate-900/60 p-3">
          <label htmlFor="material-select" className="block text-xs font-semibold text-slate-200">
            Bracket Material
          </label>
          <select
            id="material-select"
            value={params.material}
            onChange={(e) => onChange({ ...params, material: e.target.value as MaterialId })}
            className="w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-100 outline-none focus:border-teal-400"
          >
            {Object.values(MATERIALS).map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.grade})
              </option>
            ))}
          </select>
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>E = {(mat.youngsModulusMPa / 1000).toFixed(0)} GPa</span>
            <span>σy = {mat.yieldStrengthMPa} MPa</span>
          </div>
        </div>

        {/* Gusset Toggle */}
        <button
          type="button"
          onClick={() => onChange({ ...params, gussetEnabled: !params.gussetEnabled })}
          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
            params.gussetEnabled
              ? 'border-yellow-400/60 bg-yellow-500/15 text-yellow-200'
              : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:bg-slate-800/70'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <ShieldPlus className="h-4 w-4 text-yellow-400" />
              Triangular Gusset Support
            </div>
            <div className="text-[11px] text-slate-400">
              {params.gussetEnabled
                ? 'Active: Span shortened by 60 mm (L = 140 mm)'
                : 'Off: Full cantilever span (L = 200 mm)'}
            </div>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              params.gussetEnabled ? 'bg-yellow-400 text-slate-950' : 'bg-slate-700 text-slate-300'
            }`}
          >
            {params.gussetEnabled ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* Math Engine Live Output */}
      <div className="rounded-xl border border-teal-500/25 bg-slate-950/75 p-3">
        <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-teal-300">
          Analytical Math Engine
        </div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
          <div className="text-slate-400">Effective Span (L)</div>
          <div className="text-right font-mono text-slate-200">{results.effectiveSpanMm} mm</div>

          <div className="text-slate-400">Moment (M = P·L)</div>
          <div className="text-right font-mono text-slate-200">
            {(results.bendingMomentNmm / 1000).toFixed(1)} N·m
          </div>

          <div className="text-slate-400">Inertia (I = bt³/12)</div>
          <div className="text-right font-mono text-slate-200">
            {results.momentOfInertiaMm4.toLocaleString(undefined, { maximumFractionDigits: 0 })} mm⁴
          </div>

          <div className="text-slate-400">Bending (σ_bend)</div>
          <div className="text-right font-mono text-slate-200">{results.bendingStressMPa.toFixed(2)} MPa</div>

          <div className="text-slate-400">Shear (τ)</div>
          <div className="text-right font-mono text-slate-200">{results.shearStressMPa.toFixed(2)} MPa</div>

          <div className="text-slate-400">von Mises (σ_vm)</div>
          <div className="text-right font-mono font-semibold text-amber-300">
            {results.vonMisesStressMPa.toFixed(2)} MPa
          </div>

          <div className="text-slate-400">Deflection (δ)</div>
          <div
            className={`text-right font-mono font-bold ${
              results.deflectionMm <= 1.0 ? 'text-emerald-300' : 'text-red-400'
            }`}
          >
            {results.deflectionMm.toFixed(3)} mm
          </div>

          <div className="text-slate-400">Factor of Safety</div>
          <div
            className={`text-right font-mono font-bold ${
              results.factorOfSafety >= 2.0 ? 'text-emerald-300' : 'text-red-400'
            }`}
          >
            {results.factorOfSafety.toFixed(2)}
          </div>
        </dl>
      </div>
    </aside>
  )
}
