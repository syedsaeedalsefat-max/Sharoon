import { Anchor, BellRing, ShieldCheck, Users } from 'lucide-react'

interface HeroHeaderProps {
  isSafe: boolean
  loadN: number
}

const TEAM_MEMBERS = [
  {
    slot: 'S1',
    name: 'Sharon John Lobo',
    id: 'ALAM024332',
    role: 'Geometry & Model Development',
  },
  {
    slot: 'S2',
    name: 'Shogun Pudhuseri Ravi',
    id: 'ALAM024326',
    role: 'Simulation & Verification',
  },
  {
    slot: 'S3',
    name: 'Soltana Momtaj Mim',
    id: 'ALAM024365',
    role: 'Animation & Communication',
  },
] as const

export function HeroHeader({ isSafe, loadN }: HeroHeaderProps) {
  return (
    <header className="marine-panel rounded-2xl p-5 md:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 px-3 py-1 text-teal-300 ring-1 ring-teal-400/30">
              <Anchor className="h-3.5 w-3.5" />
              DME49C — Diploma in Marine Engineering
            </span>
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-amber-300 ring-1 ring-amber-400/30">
              Group 10
            </span>
            <span className="rounded-full bg-slate-800/80 px-3 py-1 text-slate-300 ring-1 ring-slate-600/50">
              Units: mm / N / MPa
            </span>
          </div>

          <h1 className="text-xl font-bold tracking-tight text-white md:text-2xl">
            Structural Performance Study of an Engine-Room Sea-Chest Cross-Over Valve &amp; Pipe Assembly Bracket
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-300">
            <span>
              <strong className="text-amber-400">Equipment:</strong> Sea-Chest Cross-Over Valve &amp; Pipe Assembly
            </span>
            <span>
              <strong className="text-amber-400">Assigned Load:</strong> 2,000 N downward{' '}
              <span className="text-xs text-slate-400">(Active: {loadN.toLocaleString()} N)</span>
            </span>
          </div>
        </div>

        <div
          className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold ${
            isSafe
              ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/40'
              : 'animate-alarm-flash bg-red-600/20 text-red-300 ring-1 ring-red-500/60'
          }`}
        >
          {isSafe ? (
            <>
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <span>STRUCTURAL INTEGRITY: NOMINAL</span>
            </>
          ) : (
            <>
              <BellRing className="h-5 w-5 animate-bounce text-red-300" />
              <span>ALERT: STRUCTURAL DANGER</span>
            </>
          )}
        </div>
      </div>

      {/* Team Profile Banner */}
      <div className="mt-4 border-t border-teal-500/20 pt-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
          <Users className="h-3.5 w-3.5" />
          <span>Group 10 — Team Profile</span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {TEAM_MEMBERS.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between rounded-xl border border-slate-700/70 bg-slate-900/60 px-3.5 py-2.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-bold text-amber-300">
                    {member.slot}
                  </span>
                  <span className="text-sm font-semibold text-slate-100">{member.name}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">{member.role}</p>
              </div>
              <span className="font-mono text-xs font-medium text-teal-300">{member.id}</span>
            </div>
          ))}
        </div>
      </div>
    </header>
  )
}
