import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { rackAt, RACK_PEAK, type RackPart } from '../data/rack'

// A GB200 NVL72 rack in the site's neon style. Slot order follows NVIDIA's DGX
// rack: power at the top and bottom, 10 compute trays, 9 NVLink switch trays,
// 8 more compute trays. The back carries the copper NVLink spine, the coolant
// manifolds and the DC bus bar.

type Props = {
  /** which layer to light up; the rest dim */
  focus: RackPart
  /** 0 = racked, 1 = trays slid out (one fully, to show what's inside) */
  slide: number
  /** 0 = idle, 1 = full load; the slider's value */
  load: number
  /** the load the rack is showing right now, eased toward `load`; the readouts read it too */
  live: MutableRefObject<number>
  /** false for prefers-reduced-motion: no flowing pulses */
  motion: boolean
}

type Slot = 'net' | 'pwr' | 'cmp' | 'sw' | 'gap'
const SLOTS: Slot[] = [
  'net', 'pwr', 'pwr', 'pwr', 'gap',
  ...Array<Slot>(10).fill('cmp'),
  ...Array<Slot>(9).fill('sw'),
  ...Array<Slot>(8).fill('cmp'),
  'gap', 'pwr', 'pwr', 'pwr',
]

const U = 0.085
const H = SLOTS.length * U
const W = 1.3 // tray width
const D = 1.5 // tray depth
const BACK = -D / 2 - 0.03 // where the spine, manifolds and bus bar hang
const yOf = (i: number) => H / 2 - U / 2 - i * U
// the tray pulled all the way out: third from the top of the upper compute stack
const FEATURED = 7

const C = {
  gpu: '#00e5ff',
  cpu: '#9fc7ff',
  nvlink: '#a855ff',
  cold: '#4d9bff',
  warm: '#ff2d9b',
  power: '#ff7a00',
}

type Cat = 'compute' | 'nvlink' | 'cooling' | 'power'
const COLD = new THREE.Color(C.cold)
const WARM = new THREE.Color(C.warm)

/** One set of materials per layer, so dimming a layer is a few opacity writes per frame. */
function useMaterials() {
  return useMemo(() => {
    const solid = (color: string, emissive: string, ei: number, metal = 0.5, rough = 0.4) =>
      new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, metalness: metal, roughness: rough })
    const glow = (color: string) => new THREE.MeshBasicMaterial({ color, toneMapped: false })
    const line = (color: string, opacity: number) =>
      new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })
    const m = {
      compute: {
        plate: solid('#0e1626', C.gpu, 0.08, 0.3, 0.6),
        bezel: solid('#0b0f1c', C.gpu, 0.18),
        led: glow(C.gpu),
        edge: line(C.gpu, 0.55),
        gpu: solid('#080a12', C.gpu, 1.5, 0.2, 0.35),
        cpu: solid('#2b3242', '#16243a', 0.6, 0.85, 0.3),
      },
      nvlink: {
        plate: solid('#120c22', C.nvlink, 0.1, 0.3, 0.6),
        bezel: solid('#120c22', C.nvlink, 0.3),
        chip: solid('#0a0614', C.nvlink, 1.6, 0.2, 0.35),
        handle: solid('#d9a441', '#3a2a00', 1, 1, 0.3),
        edge: line(C.nvlink, 0.7),
        cable: line(C.nvlink, 0.5),
      },
      cooling: {
        cold: solid('#0c1a33', C.cold, 0.9, 0.6, 0.3),
        warm: solid('#2a0c1c', C.warm, 0.9, 0.6, 0.3),
        coldHose: line(C.cold, 0.5),
        warmHose: line(C.warm, 0.5),
      },
      power: {
        shelf: solid('#141018', C.power, 0.12, 0.6, 0.4),
        strip: glow(C.power),
        edge: line(C.power, 0.6),
        bar: solid('#b8742a', C.power, 0.5, 1, 0.3),
      },
      frame: {
        post: solid('#1a2030', '#000000', 0, 0.8, 0.35),
        side: solid('#0a0c16', '#1a1040', 0.25, 0.6, 0.5),
        edge: new THREE.LineBasicMaterial({ color: '#5a6b92', transparent: true, opacity: 0.8 }),
      },
    }
    return m
  }, [])
}

/** every tray of a kind is the same shape, so they share geometry */
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const G = {
  plate: box(W, 0.012, D),
  bezel: box(W, U * 0.8, 0.04),
  led: box(0.5, 0.008, 0.004),
  gpu: box(0.24, 0.035, 0.3),
  cpu: box(0.3, 0.035, 0.24),
  chip: box(0.3, 0.035, 0.3),
  handle: box(0.08, U * 0.5, 0.02),
  shelf: box(W, U * 0.82, D),
  strip: box(W * 0.7, 0.006, 0.004),
  post: box(0.05, H + 0.12, 0.05),
  side: box(0.02, H + 0.1, 1.62),
  lid: box(1.5, 0.04, 1.7),
  bar: box(0.07, H * 0.94, 0.025),
  pipe: new THREE.CylinderGeometry(0.035, 0.035, H, 12),
}
const E = {
  bezel: new THREE.EdgesGeometry(G.bezel),
  shelf: new THREE.EdgesGeometry(G.shelf),
  frame: new THREE.EdgesGeometry(box(1.5, H + 0.16, 1.7)),
}

/** soft round sprite for the flowing points */
function useDot() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 32
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(0.4, 'rgba(255,255,255,0.6)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
    return new THREE.CanvasTexture(c)
  }, [])
}

/* ------------------------------------------------------------------ trays --- */

type Mats = ReturnType<typeof useMaterials>

function ComputeTray({ m, labels }: { m: Mats; labels: boolean }) {
  return (
    <>
      <mesh position={[0, -U * 0.38, 0]} geometry={G.plate} material={m.compute.plate} />
      <mesh position={[0, 0, D / 2]} geometry={G.bezel} material={m.compute.bezel} />
      <lineSegments position={[0, 0, D / 2]} geometry={E.bezel} material={m.compute.edge} />
      <mesh position={[-0.3, 0, D / 2 + 0.021]} geometry={G.led} material={m.compute.led} />
      {[-0.48, -0.16, 0.16, 0.48].map((x) => (
        <mesh key={x} position={[x, -U * 0.25, 0.3]} geometry={G.gpu} material={m.compute.gpu} />
      ))}
      {[-0.32, 0.32].map((x) => (
        <mesh key={x} position={[x, -U * 0.25, -0.22]} geometry={G.cpu} material={m.compute.cpu} />
      ))}
      {labels && (
        <>
          <Label text="4 × Blackwell GPU" color={C.gpu} pos={[0.38, 0.05, 0.5]} />
          <Label text="2 × Grace CPU" color={C.cpu} pos={[-0.38, 0.16, -0.32]} />
        </>
      )}
    </>
  )
}

function SwitchTray({ m }: { m: Mats }) {
  return (
    <>
      <mesh position={[0, -U * 0.38, 0]} geometry={G.plate} material={m.nvlink.plate} />
      <mesh position={[0, 0, D / 2]} geometry={G.bezel} material={m.nvlink.bezel} />
      <lineSegments position={[0, 0, D / 2]} geometry={E.bezel} material={m.nvlink.edge} />
      {[-0.56, 0.56].map((x) => (
        <mesh key={x} position={[x, 0, D / 2 + 0.03]} geometry={G.handle} material={m.nvlink.handle} />
      ))}
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position={[x, -U * 0.25, 0]} geometry={G.chip} material={m.nvlink.chip} />
      ))}
    </>
  )
}

/** a power shelf, or with net set the management switch at the very top */
function Shelf({ m, net }: { m: Mats; net?: boolean }) {
  return (
    <>
      <mesh geometry={G.shelf} material={net ? m.frame.post : m.power.shelf} />
      <lineSegments geometry={E.shelf} material={net ? m.frame.edge : m.power.edge} />
      {!net && <mesh position={[0, 0, D / 2 + 0.002]} geometry={G.strip} material={m.power.strip} />}
    </>
  )
}

function Label({ text, color, pos }: { text: string; color: string; pos: [number, number, number] }) {
  return (
    <Html position={pos} center distanceFactor={4} zIndexRange={[20, 0]} occlude={false} wrapperClass="rack-label">
      <div className="part-label" style={{ ['--c' as string]: color }}>
        <span className="part-label__dot" />
        <span className="part-label__name">{text}</span>
      </div>
    </Html>
  )
}

/* --------------------------------------------------------------- the back --- */

/** every compute tray to every switch tray, bowed out behind the rack like a cable bundle */
function useSpine() {
  return useMemo(() => {
    const cmp = SLOTS.map((s, i) => (s === 'cmp' ? i : -1)).filter((i) => i >= 0)
    const sw = SLOTS.map((s, i) => (s === 'sw' ? i : -1)).filter((i) => i >= 0)
    const cols = [-0.45, -0.15, 0.15, 0.45]
    const curves: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = []
    cmp.forEach((a, ia) =>
      sw.forEach((b, ib) => {
        const x = cols[(ia + ib) % 4] + (((ia * 7 + ib * 3) % 5) - 2) * 0.018
        const ya = yOf(a)
        const yb = yOf(b)
        curves.push([
          new THREE.Vector3(x, ya, BACK),
          new THREE.Vector3(x, (ya + yb) / 2, BACK - 0.08 - 0.42 * (Math.abs(ya - yb) / H)),
          new THREE.Vector3(x, yb, BACK),
        ])
      }),
    )
    const SEG = 10
    const pts = new Float32Array(curves.length * SEG * 6)
    const p = new THREE.Vector3()
    const q = new THREE.Vector3()
    let k = 0
    for (const [a, b, c] of curves) {
      for (let s = 0; s < SEG; s++) {
        bez(a, b, c, s / SEG, p)
        bez(a, b, c, (s + 1) / SEG, q)
        pts.set([p.x, p.y, p.z, q.x, q.y, q.z], k)
        k += 6
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3))
    return { curves, geo }
  }, [])
}

function bez(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, t: number, out: THREE.Vector3) {
  const u = 1 - t
  return out.set(
    u * u * a.x + 2 * u * t * b.x + t * t * c.x,
    u * u * a.y + 2 * u * t * b.y + t * t * c.y,
    u * u * a.z + 2 * u * t * b.z + t * t * c.z,
  )
}

/** points that ride along a set of paths; one draw call */
function Flow({
  count,
  color,
  size,
  dot,
  at,
  speed,
  rate,
  motion,
  material,
}: {
  count: number
  color: string
  size: number
  dot: THREE.Texture
  at: (seed: number, t: number, out: THREE.Vector3) => void
  speed: number
  /** multiplies speed every frame */
  rate?: () => number
  motion: boolean
  material?: (mat: THREE.PointsMaterial) => void
}) {
  const ref = useRef<THREE.Points>(null)
  const { geo, mat, phase } = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    const mat = new THREE.PointsMaterial({
      color,
      size,
      map: dot,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    material?.(mat)
    const phase = Array.from({ length: count }, (_, i) => (i * 0.6180339) % 1)
    return { geo, mat, phase }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, color, size, dot])
  const v = useMemo(() => new THREE.Vector3(), [])
  const time = useRef(0)
  useFrame((_, dt) => {
    if (motion) time.current += dt * speed * (rate?.() ?? 1)
    const arr = geo.attributes.position.array as Float32Array
    for (let i = 0; i < count; i++) {
      at(i, (phase[i] + time.current) % 1, v)
      arr[i * 3] = v.x
      arr[i * 3 + 1] = v.y
      arr[i * 3 + 2] = v.z
    }
    geo.attributes.position.needsUpdate = true
  })
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />
}

/* ------------------------------------------------------------------- rack --- */

// the camera sits front-right, so 0 is a three-quarter view of the front
const TURN: Record<RackPart, number> = {
  rack: -0.1,
  compute: 0.15,
  // the spine, the manifolds and the bus bar live on the back
  power: Math.PI + 0.2,
  nvlink: Math.PI,
  cooling: Math.PI + 0.35,
}

export default function RackModel({ focus, slide, load, live, motion }: Props) {
  const m = useMaterials()
  const dot = useDot()
  const spine = useSpine()
  const root = useRef<THREE.Group>(null)
  const trays = useRef<(THREE.Group | null)[]>([])
  const s = useRef(slide)
  const turn = useRef(TURN[focus])
  const dim = useRef<Record<Cat, number>>({ compute: 1, nvlink: 1, cooling: 1, power: 1 })
  const flowMats = useRef<Record<Cat, [THREE.PointsMaterial, () => number][]>>({ compute: [], nvlink: [], cooling: [], power: [] })
  // what the load does to the parts: hot chips glow, the bus bar carries more current, the return line warms
  const state = useRef(rackAt(live.current))
  const warmFlow = useRef<THREE.PointsMaterial | null>(null)
  const drive = useMemo(
    () =>
      new Map<THREE.Material, () => number>([
        [m.compute.gpu, () => 0.3 + 0.7 * live.current],
        [m.nvlink.chip, () => 0.3 + 0.7 * live.current],
        [m.power.bar, () => 0.2 + state.current.kw / RACK_PEAK.kw],
        [m.cooling.warm, () => 0.25 + 0.9 * state.current.heat],
      ]),
    [m, live],
  )

  const cats: Record<Cat, THREE.Material[]> = useMemo(
    () => ({
      compute: Object.values(m.compute),
      nvlink: Object.values(m.nvlink),
      cooling: Object.values(m.cooling),
      power: Object.values(m.power),
    }),
    [m],
  )
  // each material's opacity and glow when its layer is simply on
  const base = useMemo(() => new Map([...Object.values(cats).flat()].map((mat) => [mat, mat.opacity])), [cats])
  const glow = useMemo(
    () =>
      new Map(
        Object.values(cats)
          .flat()
          .filter((mat): mat is THREE.MeshStandardMaterial => mat instanceof THREE.MeshStandardMaterial)
          .map((mat) => [mat, mat.emissiveIntensity]),
      ),
    [cats],
  )
  const lift = useRef<Record<Cat, number>>({ compute: 0, nvlink: 0, cooling: 0, power: 0 })

  useFrame((_, dt) => {
    const k = Math.min(1, dt * 5)
    live.current = motion ? live.current + (load - live.current) * Math.min(1, dt * 2.5) : load
    state.current = rackAt(live.current)
    // the return line runs barely warmer than the supply at idle, so it starts out the supply's colour
    const t = Math.max(0, (state.current.heat - 0.2) / 0.8)
    m.cooling.warm.emissive.lerpColors(COLD, WARM, t)
    m.cooling.warmHose.color.lerpColors(COLD, WARM, t)
    warmFlow.current?.color.lerpColors(COLD, WARM, t)
    s.current += (slide - s.current) * k
    turn.current += (TURN[focus] - turn.current) * Math.min(1, dt * 3)
    if (root.current) root.current.rotation.y = turn.current

    trays.current.forEach((g, i) => {
      if (!g) return
      const kind = SLOTS[i]
      const out = i === FEATURED ? 0.95 : kind === 'cmp' ? 0.1 + 0.08 * Math.sin(i * 1.7) : kind === 'sw' ? 0.06 : 0
      g.position.z = s.current * out
    })

    for (const c of Object.keys(cats) as Cat[]) {
      const target = focus === 'rack' || focus === c ? 1 : 0.12
      dim.current[c] += (target - dim.current[c]) * k
      // the picked layer also glows brighter than it does in the whole-rack view
      lift.current[c] += ((focus === c ? 1 : 0) - lift.current[c]) * k
      for (const mat of cats[c]) {
        mat.opacity = (base.get(mat) ?? 1) * dim.current[c]
        const ei = glow.get(mat as THREE.MeshStandardMaterial)
        if (ei !== undefined)
          (mat as THREE.MeshStandardMaterial).emissiveIntensity = ei * (1 + 1.2 * lift.current[c]) * (drive.get(mat)?.() ?? 1)
        // solids stay opaque (and sort cleanly) unless their layer is dimmed
        if (!(mat instanceof THREE.LineBasicMaterial)) {
          const see = dim.current[c] < 0.99
          if (mat.transparent !== see) {
            mat.transparent = see
            mat.depthWrite = !see
            mat.needsUpdate = true
          }
        }
      }
      for (const [mat, gain] of flowMats.current[c]) mat.opacity = dim.current[c] * gain()
    }
  })

  const register =
    (c: Cat, gain: () => number = () => 1) =>
    (mat: THREE.PointsMaterial) => {
      flowMats.current[c].push([mat, gain])
    }

  const supplyX = -0.58
  const returnX = 0.58
  const pipeZ = BACK + 0.06
  const liquid = SLOTS.map((t, i) => (t === 'cmp' || t === 'sw' ? yOf(i) : null)).filter((y): y is number => y !== null)
  const hoses = useMemo(() => {
    const mk = (x: number, to: number) => {
      const a = new Float32Array(liquid.length * 6)
      liquid.forEach((y, i) => a.set([x, y, pipeZ, to, y - U * 0.25, -0.3], i * 6))
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(a, 3))
      return g
    }
    return { cold: mk(supplyX, -0.2), warm: mk(returnX, 0.2) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <group ref={root} rotation={[0, TURN[focus], 0]}>
      {/* frame: four posts, a roof, a floor and a faint outline */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} position={[sx * 0.72, 0, sz * 0.82]} geometry={G.post} material={m.frame.post} />),
      )}
      {[1, -1].map((sy) => (
        <mesh key={sy} position={[0, sy * (H / 2 + 0.06), 0]} geometry={G.lid} material={m.frame.post} />
      ))}
      <lineSegments geometry={E.frame} material={m.frame.edge} />
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 0.745, 0, 0]} geometry={G.side} material={m.frame.side} />
      ))}

      {/* the trays */}
      {SLOTS.map((kind, i) =>
        kind === 'gap' ? null : (
          <group
            key={i}
            position={[0, yOf(i), 0]}
            ref={(g) => {
              trays.current[i] = g
            }}
          >
            {kind === 'cmp' && <ComputeTray m={m} labels={i === FEATURED && slide > 0.4 && (focus === 'rack' || focus === 'compute')} />}
            {kind === 'sw' && <SwitchTray m={m} />}
            {kind === 'pwr' && <Shelf m={m} />}
            {kind === 'net' && <Shelf m={m} net />}
          </group>
        ),
      )}

      {/* NVLink spine: copper from every compute tray to every switch tray */}
      <lineSegments geometry={spine.geo} material={m.nvlink.cable} />
      <Flow
        count={110}
        color={'#e9d5ff'}
        size={0.06}
        dot={dot}
        speed={0.35}
        // traffic follows load; at idle the spine all but stops
        rate={() => 0.08 + 0.92 * live.current}
        motion={motion}
        material={register('nvlink', () => 0.25 + 0.75 * live.current)}
        at={(i, t, out) => {
          const [a, b, c] = spine.curves[(i * 37) % spine.curves.length]
          bez(a, b, c, i % 2 ? t : 1 - t, out)
        }}
      />

      {/* coolant: cold supply up the left manifold, warm return down the right */}
      <mesh position={[supplyX, 0, pipeZ]} geometry={G.pipe} material={m.cooling.cold} />
      <mesh position={[returnX, 0, pipeZ]} geometry={G.pipe} material={m.cooling.warm} />
      <lineSegments geometry={hoses.cold} material={m.cooling.coldHose} />
      <lineSegments geometry={hoses.warm} material={m.cooling.warmHose} />
      <Flow
        count={34}
        color={C.cold}
        size={0.07}
        dot={dot}
        speed={0.12}
        motion={motion}
        material={register('cooling')}
        at={(_, t, out) => out.set(supplyX, -H / 2 + t * H, pipeZ)}
      />
      <Flow
        count={34}
        color={C.warm}
        size={0.07}
        dot={dot}
        speed={0.12}
        motion={motion}
        // the pumps run at a fixed rate, so load shows up as a hotter return, not faster flow
        material={(mat) => {
          warmFlow.current = mat
          register('cooling', () => 0.3 + 0.7 * state.current.heat)(mat)
        }}
        at={(_, t, out) => out.set(returnX, H / 2 - t * H, pipeZ)}
      />

      {/* DC bus bar down the middle of the back */}
      <mesh position={[0, 0, BACK + 0.015]} geometry={G.bar} material={m.power.bar} />

      {focus === 'nvlink' && <Label text="NVLink spine · copper" color={C.nvlink} pos={[0, H / 2 - 0.2, BACK - 0.5]} />}
      {focus === 'cooling' && (
        <>
          <Label text="cold supply" color={C.cold} pos={[supplyX, -H / 2 + 0.25, pipeZ - 0.25]} />
          <Label text="warm return" color={C.warm} pos={[returnX, H / 2 - 0.25, pipeZ - 0.25]} />
        </>
      )}
      {focus === 'power' && <Label text="DC bus bar" color={C.power} pos={[0, 0, BACK - 0.35]} />}
    </group>
  )
}
