import { useMemo, useState } from 'react'
import { BRACKET_GEOMETRY, calculateStructuralResponse } from './analytical'
import type { SimulationParams } from './types'
import { HeroHeader } from './components/HeroHeader'
import { TelemetryAlarmPanel } from './components/TelemetryAlarmPanel'
import { BracketSimulator3D } from './components/BracketSimulator3D'
import { StructuralControlsPanel } from './components/StructuralControlsPanel'
import { AnsysVerificationPanel } from './components/AnsysVerificationPanel'
import { ErrorBoundary } from './components/ErrorBoundary'

const DEFAULT_PARAMS: SimulationParams = {
  loadN: BRACKET_GEOMETRY.assignedLoadN, // 2000 N
  thicknessMm: BRACKET_GEOMETRY.defaultThicknessMm, // 10 mm
  material: 'steel',
  gussetEnabled: false,
}

export function App() {
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS)

  const results = useMemo(() => calculateStructuralResponse(params), [params])

  return (
    <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-5 p-4 md:p-6">
      {/* TOP: Hero Header + Team Profile */}
      <HeroHeader isSafe={results.isSafe} loadN={params.loadN} />

      {/* 3-COLUMN DASHBOARD: LEFT 25% | CENTER 50% | RIGHT 25% */}
      <main className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <TelemetryAlarmPanel results={results} />
        </div>

        <div className="lg:col-span-6">
          <ErrorBoundary fallbackTitle="3D WebGL Viewport Unavailable">
            <BracketSimulator3D
              loadN={params.loadN}
              thicknessMm={params.thicknessMm}
              material={params.material}
              gussetEnabled={params.gussetEnabled}
              results={results}
            />
          </ErrorBoundary>
        </div>

        <div className="lg:col-span-3">
          <StructuralControlsPanel
            params={params}
            results={results}
            onChange={setParams}
            onReset={() => setParams(DEFAULT_PARAMS)}
          />
        </div>
      </main>

      {/* BOTTOM: Full-Width Ansys Verification & Reporting */}
      <ErrorBoundary fallbackTitle="Verification & Chart Panel Error">
        <AnsysVerificationPanel params={params} />
      </ErrorBoundary>
    </div>
  )
}

export default App
