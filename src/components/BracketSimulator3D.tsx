import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, Grid, Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { BellRing, Camera, Eye, EyeOff, RotateCcw } from 'lucide-react'
import type { CameraPreset, MaterialId, StructuralResults } from '../types'
import { MATERIALS } from '../analytical'

interface BracketSimulator3DProps {
  loadN: number
  thicknessMm: number
  material: MaterialId
  gussetEnabled: boolean
  results: StructuralResults
}

const CAMERA_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  iso: [2.8, 2.1, 2.9],
  front: [0.8, 0.7, 3.6],
  side: [3.8, 0.7, 0.0],
  top: [0.8, 3.8, 0.01],
}

function CameraController({ preset, resetKey }: { preset: CameraPreset; resetKey: number }) {
  const { camera } = useThree()
  const controlsRef = useRef<any>(null)

  useEffect(() => {
    const pos = CAMERA_POSITIONS[preset]
    camera.position.set(pos[0], pos[1], pos[2])
    camera.lookAt(0.85, 0.45, 0)
    if (controlsRef.current) {
      controlsRef.current.target.set(0.85, 0.45, 0)
      controlsRef.current.update()
    }
  }, [preset, resetKey, camera])

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.5}
      maxDistance={7}
      target={[0.85, 0.45, 0]}
    />
  )
}

interface BracketAssemblyProps extends BracketSimulator3DProps {
  showLabels: boolean
}

function BracketAssembly({
  loadN,
  thicknessMm,
  material,
  gussetEnabled,
  results,
  showLabels,
}: BracketAssemblyProps) {
  // Scale: 1 Three.js unit = 100 mm
  const L = 2.0 // 200 mm horizontal leg
  const H = 1.5 // 150 mm vertical leg
  const B = 1.2 // 120 mm width
  const t = thicknessMm / 100 // 5..20 mm -> 0.05..0.20

  // Visual deflection exaggeration so mm-scale bending is clearly visible on screen
  // Real deflection ~2.66 mm = 0.0266 units; exaggerate 8x (capped) for clear engineering visualization
  const visualDeflection = Math.min(results.deflectionMm * 0.08, 0.65)
  const tipSlopeRad = Math.atan((1.5 * visualDeflection) / L)

  // Build one continuous solid L-bracket ExtrudeGeometry with subdivided horizontal leg
  const bracketGeometry = useMemo(() => {
    const shape = new THREE.Shape()
    const segments = 24

    // Start at bottom-left outer corner (0, 0), go up vertical leg to (0, H)
    shape.moveTo(0, 0)
    shape.lineTo(0, H)
    shape.lineTo(t, H)
    shape.lineTo(t, t)

    // Top edge of horizontal leg from x = t to x = L (subdivided for smooth bending)
    for (let i = 1; i <= segments; i++) {
      const x = t + ((L - t) * i) / segments
      shape.lineTo(x, t)
    }

    // Right tip edge down to bottom
    shape.lineTo(L, 0)

    // Bottom edge of horizontal leg back to (0, 0)
    for (let i = segments - 1; i >= 0; i--) {
      const x = (L * i) / segments
      shape.lineTo(x, 0)
    }

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: B,
      bevelEnabled: false,
      curveSegments: 1,
    })

    // Center along Z axis (-B/2 to +B/2)
    geom.translate(0, 0, -B / 2)

    // Apply Euler-Bernoulli cantilever deflection curve to vertices with x > t
    const pos = geom.attributes.position
    const effectiveSpan = gussetEnabled ? L - 0.6 : L
    const startX = gussetEnabled ? 0.6 : t

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i)
      const vy = pos.getY(i)
      if (vx > startX && vy <= t + 0.001) {
        const u = Math.min(Math.max((vx - startX) / Math.max(effectiveSpan, 0.2), 0), 1)
        const curve = 0.5 * u * u * (3 - u)
        pos.setY(i, vy - visualDeflection * curve)
      }
    }

    pos.needsUpdate = true
    geom.computeVertexNormals()
    return geom
  }, [L, H, B, t, visualDeflection, gussetEnabled])

  useEffect(() => {
    return () => {
      bracketGeometry.dispose()
    }
  }, [bracketGeometry])

  const matSpec = MATERIALS[material]
  const stressRatio = Math.min(results.vonMisesStressMPa / matSpec.yieldStrengthMPa, 1.2)
  const bracketColor = useMemo(() => {
    if (!results.isSafe && stressRatio > 0.75) {
      return '#b91c1c'
    }
    return matSpec.colorHex
  }, [results.isSafe, stressRatio, matSpec.colorHex])

  // Tip vertical drop at load patch center (x = 1.75)
  const patchCenterX = 1.75
  const patchDrop = visualDeflection * 0.85

  return (
    <group position={[0, 0, 0]}>
      {/* Bulkhead Mounting Wall (Reference Context) */}
      <mesh position={[-0.08, H / 2, 0]} receiveShadow>
        <boxGeometry args={[0.14, H + 0.5, B + 0.6]} />
        <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.7} />
      </mesh>

      {/* Bulkhead Mounting Bolts */}
      {[
        [-0.01, H - 0.22, -B / 2 + 0.2],
        [-0.01, H - 0.22, B / 2 - 0.2],
        [-0.01, 0.35, -B / 2 + 0.2],
        [-0.01, 0.35, B / 2 - 0.2],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 0.08, 6]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {/* Solid L-Bracket Body (200x150x120mm, t mm thick) */}
      <mesh geometry={bracketGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={bracketColor}
          metalness={0.72}
          roughness={0.32}
        />
      </mesh>

      {/* Optional Triangular Gusset Support (60mm span reduction) */}
      {gussetEnabled && (
        <mesh position={[t, t, 0]} castShadow receiveShadow>
          <extrudeGeometry
            args={[
              (() => {
                const gShape = new THREE.Shape()
                gShape.moveTo(0, 0)
                gShape.lineTo(0.6, 0)
                gShape.lineTo(0, 0.6)
                gShape.closePath()
                return gShape
              })(),
              { depth: t, bevelEnabled: false },
            ]}
          />
          <meshStandardMaterial color="#eab308" metalness={0.65} roughness={0.3} />
        </mesh>
      )}

      {/* Load Patch (50x120mm) + Stylized Brass/Copper Sea-Chest Cross-Over Valve & Pipe */}
      <group position={[patchCenterX, t - patchDrop, 0]} rotation={[0, 0, -tipSlopeRad]}>
        {/* Brass-tinted Load Patch 50x120mm */}
        <mesh position={[0, 0.015, 0]} castShadow>
          <boxGeometry args={[0.5, 0.03, B]} />
          <meshStandardMaterial color="#d97706" metalness={0.75} roughness={0.25} />
        </mesh>

        {/* Pipe Flange Base */}
        <mesh position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.24, 0.08, 24]} />
          <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.25} />
        </mesh>

        {/* Vertical Cross-Over Valve Body */}
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.14, 0.3, 24]} />
          <meshStandardMaterial color="#d97706" metalness={0.82} roughness={0.22} />
        </mesh>

        {/* Horizontal Cross-Over Pipe Segment */}
        <mesh position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.095, 0.72, 20]} />
          <meshStandardMaterial color="#92400e" metalness={0.78} roughness={0.28} />
        </mesh>

        {/* Valve Bonnet & Stem */}
        <mesh position={[0, 0.47, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.055, 0.18, 16]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.2} />
        </mesh>

        {/* Brass Valve Handwheel */}
        <group position={[0, 0.58, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.2, 0.026, 12, 28]} />
            <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.38, 10]} />
            <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.38, 10]} />
            <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>

        {/* Downward Force Vector Arrow */}
        <group position={[0, 0.92, 0]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.24, 12]} />
            <meshStandardMaterial
              color={results.isSafe ? '#eab308' : '#ef4444'}
              emissive={results.isSafe ? '#eab308' : '#dc2626'}
              emissiveIntensity={0.45}
            />
          </mesh>
          <mesh position={[0, -0.04, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.06, 0.14, 14]} />
            <meshStandardMaterial
              color={results.isSafe ? '#eab308' : '#ef4444'}
              emissive={results.isSafe ? '#eab308' : '#dc2626'}
              emissiveIntensity={0.45}
            />
          </mesh>
        </group>

        {/* Floating Labels attached to 3D geometry */}
        {showLabels && (
          <>
            <Html position={[0, 1.15, 0]} center distanceFactor={5}>
              <div className="pointer-events-none whitespace-nowrap rounded-lg border border-amber-400/50 bg-slate-950/90 px-2.5 py-1 text-[11px] font-semibold text-amber-300 shadow-lg backdrop-blur-sm">
                Sea-Chest Cross-Over Valve ({loadN.toLocaleString()} N)
              </div>
            </Html>

            <Html position={[0, -0.14, B / 2 + 0.15]} center distanceFactor={5}>
              <div className="pointer-events-none whitespace-nowrap rounded-lg border border-amber-500/40 bg-slate-950/90 px-2 py-0.5 text-[10px] font-medium text-amber-200 shadow-lg backdrop-blur-sm">
                Load Patch 50x120mm
              </div>
            </Html>
          </>
        )}
      </group>

      {/* Rear Face & Structural Geometry Labels */}
      {showLabels && (
        <>
          <Html position={[-0.12, H * 0.72, 0]} center distanceFactor={5}>
            <div className="pointer-events-none whitespace-nowrap rounded-lg border border-teal-400/50 bg-slate-950/90 px-2.5 py-1 text-[11px] font-semibold text-teal-300 shadow-lg backdrop-blur-sm">
              Fixed Rear Face (Bulkhead)
            </div>
          </Html>

          <Html position={[t + 0.02, H * 0.38, -B / 2 - 0.14]} center distanceFactor={5}>
            <div className="pointer-events-none whitespace-nowrap rounded-lg border border-slate-500/60 bg-slate-950/90 px-2 py-0.5 text-[10px] font-medium text-slate-200 shadow-lg backdrop-blur-sm">
              Vertical Leg (150mm) · t = {thicknessMm}mm
            </div>
          </Html>

          <Html position={[1.0, -0.14, B / 2 + 0.14]} center distanceFactor={5}>
            <div className="pointer-events-none whitespace-nowrap rounded-lg border border-slate-500/60 bg-slate-950/90 px-2 py-0.5 text-[10px] font-medium text-slate-200 shadow-lg backdrop-blur-sm">
              Horizontal Leg (200mm × 120mm)
            </div>
          </Html>

          {gussetEnabled && (
            <Html position={[0.38, 0.42, 0.18]} center distanceFactor={5}>
              <div className="pointer-events-none whitespace-nowrap rounded-lg border border-yellow-400/60 bg-slate-950/90 px-2 py-0.5 text-[10px] font-semibold text-yellow-300 shadow-lg backdrop-blur-sm">
                Triangular Gusset (-60mm Span)
              </div>
            </Html>
          )}
        </>
      )}
    </group>
  )
}

export function BracketSimulator3D(props: BracketSimulator3DProps) {
  const [preset, setPreset] = useState<CameraPreset>('iso')
  const [resetKey, setResetKey] = useState(0)
  const [showLabels, setShowLabels] = useState(true)

  const handlePreset = (next: CameraPreset) => {
    setPreset(next)
    setResetKey((k) => k + 1)
  }

  return (
    <section className="marine-panel flex h-full min-h-[460px] flex-col rounded-2xl p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-teal-300">
            3D Labeled Bracket Simulator
          </h2>
          <p className="text-xs text-slate-400">
            Solid L-Bracket (200 × 150 × 120 mm, t = {props.thicknessMm} mm) · Live Cantilever Deformation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['iso', 'front', 'side', 'top'] as CameraPreset[]).map((cam) => (
            <button
              key={cam}
              type="button"
              onClick={() => handlePreset(cam)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                preset === cam
                  ? 'bg-amber-500/25 text-amber-300 ring-1 ring-amber-400/50'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
              }`}
            >
              <Camera className="h-3 w-3" />
              {cam}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setResetKey((k) => k + 1)}
            title="Reset Camera"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-700/80"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => setShowLabels((s) => !s)}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-teal-300 transition hover:bg-slate-700/80"
          >
            {showLabels ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            Labels
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden rounded-xl border border-teal-500/20 bg-[#07131e]">
        <Canvas shadows dpr={[1, 2]} camera={{ position: CAMERA_POSITIONS.iso, fov: 42 }}>
          <color attach="background" args={['#07131e']} />
          <ambientLight intensity={0.65} />
          <directionalLight position={[4, 6, 4]} intensity={1.35} castShadow />
          <directionalLight position={[-3, 2, -2]} intensity={0.5} color="#38bdf8" />
          <pointLight position={[2, 2.5, 2]} intensity={0.6} color="#f59e0b" />

          <CameraController preset={preset} resetKey={resetKey} />

          <BracketAssembly {...props} showLabels={showLabels} />

          <Grid
            position={[0.8, -0.01, 0]}
            args={[8, 8]}
            cellSize={0.2}
            cellThickness={0.5}
            cellColor="#134e4a"
            sectionSize={1}
            sectionThickness={1}
            sectionColor="#0f766e"
            fadeDistance={9}
          />
          <ContactShadows position={[0.8, -0.005, 0]} opacity={0.45} scale={6} blur={2} />
        </Canvas>

        {/* Top-right Alert Bell HUD when parameters enter real-life danger */}
        {!props.results.isSafe && (
          <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-lg bg-red-600/90 px-3 py-1.5 text-xs font-bold text-white shadow-lg ring-1 ring-red-300/60 animate-alarm-flash">
            <BellRing className="h-4 w-4 animate-bounce" />
            <span>ALERT: DANGER ZONE</span>
          </div>
        )}

        {/* Bottom-left HUD overlay */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-2 text-[11px]">
          <span className="rounded-md bg-slate-950/80 px-2.5 py-1 font-mono text-slate-200 ring-1 ring-slate-700">
            δ = {props.results.deflectionMm.toFixed(3)} mm
          </span>
          <span className="rounded-md bg-slate-950/80 px-2.5 py-1 font-mono text-slate-200 ring-1 ring-slate-700">
            σ_vm = {props.results.vonMisesStressMPa.toFixed(1)} MPa
          </span>
          <span
            className={`rounded-md px-2.5 py-1 font-mono font-semibold ring-1 ${
              props.results.isSafe
                ? 'bg-emerald-950/85 text-emerald-300 ring-emerald-500/50'
                : 'bg-red-950/85 text-red-300 ring-red-500/60'
            }`}
          >
            FoS = {props.results.factorOfSafety.toFixed(2)}
          </span>
        </div>
      </div>
    </section>
  )
}
