import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, Grid, Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { Camera, Eye, EyeOff, RotateCcw } from 'lucide-react'
import { BRACKET_GEOMETRY, MATERIALS } from '../analytical'
import type { CameraPreset, MaterialId, StructuralResults } from '../types'

interface Bracket3DViewerProps {
  loadN: number
  thicknessMm: number
  material: MaterialId
  gussetEnabled: boolean
  results: StructuralResults
}

const SCALE = 0.01 // 100 mm = 1.0 Three.js unit

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  iso: { pos: [2.7, 1.75, 2.7], target: [0.95, -0.35, 0], label: 'Isometric' },
  front: { pos: [1.0, 0.25, 3.4], target: [1.0, -0.35, 0], label: 'Side Elevation' },
  side: { pos: [3.6, 0.3, 0.0], target: [0.8, -0.35, 0], label: 'Front View' },
  top: { pos: [1.0, 3.5, 0.01], target: [1.0, -0.2, 0], label: 'Top Plan' },
}

/**
 * Generates a segmented L-bracket mesh whose horizontal cantilever leg
 * physically bends downward according to Euler-Bernoulli cantilever beam theory.
 */
function DeformableLBracket({
  thicknessMm,
  material,
  gussetEnabled,
  deflectionMm,
  isSafe,
}: {
  thicknessMm: number
  material: MaterialId
  gussetEnabled: boolean
  deflectionMm: number
  isSafe: boolean
}) {
  const matSpec = MATERIALS[material]

  // Dimensions in Three.js units
  const L = BRACKET_GEOMETRY.horizontalLengthMm * SCALE // 2.0
  const H = BRACKET_GEOMETRY.verticalHeightMm * SCALE // 1.5
  const W = BRACKET_GEOMETRY.widthMm * SCALE // 1.2
  const t = thicknessMm * SCALE // 0.05 to 0.20

  // Visual deflection exaggeration so mm-scale bending is clearly visible in 3D
  const visualTipDeflection = Math.min(deflectionMm * SCALE * 12, 0.45)

  // Segmented horizontal leg geometry that bends along +X
  const horizontalGeo = useMemo(() => {
    const segX = 28
    const geo = new THREE.BoxGeometry(L, t, W, segX, 2, 2)
    // Shift so x runs from 0 to L, y runs from -t to 0
    geo.translate(L / 2, -t / 2, 0)

    const pos = geo.attributes.position
    const startX = gussetEnabled ? BRACKET_GEOMETRY.gussetSpanReductionMm * SCALE : t
    const effSpan = Math.max(0.2, L - startX)

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      if (x > startX) {
        const u = Math.min(1, (x - startX) / effSpan)
        // Cantilever shape function: (3*u^2 - u^3) / 2
        const bend = visualTipDeflection * ((3 * u * u - u * u * u) / 2)
        pos.setY(i, y - bend)
      }
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    return geo
  }, [L, t, W, gussetEnabled, visualTipDeflection])

  // Gusset geometry (triangular rib under the L-junction)
  const gussetGeo = useMemo(() => {
    const leg = BRACKET_GEOMETRY.gussetSpanReductionMm * SCALE // 0.6
    const shape = new THREE.Shape()
    shape.moveTo(t, -t)
    shape.lineTo(t + leg, -t)
    shape.lineTo(t, -t - leg)
    shape.closePath()

    const extrudeSettings = {
      depth: t,
      bevelEnabled: false,
    }
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings)
    geo.translate(0, 0, -t / 2)
    return geo
  }, [t])

  // Subtle stress tint when unsafe
  const bracketColor = isSafe ? matSpec.colorHex : '#b45309'

  return (
    <group>
      {/* Vertical Leg (Fixed against Bulkhead) */}
      <mesh position={[t / 2, -H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[t, H, W]} />
        <meshStandardMaterial
          color={matSpec.colorHex}
          metalness={0.72}
          roughness={0.32}
        />
      </mesh>

      {/* Horizontal Leg (Deformable Cantilever Top Plate) */}
      <mesh geometry={horizontalGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color={bracketColor}
          metalness={0.68}
          roughness={0.34}
        />
      </mesh>

      {/* Optional Gusset Reinforcement */}
      {gussetEnabled && (
        <mesh geometry={gussetGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color="#0ea5e9"
            metalness={0.55}
            roughness={0.35}
          />
        </mesh>
      )}
    </group>
  )
}

/**
 * Stylized Sea-Chest Cross-Over Valve, Handwheel, Pipe Stub & 50x120mm Brass Load Patch
 */
function ValveAssembly({
  loadN,
  deflectionMm,
  showLabels,
}: {
  loadN: number
  deflectionMm: number
  showLabels: boolean
}) {
  const L = BRACKET_GEOMETRY.horizontalLengthMm * SCALE // 2.0
  const W = BRACKET_GEOMETRY.widthMm * SCALE // 1.2
  const patchLen = BRACKET_GEOMETRY.loadPatchLengthMm * SCALE // 0.5
  const patchX = L - patchLen / 2 // 1.75

  const visualTipDeflection = Math.min(deflectionMm * SCALE * 12, 0.45)
  // Slight rotation angle matching cantilever slope at tip
  const tipSlopeRad = Math.atan(visualTipDeflection * 0.75)

  return (
    <group position={[patchX, -visualTipDeflection, 0]} rotation={[0, 0, -tipSlopeRad]}>
      {/* Brass-tinted 50x120mm Load Patch */}
      <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[patchLen, 0.024, W]} />
        <meshStandardMaterial
          color="#d97706"
          metalness={0.78}
          roughness={0.25}
          emissive="#92400e"
          emissiveIntensity={0.25}
        />
      </mesh>

      {/* Valve Body Flange & Horizontal Pipe */}
      <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.85, 24]} />
        <meshStandardMaterial color="#b45309" metalness={0.82} roughness={0.28} />
      </mesh>

      {/* Pipe End Flanges */}
      <mesh position={[0, 0.14, 0.43]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.05, 24]} />
        <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.14, -0.43]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.05, 24]} />
        <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Valve Bonnet / Stem */}
      <mesh position={[0, 0.34, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.11, 0.32, 20]} />
        <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.52, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.026, 0.16, 16]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Brass Valve Handwheel */}
      <group position={[0, 0.6, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.22, 0.026, 14, 32]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.88} roughness={0.2} />
        </mesh>
        {/* Handwheel Spokes */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.42, 10]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.42, 10]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* Downward Force Vector Arrow */}
      <group position={[0, 0.92, 0]}>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.26, 12]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[0, -0.06, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.065, 0.14, 16]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.45} />
        </mesh>
      </group>

      {/* Floating Labels */}
      {showLabels && (
        <>
          <Html position={[0, 0.96, 0]} center distanceFactor={5}>
            <div className="pointer-events-none whitespace-nowrap rounded-md border border-amber-400/60 bg-slate-950/90 px-2.5 py-1 text-[11px] font-semibold text-amber-300 shadow-lg backdrop-blur">
              Sea-Chest Cross-Over Valve ({loadN.toLocaleString()} N)
            </div>
          </Html>
          <Html position={[0, 0.02, 0.72]} center distanceFactor={5}>
            <div className="pointer-events-none whitespace-nowrap rounded-md border border-amber-500/50 bg-slate-950/85 px-2 py-0.5 text-[10px] font-medium text-amber-200 shadow">
              Load Patch 50x120mm
            </div>
          </Html>
        </>
      )}
    </group>
  )
}

function BulkheadWall({ showLabels }: { showLabels: boolean }) {
  const H = BRACKET_GEOMETRY.verticalHeightMm * SCALE // 1.5
  return (
    <group>
      {/* Engine Room Bulkhead Plate */}
      <mesh position={[-0.08, -H / 2, 0]} receiveShadow>
        <boxGeometry args={[0.16, 2.2, 2.0]} />
        <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.65} />
      </mesh>
      {/* Mounting Bolts */}
      {[
        [-0.35, -0.35],
        [-0.35, 0.35],
        [-1.15, -0.35],
        [-1.15, 0.35],
      ].map(([y, z], idx) => (
        <mesh key={idx} position={[0.02, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.08, 6]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
      {showLabels && (
        <Html position={[-0.08, 0.42, -0.45]} center distanceFactor={5}>
          <div className="pointer-events-none whitespace-nowrap rounded-md border border-cyan-400/50 bg-slate-950/90 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 shadow-lg backdrop-blur">
            Fixed Rear Face (Bulkhead)
          </div>
        </Html>
      )}
    </group>
  )
}

function CameraController({ preset }: { preset: CameraPreset }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const { camera } = useThree()

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset]
    camera.position.set(...cfg.pos)
    if (controlsRef.current) {
      controlsRef.current.target.set(...cfg.target)
      controlsRef.current.update()
    }
  }, [preset, camera])

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.5}
      maxDistance={7}
    />
  )
}

export const Bracket3DViewer: React.FC<Bracket3DViewerProps> = ({
  loadN,
  thicknessMm,
  material,
  gussetEnabled,
  results,
}) => {
  const [preset, setPreset] = useState<CameraPreset>('iso')
  const [showLabels, setShowLabels] = useState(true)

  return (
    <div className="marine-panel relative flex h-full min-h-[460px] flex-col overflow-hidden rounded-2xl">
      {/* Top Overlay Toolbar */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/15 bg-slate-950/45 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-amber-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-cyan-100">
            3D Labeled Bracket Simulator
          </span>
          <span className="hidden rounded bg-cyan-950/80 px-2 py-0.5 text-[10px] font-mono text-cyan-300 sm:inline-block">
            200 × 150 × 120 mm | t = {thicknessMm} mm
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                preset === key
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
              }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className="ml-1 inline-flex items-center gap-1 rounded-md border border-cyan-500/25 bg-slate-800/80 px-2 py-1 text-[11px] font-medium text-cyan-200 hover:bg-slate-700/80"
            title="Toggle 3D floating labels"
          >
            {showLabels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            Labels
          </button>
          <button
            type="button"
            onClick={() => setPreset('iso')}
            className="inline-flex items-center gap-1 rounded-md bg-slate-800/80 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-700/80"
            title="Reset camera"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="relative flex-1 min-h-[380px]">
        <Canvas shadows camera={{ position: CAMERA_PRESETS.iso.pos, fov: 42 }}>
          <color attach="background" args={['#081421']} />
          <fog attach="fog" args={['#081421', 6, 14]} />

          <ambientLight intensity={0.6} />
          <directionalLight
            position={[4, 6, 4]}
            intensity={1.5}
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />
          <pointLight position={[-2, 2, -2]} intensity={0.6} color="#38bdf8" />

          <group position={[-0.35, 0.3, 0]}>
            <BulkheadWall showLabels={showLabels} />
            <DeformableLBracket
              thicknessMm={thicknessMm}
              material={material}
              gussetEnabled={gussetEnabled}
              deflectionMm={results.deflectionMm}
              isSafe={results.isSafe}
            />
            <ValveAssembly
              loadN={loadN}
              deflectionMm={results.deflectionMm}
              showLabels={showLabels}
            />
          </group>

          <ContactShadows
            position={[0.6, -1.25, 0]}
            opacity={0.45}
            scale={7}
            blur={2.2}
            far={3}
          />
          <Grid
            position={[0.6, -1.26, 0]}
            args={[10, 10]}
            cellSize={0.25}
            cellThickness={0.5}
            cellColor="#164e63"
            sectionSize={1}
            sectionThickness={1}
            sectionColor="#0e7490"
            fadeDistance={8}
            infiniteGrid
          />
          <CameraController preset={preset} />
        </Canvas>

        {/* Bottom HUD Overlay */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="rounded-lg border border-cyan-500/20 bg-slate-950/80 px-3 py-1.5 font-mono text-slate-200 backdrop-blur">
            Tip Deflection δ:{' '}
            <span className={results.deflectionMm > 1.0 ? 'font-bold text-red-400' : 'font-bold text-emerald-400'}>
              {results.deflectionMm.toFixed(3)} mm
            </span>{' '}
            <span className="text-slate-400">(12× visual scale)</span>
          </div>
          <div className="rounded-lg border border-cyan-500/20 bg-slate-950/80 px-3 py-1.5 text-slate-300 backdrop-blur">
            Drag to orbit • Scroll to zoom • Right-drag to pan
          </div>
        </div>
      </div>
    </div>
  )
}
