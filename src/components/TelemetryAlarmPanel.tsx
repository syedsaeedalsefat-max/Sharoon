import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, BellRing, CheckCircle2, Droplets, Gauge, Volume2, VolumeX } from 'lucide-react'
import type { StructuralResults } from '../types'
import { BRACKET_GEOMETRY } from '../analytical'
import { playAlertBell } from '../utils/alarmSound'

interface TelemetryAlarmPanelProps {
  results: StructuralResults
}

const ALARM_VOICE_SCRIPT =
  'Alert! Alert! Sea-chest valve failure. Pipe misalignment causing massive water leak. Please increase plate thickness or activate the gusset reinforcement.'

export function TelemetryAlarmPanel({ results }: TelemetryAlarmPanelProps) {
  const [isMuted, setIsMuted] = useState(false)
  const [speechSupported] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined',
  )
  const [isSpeaking, setIsSpeaking] = useState(false)
  const wasSafeRef = useRef<boolean | null>(null)
  const lastSpokenAtRef = useRef<number>(0)

  const speakAlarm = () => {
    if (!speechSupported || isMuted) return
    try {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(ALARM_VOICE_SCRIPT)
      utterance.rate = 1.02
      utterance.pitch = 1.0
      utterance.volume = 1.0
      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)
      window.speechSynthesis.speak(utterance)
      lastSpokenAtRef.current = Date.now()
    } catch {
      setIsSpeaking(false)
    }
  }

  useEffect(() => {
    if (!speechSupported) return

    if (isMuted) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      wasSafeRef.current = results.isSafe
      return
    }

    const crossedIntoFailure =
      (wasSafeRef.current === null && !results.isSafe) ||
      (wasSafeRef.current === true && !results.isSafe)

    if (crossedIntoFailure) {
      const now = Date.now()
      if (now - lastSpokenAtRef.current > 4000) {
        const timer = window.setTimeout(() => {
          playAlertBell()
          speakAlarm()
        }, 250)
        wasSafeRef.current = results.isSafe
        return () => window.clearTimeout(timer)
      }
    }

    if (results.isSafe && wasSafeRef.current === false) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
    }

    wasSafeRef.current = results.isSafe
  }, [results.isSafe, isMuted, speechSupported])

  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel()
      }
    }
  }, [speechSupported])

  const pressure = results.waterPressureBar
  const pressurePct = Math.min(Math.max(pressure / 5.0, 0), 1)
  // Semicircle arc: 180 deg = PI radians
  const needleAngleDeg = -90 + pressurePct * 180

  const deflectionOk = results.deflectionMm <= BRACKET_GEOMETRY.maxAllowedDeflectionMm
  const fosOk = results.factorOfSafety >= BRACKET_GEOMETRY.minAllowedFoS

  return (
    <aside
      className={`flex h-full flex-col justify-between gap-4 rounded-2xl p-4 transition-colors duration-300 ${
        results.isSafe ? 'marine-panel' : 'marine-panel-danger'
      }`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-teal-300">
              Sea-Chest Telemetry &amp; AI Alarm
            </h2>
            <p className="text-xs text-slate-400">Real-Time Consequence Engine</p>
          </div>

          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              isMuted
                ? 'bg-slate-800 text-slate-300 ring-1 ring-slate-600'
                : 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40 hover:bg-amber-500/30'
            }`}
          >
            {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {isMuted ? 'Unmute Alarm' : 'Mute Alarm'}
          </button>
        </div>

        {/* System Status Indicator */}
        <div
          className={`rounded-xl border p-3.5 ${
            results.isSafe
              ? 'border-emerald-500/40 bg-emerald-950/35'
              : 'animate-alarm-flash border-red-500/70 bg-red-950/60'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {results.isSafe ? (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
            ) : (
              <BellRing className="h-6 w-6 shrink-0 animate-bounce text-red-400" />
            )}
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                {results.isSafe ? (
                  <span className="text-emerald-300">Status: Nominal (Safe)</span>
                ) : (
                  <>
                    <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] text-white">ALERT BELL</span>
                    <span className="text-red-300">CRITICAL FAILURE</span>
                  </>
                )}
              </div>
              <p className="text-xs leading-relaxed text-slate-200">
                {results.isSafe
                  ? 'System nominal. Sea-chest valve pressure stable.'
                  : 'CRITICAL: Bracket deflection exceeds limits. Valve misalignment. Sea-water leakage into engine room.'}
              </p>
            </div>
          </div>
        </div>

        {/* Real-Life AI Warning Message */}
        {!results.isSafe && (
          <div className="rounded-xl border border-amber-500/50 bg-amber-950/35 p-3 text-xs text-amber-100">
            <div className="mb-1 flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>AI Real-Life Warning</span>
            </div>
            <p className="leading-relaxed text-amber-100/90">
              {!deflectionOk && !fosOk
                ? `Tip deflection (${results.deflectionMm.toFixed(2)} mm > 1.0 mm) and FoS (${results.factorOfSafety.toFixed(2)} < 2.0) are unsafe. In a real engine room, flange bolt shear and gasket blowout will cause seawater flooding.`
                : !deflectionOk
                  ? `Excessive deflection (${results.deflectionMm.toFixed(2)} mm > 1.0 mm) will misalign the cross-over pipe flange and break the sea-chest seal.`
                  : `Low Factor of Safety (${results.factorOfSafety.toFixed(2)} < 2.0) risks plastic yielding under marine vibration and hull shock.`}
            </p>
          </div>
        )}

        {/* Sea-Chest Water Pressure Gauge */}
        <div className="rounded-xl border border-slate-700/70 bg-slate-900/65 p-3.5">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-teal-300">
              <Gauge className="h-4 w-4" />
              Sea-Chest Water Pressure
            </span>
            <span className="font-mono text-[11px] text-slate-400">Nominal: 3.5 bar</span>
          </div>

          <div className="flex flex-col items-center">
            <svg viewBox="0 0 200 115" className="w-full max-w-[210px]">
              {/* Background Arc */}
              <path
                d="M 20 100 A 80 80 0 0 1 180 100"
                fill="none"
                stroke="#1e293b"
                strokeWidth="14"
                strokeLinecap="round"
              />
              {/* Active Pressure Arc */}
              <path
                d="M 20 100 A 80 80 0 0 1 180 100"
                fill="none"
                stroke={results.isSafe ? '#eab308' : '#dc2626'}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray="251.2"
                strokeDashoffset={251.2 * (1 - pressurePct)}
                className="transition-all duration-500"
              />
              {/* Needle */}
              <g transform={`translate(100, 100) rotate(${needleAngleDeg})`}>
                <line x1="0" y1="0" x2="0" y2="-66" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
                <circle cx="0" cy="0" r="6" fill="#d97706" />
              </g>
              <text x="16" y="113" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                0 bar
              </text>
              <text x="162" y="113" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                5 bar
              </text>
            </svg>

            <div className=" -mt-2 text-center">
              <span
                className={`font-mono text-2xl font-bold ${
                  results.isSafe ? 'text-yellow-400' : 'text-red-400'
                }`}
              >
                {pressure.toFixed(1)} bar
              </span>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] text-slate-400">
                <Droplets className="h-3.5 w-3.5 text-teal-400" />
                <span>{results.isSafe ? 'Valve Seal Intact' : 'Pressure Loss — Pipe Leak!'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Threshold Criteria */}
        <div className="space-y-2 rounded-xl border border-slate-700/70 bg-slate-900/65 p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Safety Gate Criteria (δ ≤ 1.0 mm AND FoS ≥ 2.0)
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Deflection (δ ≤ 1.0 mm)</span>
            <span
              className={`rounded px-2 py-0.5 font-mono font-semibold ${
                deflectionOk ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
              }`}
            >
              {results.deflectionMm.toFixed(2)} mm · {deflectionOk ? 'PASS' : 'FAIL'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Factor of Safety (FoS ≥ 2.0)</span>
            <span
              className={`rounded px-2 py-0.5 font-mono font-semibold ${
                fosOk ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
              }`}
            >
              {results.factorOfSafety.toFixed(2)} · {fosOk ? 'PASS' : 'FAIL'}
            </span>
          </div>
        </div>
      </div>

      {/* AI Voice Status Footer */}
      <div className="rounded-xl border border-slate-700/70 bg-slate-950/70 p-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-teal-300">Web Speech AI Voice</span>
          <span className="font-mono text-[11px] text-slate-400">
            {!speechSupported ? 'Unsupported' : isMuted ? 'Muted' : isSpeaking ? 'Speaking…' : 'Armed'}
          </span>
        </div>
        {!results.isSafe && !isMuted && (
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => playAlertBell()}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-600/90 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-500"
            >
              <BellRing className="h-3.5 w-3.5" />
              Alert Bell
            </button>
            {speechSupported && (
              <button
                type="button"
                onClick={speakAlarm}
                className="flex-1 rounded-lg bg-red-600/80 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-500"
              >
                Replay Voice
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
