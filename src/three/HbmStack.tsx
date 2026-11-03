import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import type { HbmModel } from '../data/hbm'

// One HBM stack beside a GPU on a silicon interposer, built from the explorer's
// model: the number of DRAM dies, the number of bus lanes (one line per 64 bits)
// and the pulse speed (the pin rate) all come from it. Reads flow the way data
// really moves: down a TSV, through the base die, across the interposer, into the GPU.

type Props = {
  model: HbmModel
  accent: string
  /** 0 = stacked tight, 1 = dies pulled apart to show the TSVs */
  explode: number
  motion: boolean
}

const MAX_DIES = 16
const MAX_LANES = 32 // 2048 bits ÷ 64
const BITS_PER_LANE = 64
const PULSES_PER_LANE = 5

const STACK_X = -0.8
const GPU_X = 1.25
const DIE = 1.2 // die side
const T = 0.06 // DRAM die thickness
const BASE_Y = 0.08 // base logic die centre
const FIRST_Y = 0.2 // lowest DRAM die centre
const WIRE_Y = 0.02 // interposer traces
const pitchOf = (e: number) => 0.085 + e * 0.09

const laneXZ = (j: number): [number, number] => {
  const col = j % 8
  const row = Math.floor(j / 8)
  return [STACK_X - 0.385 + col * 0.11, -0.27 + row * 0.18]
}
// where lane j's trace lands on the GPU's edge
const laneZ = (j: number) => -0.62 + (1.24 * j) / (MAX_LANES - 1)

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const G = {
  substrate: box(4.4, 0.1, 2.4),
  interposer: box(3.9, 0.06, 1.9),
  base: box(DIE, 0.1, DIE),
  die: box(DIE, T, DIE),
  gpu: box(1.5, 0.16, 1.5),
}
const E = {
  die: new THREE.EdgesGeometry(G.die),
  base: new THREE.EdgesGeometry(G.base),
  gpu: new THREE.EdgesGeometry(G.gpu),
  interposer: new THREE.EdgesGeometry(G.interposer),
}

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

export default function HbmStack({ model, accent, explode, motion }: Props) {
  const dot = useDot()
  const color = useMemo(() => new THREE.Color(accent), [accent])

  const m = useMemo(() => {
    const solid = (c: string, e: string, ei: number, metal = 0.5, rough = 0.4) =>
      new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: ei, metalness: metal, roughness: rough })
    return {
      // glass dies, so the TSVs show through them
      die: Object.assign(solid('#080a12', accent, 0.45, 0.55, 0.3), { transparent: true, opacity: 0.5, depthWrite: false }),
      dieEdge: new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.85 }),
      base: solid('#10203a', accent, 0.25, 0.4, 0.5),
      gpu: solid('#080a12', '#00e5ff', 0.6, 0.3, 0.35),
      gpuEdge: new THREE.LineBasicMaterial({ color: '#00e5ff', transparent: true, opacity: 0.8 }),
      interposer: solid('#1c2336', '#000000', 0, 0.5, 0.4),
      frameEdge: new THREE.LineBasicMaterial({ color: '#5a6b92', transparent: true, opacity: 0.7 }),
      substrate: solid('#0b0e18', '#000000', 0, 0.3, 0.7),
      wire: new THREE.LineBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      pulse: new THREE.PointsMaterial({
        color: accent,
        size: 0.055,
        map: dot,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    }
    // the colour follows the generation every frame, so build these once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dot])

  // eased state: pitch, which dies and lanes are present, the generation's colour
  const pitch = useRef(pitchOf(explode))
  const dieVis = useRef(Array.from({ length: MAX_DIES }, (_, i) => (i < model.dies ? 1 : 0)))
  const laneVis = useRef(Array.from({ length: MAX_LANES }, (_, j) => (j < model.busBits / BITS_PER_LANE ? 1 : 0)))
  const time = useRef(0)
  const dies = useRef<(THREE.Group | null)[]>([])

  const wires = useMemo(() => {
    const g = new THREE.BufferGeometry()
    // each lane: TSV (2 verts) + under the base die (2) + across the interposer (2)
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_LANES * 3 * 6), 3))
    return g
  }, [])
  const pulses = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_LANES * PULSES_PER_LANE * 3), 3))
    return g
  }, [])

  useFrame((_, dt) => {
    const k = motion ? Math.min(1, dt * 4) : 1
    pitch.current += (pitchOf(explode) - pitch.current) * k
    const lanes = model.busBits / BITS_PER_LANE
    for (let i = 0; i < MAX_DIES; i++) dieVis.current[i] += ((i < model.dies ? 1 : 0) - dieVis.current[i]) * k
    for (let j = 0; j < MAX_LANES; j++) laneVis.current[j] += ((j < lanes ? 1 : 0) - laneVis.current[j]) * k
    for (const mat of [m.die, m.base]) mat.emissive.lerp(color, k)
    for (const mat of [m.dieEdge, m.wire, m.pulse]) mat.color.lerp(color, k)

    // dies: present ones stack up, missing ones shrink away at the top
    let top = BASE_Y
    dies.current.forEach((g, i) => {
      if (!g) return
      const v = dieVis.current[i]
      g.position.y = FIRST_Y + i * pitch.current
      g.scale.set(v, Math.max(0.001, v), v)
      g.visible = v > 0.01
      if (v > 0.5) top = g.position.y
    })

    // TSVs and traces
    const w = wires.attributes.position.array as Float32Array
    for (let j = 0; j < MAX_LANES; j++) {
      const v = laneVis.current[j]
      const [x, z] = laneXZ(j)
      const tz = laneZ(j)
      const yTop = BASE_Y + (top - BASE_Y) * v
      const xEnd = STACK_X + DIE / 2 + (GPU_X - 0.75 - STACK_X - DIE / 2) * v
      w.set([x, BASE_Y, z, x, yTop, z, x, WIRE_Y, z, STACK_X + DIE / 2, WIRE_Y, tz, STACK_X + DIE / 2, WIRE_Y, tz, xEnd, WIRE_Y, tz], j * 18)
    }
    wires.attributes.position.needsUpdate = true

    // reads: from a die, down its TSV, under the base die, across to the GPU
    if (motion) time.current += dt * model.pinGbps * 0.05
    const p = pulses.attributes.position.array as Float32Array
    for (let j = 0; j < MAX_LANES; j++) {
      const [x, z] = laneXZ(j)
      const tz = laneZ(j)
      for (let q = 0; q < PULSES_PER_LANE; q++) {
        const n = j * PULSES_PER_LANE + q
        if (laneVis.current[j] < 0.5) {
          p.set([0, -50, 0], n * 3)
          continue
        }
        const y0 = FIRST_Y + ((n * 7) % model.dies) * pitch.current
        const a = y0 - WIRE_Y
        const b = Math.hypot(STACK_X + DIE / 2 - x, tz - z)
        const c = GPU_X - 0.75 - STACK_X - DIE / 2
        let s = ((q / PULSES_PER_LANE + ((j * 0.37) % 1) + time.current) % 1) * (a + b + c)
        if (s < a) p.set([x, y0 - s, z], n * 3)
        else if ((s -= a) < b) {
          const f = s / b
          p.set([x + (STACK_X + DIE / 2 - x) * f, WIRE_Y, z + (tz - z) * f], n * 3)
        } else p.set([STACK_X + DIE / 2 + (s - b), WIRE_Y, tz], n * 3)
      }
    }
    pulses.attributes.position.needsUpdate = true
  })

  const labels = explode > 0.35
  const topY = FIRST_Y + (model.dies - 1) * pitchOf(explode)

  return (
    <group position={[-0.2, 0, 0]}>
      <mesh position={[0.2, -0.13, 0]} geometry={G.substrate} material={m.substrate} />
      <mesh position={[0.2, -0.03, 0]} geometry={G.interposer} material={m.interposer} />
      <lineSegments position={[0.2, -0.03, 0]} geometry={E.interposer} material={m.frameEdge} />

      <mesh position={[GPU_X, 0.08, 0]} geometry={G.gpu} material={m.gpu} />
      <lineSegments position={[GPU_X, 0.08, 0]} geometry={E.gpu} material={m.gpuEdge} />

      <mesh position={[STACK_X, BASE_Y, 0]} geometry={G.base} material={m.base} />
      <lineSegments position={[STACK_X, BASE_Y, 0]} geometry={E.base} material={m.dieEdge} />

      {Array.from({ length: MAX_DIES }, (_, i) => (
        <group
          key={i}
          position={[STACK_X, FIRST_Y + i * pitch.current, 0]}
          ref={(g) => {
            dies.current[i] = g
          }}
        >
          <mesh geometry={G.die} material={m.die} />
          <lineSegments geometry={E.die} material={m.dieEdge} />
        </group>
      ))}

      <lineSegments geometry={wires} material={m.wire} frustumCulled={false} />
      <points geometry={pulses} material={m.pulse} frustumCulled={false} />

      <Label text="GPU" color="#00e5ff" pos={[GPU_X, 0.4, 0.4]} />
      {labels && (
        <>
          <Label text={`${model.dies} DRAM dies`} color={accent} pos={[STACK_X, topY + 0.25, 0]} />
          <Label text={`${model.busBits}-bit bus · TSVs`} color={accent} pos={[STACK_X + 0.2, (topY + BASE_Y) / 2 + 0.15, 0.7]} />
          <Label text="base logic die" color={accent} pos={[STACK_X - 0.35, BASE_Y, 0.75]} />
          <Label text="silicon interposer" color="#9fb0d0" pos={[0.3, -0.05, 1.05]} />
        </>
      )}
    </group>
  )
}

function Label({ text, color, pos }: { text: string; color: string; pos: [number, number, number] }) {
  return (
    <Html position={pos} center distanceFactor={4} zIndexRange={[20, 0]} occlude={false} wrapperClass="scene-label">
      <div className="part-label" style={{ ['--c' as string]: color }}>
        <span className="part-label__dot" />
        <span className="part-label__name">{text}</span>
      </div>
    </Html>
  )
}
