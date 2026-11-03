import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Edges, Html } from '@react-three/drei'
import * as THREE from 'three'
import { PARTS, type GpuForm } from '../data/gpus'

type Props = {
  accent?: string
  /** 0 = assembled, 1 = fully exploded (anatomy form only) */
  exploded?: number
  /** auto-rotate speed (rad/s); 0 disables */
  spin?: number
  /** physical package shape */
  form?: GpuForm | 'anatomy'
  /** show drei Html callout labels (anatomy mode) */
  labels?: boolean
  /** anatomy mode: light up one part (a PARTS id) and dim the rest */
  focus?: string | null
}

const DARK = '#0a0a14'
const PCB = '#0e1626'
const METAL = '#2b3242'

export default function GpuModel({ accent = '#00e5ff', exploded = 0, spin = 0.25, form = 'anatomy', labels = false, focus = null }: Props) {
  const c = useMemo(() => new THREE.Color(accent), [accent])
  if (form === 'sxm') return <Spinner spin={spin}><SxmModule accent={accent} c={c} /></Spinner>
  if (form === 'oam') return <Spinner spin={spin}><OamModule accent={accent} c={c} /></Spinner>
  if (form === 'dual') return <Spinner spin={spin}><GpuPackage accent={accent} c={c} dies={2} hbmPerSide={4} scale={1.25} /></Spinner>
  if (form === 'superchip') return <Spinner spin={spin}><Superchip accent={accent} c={c} /></Spinner>
  return <AnatomyModel accent={accent} c={c} exploded={exploded} spin={spin} labels={labels} focus={focus} />
}

/* ---------------------------------------------------------------- shared --- */

function Spinner({ spin, children }: { spin: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (g.current && spin) g.current.rotation.y += dt * spin
  })
  return (
    <group ref={g} rotation={[0.42, 0.5, 0]}>
      {children}
    </group>
  )
}

function Board({ w, d, accent, color = PCB }: { w: number; d: number; accent: string; color?: string }) {
  return (
    <mesh>
      <boxGeometry args={[w, 0.12, d]} />
      <meshStandardMaterial color={color} metalness={0.3} roughness={0.6} />
      <Edges color={accent} threshold={15} />
    </mesh>
  )
}

function Hbm({ pos, accent, c, w = 0.3, h = 0.17 }: { pos: [number, number, number]; accent: string; c: THREE.Color; w?: number; h?: number }) {
  return (
    <mesh position={pos}>
      <boxGeometry args={[w, h, w]} />
      <meshStandardMaterial color={DARK} emissive={c} emissiveIntensity={1.0} metalness={0.6} roughness={0.3} />
      <Edges color={accent} />
    </mesh>
  )
}

/** A GPU die with a glowing circuit grid on top. */
function Die({ accent, c, w = 0.95, d = 1.15, y = 0.16 }: { accent: string; c: THREE.Color; w?: number; d?: number; y?: number }) {
  const nx = Math.max(4, Math.round(w / 0.14))
  const nz = Math.max(4, Math.round(d / 0.14))
  return (
    <group position={[0, y, 0]}>
      <mesh>
        <boxGeometry args={[w, 0.09, d]} />
        <meshStandardMaterial color={'#080a12'} emissive={c} emissiveIntensity={1.6} metalness={0.2} roughness={0.35} />
        <Edges color={'#ffffff'} />
      </mesh>
      {Array.from({ length: nx }).map((_, i) => (
        <mesh key={`x${i}`} position={[-w / 2 + (w / (nx - 1)) * i, 0.05, 0]}>
          <boxGeometry args={[0.008, 0.001, d * 0.94]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      ))}
      {Array.from({ length: nz }).map((_, i) => (
        <mesh key={`z${i}`} position={[0, 0.05, -d / 2 + (d / (nz - 1)) * i]}>
          <boxGeometry args={[w * 0.94, 0.001, 0.008]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function GoldBar({ pos, w, d = 0.2 }: { pos: [number, number, number]; w: number; d?: number }) {
  return (
    <mesh position={pos}>
      <boxGeometry args={[w, 0.05, d]} />
      <meshStandardMaterial color={'#d9a441'} metalness={1} roughness={0.3} emissive={'#3a2a00'} />
    </mesh>
  )
}

function Caps({ accent }: { accent: string }) {
  void accent
  const caps = useMemo<[number, number][]>(() => {
    const seeds = [0.13, 0.41, 0.62, 0.78, 0.27, 0.55, 0.9, 0.07, 0.34, 0.71, 0.48, 0.85]
    const out: [number, number][] = []
    seeds.forEach((s, i) => {
      const x = (s - 0.5) * 2.5
      const z = (((s * 9.7 + i) % 1) - 0.5) * 2.0
      if (Math.abs(x) > 1.15 || Math.abs(z) > 0.85) out.push([x, z])
    })
    return out
  }, [])
  return (
    <>
      {caps.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.12, z]}>
          <cylinderGeometry args={[0.055, 0.055, 0.11, 8]} />
          <meshStandardMaterial color={'#222633'} metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
    </>
  )
}

/* -------------------------------------------------------------- SXM module -- */
// Bare package look: one rectangular die in the centre, HBM stacks flanking it,
// a gold mezzanine connector along one edge. (NVIDIA A100 / H100 / H200)
function SxmModule({ accent, c }: { accent: string; c: THREE.Color }) {
  return (
    <group>
      <Board w={2.8} d={2.4} accent={accent} />
      <mesh position={[0, 0.062, -1.02]}>
        <boxGeometry args={[2.8, 0.002, 0.05]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      {/* interposer */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[2.05, 0.06, 1.7]} />
        <meshStandardMaterial color={'#1c2336'} metalness={0.5} roughness={0.4} />
        <Edges color={accent} />
      </mesh>
      <Die accent={accent} c={c} w={0.92} d={1.2} />
      {/* 6 HBM stacks, 3 per side */}
      {[-0.5, 0, 0.5].map((z) => (
        <Hbm key={`l${z}`} pos={[-0.82, 0.18, z]} accent={accent} c={c} />
      ))}
      {[-0.5, 0, 0.5].map((z) => (
        <Hbm key={`r${z}`} pos={[0.82, 0.18, z]} accent={accent} c={c} />
      ))}
      <GoldBar pos={[0, 0.06, 1.12]} w={2.3} d={0.22} />
      <Caps accent={accent} />
    </group>
  )
}

/* -------------------------------------------------------------- OAM module -- */
// Chiplet look: a grid of small dies on the package + 8 HBM stacks. (AMD MI300X)
function OamModule({ accent, c }: { accent: string; c: THREE.Color }) {
  const chiplets: [number, number][] = []
  for (let cx = 0; cx < 2; cx++) for (let cz = 0; cz < 4; cz++) chiplets.push([(cx - 0.5) * 0.56, (cz - 1.5) * 0.4])
  return (
    <group>
      <Board w={2.9} d={2.6} accent={accent} />
      {/* package base under the chiplets */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[1.5, 0.06, 1.9]} />
        <meshStandardMaterial color={'#10131d'} emissive={c} emissiveIntensity={0.25} metalness={0.5} roughness={0.4} />
        <Edges color={accent} />
      </mesh>
      {/* 8 compute chiplets in a 2×4 grid */}
      {chiplets.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.17, z]}>
          <boxGeometry args={[0.5, 0.07, 0.34]} />
          <meshStandardMaterial color={'#080a12'} emissive={c} emissiveIntensity={1.5} metalness={0.3} roughness={0.35} />
          <Edges color={'#ffffff'} />
        </mesh>
      ))}
      {/* 8 HBM stacks, 4 per side */}
      {[-0.66, -0.22, 0.22, 0.66].map((z) => (
        <Hbm key={`l${z}`} pos={[-0.98, 0.18, z]} accent={accent} c={c} w={0.32} />
      ))}
      {[-0.66, -0.22, 0.22, 0.66].map((z) => (
        <Hbm key={`r${z}`} pos={[0.98, 0.18, z]} accent={accent} c={c} w={0.32} />
      ))}
      <GoldBar pos={[0, 0.06, 1.2]} w={2.4} d={0.22} />
      <Caps accent={accent} />
    </group>
  )
}

/* ------------------------------------------------------------ GPU package --- */
// A single GPU package: one or two dies with HBM flanking — used in superchips.
function GpuPackage({ accent, c, dies = 2, hbmPerSide = 4, scale = 1 }: { accent: string; c: THREE.Color; dies?: number; hbmPerSide?: number; scale?: number }) {
  const dieX = dies === 2 ? [-0.33, 0.33] : [0]
  const zs = Array.from({ length: hbmPerSide }, (_, i) => (i - (hbmPerSide - 1) / 2) * 0.42)
  return (
    <group scale={scale}>
      {dies === 1 && scale === 1 ? null : <Board w={2.6} d={1.9} accent={accent} />}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[1.55, 0.06, 1.5]} />
        <meshStandardMaterial color={'#1c2336'} metalness={0.5} roughness={0.4} />
        <Edges color={accent} />
      </mesh>
      {dieX.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Die accent={accent} c={c} w={0.52} d={1.15} />
        </group>
      ))}
      {zs.map((z) => (
        <Hbm key={`l${z}`} pos={[-0.78, 0.18, z]} accent={accent} c={c} w={0.26} />
      ))}
      {zs.map((z) => (
        <Hbm key={`r${z}`} pos={[0.78, 0.18, z]} accent={accent} c={c} w={0.26} />
      ))}
    </group>
  )
}

/* -------------------------------------------------------------- superchip --- */
// Elongated board: an Arm CPU + two dual-die GPUs linked by NVLink. (GB200 / Vera Rubin)
function Superchip({ accent, c }: { accent: string; c: THREE.Color }) {
  return (
    <group>
      <Board w={4.6} d={1.9} accent={accent} />
      {/* CPU (Grace / Vera) — cool metallic, distinct from the GPUs */}
      <group position={[-1.55, 0, 0]}>
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[1.05, 0.16, 1.15]} />
          <meshStandardMaterial color={METAL} metalness={0.85} roughness={0.3} emissive={'#16243a'} emissiveIntensity={0.5} />
          <Edges color={'#9fc7ff'} />
        </mesh>
        {[-0.3, 0, 0.3].map((x) => (
          <mesh key={x} position={[x, 0.245, 0]}>
            <boxGeometry args={[0.18, 0.005, 0.9]} />
            <meshBasicMaterial color={'#9fc7ff'} toneMapped={false} />
          </mesh>
        ))}
      </group>
      {/* two GPU packages */}
      <group position={[0.1, 0, 0]} scale={0.62}>
        <GpuPackage accent={accent} c={c} dies={2} hbmPerSide={3} />
      </group>
      <group position={[1.65, 0, 0]} scale={0.62}>
        <GpuPackage accent={accent} c={c} dies={2} hbmPerSide={3} />
      </group>
      {/* NVLink bridges */}
      <GoldBar pos={[-0.75, 0.16, 0]} w={0.5} d={0.5} />
      <GoldBar pos={[0.85, 0.16, 0]} w={0.5} d={0.5} />
      <Caps accent={accent} />
    </group>
  )
}

/* --------------------------------------------------------- anatomy (teardown) */
const HBM_POS: [number, number][] = [
  [-0.95, -0.55],
  [-0.95, 0],
  [-0.95, 0.55],
  [0.95, -0.55],
  [0.95, 0],
  [0.95, 0.55],
  [-0.35, 0.95],
  [0.35, 0.95],
]

// where each part's label sits, in the model's frame
const LABEL_POS: Record<string, [number, number, number]> = {
  die: [0, 1.25, 0],
  tensor: [1.4, 0.55, 0],
  hbm: [-1.7, 0.55, 0],
  interposer: [0, -0.35, 1.3],
  nvlink: [0, 0.5, -1.7],
  power: [1.6, 2.4, 0],
}

type Look = { mat: THREE.Material & { opacity: number }; part: string; emissive?: number; heatsink: boolean }

function AnatomyModel({
  accent,
  c,
  exploded,
  spin,
  labels,
  focus,
}: {
  accent: string
  c: THREE.Color
  exploded: number
  spin: number
  labels: boolean
  focus: string | null
}) {
  const group = useRef<THREE.Group>(null)
  const die = useRef<THREE.Group>(null)
  const hbm = useRef<THREE.Group>(null)
  const heatsink = useRef<THREE.Group>(null)
  const e = useRef(exploded)
  // every material, tagged with the part it belongs to (the nearest "part:" group above it)
  const looks = useRef<Look[] | null>(null)
  const dim = useRef<Record<string, number>>({})

  const caps = useMemo(() => {
    const out: [number, number][] = []
    const seeds = [0.13, 0.41, 0.62, 0.78, 0.27, 0.55, 0.9, 0.07, 0.34, 0.71]
    seeds.forEach((s, i) => {
      const x = (s - 0.5) * 2.6
      const z = (((s * 9.7 + i) % 1) - 0.5) * 1.7
      if (Math.abs(x) > 1.4 || Math.abs(z) > 0.7) out.push([x, z])
    })
    return out
  }, [])

  useFrame((_, dt) => {
    e.current += (exploded - e.current) * Math.min(1, dt * 4)
    const x = e.current
    if (group.current && spin) group.current.rotation.y += dt * spin
    if (die.current) die.current.position.y = 0.16 + x * 0.9
    if (hbm.current) hbm.current.scale.setScalar(1 + x * 0.45)
    if (heatsink.current) {
      heatsink.current.position.y = 0.5 + x * 1.9
      heatsink.current.visible = x > 0.02
    }

    if (!looks.current && group.current) {
      const out: Look[] = []
      group.current.traverse((o) => {
        const mat = (o as THREE.Mesh).material as Look['mat'] | undefined
        if (!mat) return
        let p: THREE.Object3D | null = o
        while (p && !p.name.startsWith('part:')) p = p.parent
        if (!p) return
        const em = (mat as unknown as THREE.MeshStandardMaterial).emissiveIntensity
        out.push({ mat, part: p.name.slice(5), emissive: em, heatsink: !!heatsink.current && isInside(o, heatsink.current) })
      })
      looks.current = out
    }
    // the picked part stays lit and glows a little brighter; the rest fade back
    const k = Math.min(1, dt * 5)
    for (const part of Object.keys(LABEL_POS)) {
      const d = dim.current[part] ?? 1
      dim.current[part] = d + ((!focus || focus === part ? 1 : 0.12) - d) * k
    }
    for (const l of looks.current ?? []) {
      // the heatsink also fades in as the package comes apart
      l.mat.opacity = (l.heatsink ? Math.min(1, x * 1.4) : 1) * (dim.current[l.part] ?? 1)
      const see = l.heatsink || l.mat.opacity < 0.99
      if (l.mat.transparent !== see) {
        l.mat.transparent = see
        l.mat.depthWrite = !see
        l.mat.needsUpdate = true
      }
      if (l.emissive !== undefined)
        (l.mat as unknown as THREE.MeshStandardMaterial).emissiveIntensity = l.emissive * (focus === l.part ? 1.6 : 1)
    }
  })

  return (
    <group ref={group} rotation={[0.32, 0.5, 0]}>
      <group name="part:interposer">
        <mesh>
          <boxGeometry args={[3.3, 0.12, 2.3]} />
          <meshStandardMaterial color={'#10203a'} emissive={c} emissiveIntensity={0.12} metalness={0.3} roughness={0.55} />
          <Edges color={accent} threshold={15} />
        </mesh>
        <mesh position={[0, 0.062, -0.95]}>
          <boxGeometry args={[3.3, 0.002, 0.06]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.11, 0]}>
          <boxGeometry args={[1.7, 0.06, 1.7]} />
          <meshStandardMaterial color={'#1c2336'} metalness={0.5} roughness={0.4} />
          <Edges color={accent} />
        </mesh>
      </group>
      <group name="part:nvlink">
        <group position={[0, 0.02, 1.18]}>
          {Array.from({ length: 22 }).map((_, i) => (
            <mesh key={i} position={[-1.5 + i * 0.143, 0.04, 0]}>
              <boxGeometry args={[0.1, 0.02, 0.18]} />
              <meshStandardMaterial color={'#d9a441'} metalness={1} roughness={0.3} emissive={'#3a2a00'} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, 0.16, -1.0]}>
          <boxGeometry args={[1.3, 0.1, 0.16]} />
          <meshStandardMaterial color={'#d9a441'} metalness={1} roughness={0.25} emissive={'#3a2a00'} />
        </mesh>
      </group>
      <group ref={hbm} name="part:hbm">
        {HBM_POS.map(([x, z], i) => (
          <mesh key={i} position={[x * 0.62, 0.2, z * 0.62]}>
            <boxGeometry args={[0.3, 0.18, 0.3]} />
            <meshStandardMaterial color={DARK} emissive={c} emissiveIntensity={1.1} metalness={0.6} roughness={0.3} />
            <Edges color={accent} />
          </mesh>
        ))}
      </group>
      <group ref={die}>
        <mesh name="part:die">
          <boxGeometry args={[0.95, 0.08, 0.95]} />
          <meshStandardMaterial color={'#080a12'} emissive={c} emissiveIntensity={1.7} metalness={0.2} roughness={0.35} />
          <Edges color={'#ffffff'} />
        </mesh>
        <group name="part:tensor">
          {Array.from({ length: 7 }).map((_, i) => (
            <mesh key={`gx${i}`} position={[-0.4 + i * 0.133, 0.045, 0]}>
              <boxGeometry args={[0.01, 0.001, 0.9]} />
              <meshBasicMaterial color={accent} toneMapped={false} />
            </mesh>
          ))}
          {Array.from({ length: 7 }).map((_, i) => (
            <mesh key={`gz${i}`} position={[0, 0.045, -0.4 + i * 0.133]}>
              <boxGeometry args={[0.9, 0.001, 0.01]} />
              <meshBasicMaterial color={accent} toneMapped={false} />
            </mesh>
          ))}
        </group>
      </group>
      <group name="part:power">
        {caps.map(([x, z], i) => (
          <mesh key={i} position={[x, 0.12, z]}>
            <cylinderGeometry args={[0.06, 0.06, 0.12, 8]} />
            <meshStandardMaterial color={'#222633'} metalness={0.7} roughness={0.4} />
          </mesh>
        ))}
        <group ref={heatsink} visible={false}>
          {Array.from({ length: 11 }).map((_, i) => (
            <mesh key={i} position={[-1.3 + i * 0.26, 0, 0]}>
              <boxGeometry args={[0.06, 0.5, 1.9]} />
              <meshStandardMaterial color={'#1a2030'} transparent opacity={0} emissive={c} emissiveIntensity={0.25} metalness={0.8} roughness={0.3} />
              <Edges color={accent} />
            </mesh>
          ))}
        </group>
      </group>
      {focus && LABEL_POS[focus] && <PartLabel part={focus} pos={LABEL_POS[focus]} accent={accent} size={4} />}
      {labels && (
        <>
          <PartLabel part="die" pos={[0, 1.25, 0]} accent={accent} />
          <PartLabel part="tensor" pos={[1.4, 0.55, 0]} accent={accent} />
          <PartLabel part="hbm" pos={[-1.7, 0.55, 0]} accent={accent} />
          <PartLabel part="interposer" pos={[0, -0.35, 1.3]} accent={accent} />
          <PartLabel part="nvlink" pos={[0, 0.5, -1.7]} accent={accent} />
          <PartLabel part="power" pos={[1.6, 2.4, 0]} accent={accent} />
        </>
      )}
    </group>
  )
}

function isInside(o: THREE.Object3D, root: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === root) return true
  return false
}

function PartLabel({ part, pos, accent, size = 9 }: { part: string; pos: [number, number, number]; accent: string; size?: number }) {
  const data = PARTS.find((p) => p.id === part)
  if (!data) return null
  return (
    <Html position={pos} center distanceFactor={size} zIndexRange={[20, 0]} occlude={false} wrapperClass="scene-label">
      <div className="part-label" style={{ ['--c' as string]: accent }}>
        <span className="part-label__dot" />
        <span className="part-label__name">{data.name}</span>
      </div>
    </Html>
  )
}
