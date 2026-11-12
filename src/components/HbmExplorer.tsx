import { useState } from 'react'
import { useReducedMotion } from '../lib/useReducedMotion'
import { View, PerspectiveCamera, OrbitControls } from '@react-three/drei'
import HbmStack from '../three/HbmStack'
import { Stage, FitToView } from '../three/Scene'
import { HBM_GENS, HBM_MODEL, stackAt } from '../data/hbm'
import { useTour } from '../lib/useTour'
import { useCanvas } from '../lib/canvasGate'
import TourHint from './TourHint'
import '../styles/hbm-explorer.css'

type Beat = { gen: number; explode: number; ms: number }

// the tour: pull the stack apart, then climb the generations and watch the lanes double
const TOUR: Beat[] = [
  { gen: 0, explode: 0, ms: 2500 },
  { gen: 0, explode: 0.8, ms: 3500 },
  { gen: 1, explode: 0.8, ms: 3000 },
  { gen: 2, explode: 0.8, ms: 3000 },
  { gen: 3, explode: 0.8, ms: 3000 },
  { gen: 4, explode: 0.8, ms: 4500 },
  { gen: 4, explode: 0, ms: 3000 },
]

const MAX = { gbs: 2500, gb: 48, ms: 40 }
const fmtBW = (gbs: number) => (gbs >= 1000 ? `${(gbs / 1000).toFixed(2)} TB/s` : `${Math.round(gbs)} GB/s`)

/** One HBM stack per generation, every number worked out from four published inputs. */
export default function HbmExplorer() {
  const reduce = useReducedMotion()
  useCanvas()
  const [gen, setGen] = useState(3)
  const [explode, setExplode] = useState(0.5)
  const tour = useTour(
    TOUR,
    !reduce,
    (b) => {
      setGen(b.gen)
      setExplode(b.explode)
    },
    '.hbmx__view-wrap',
  )
  const m = HBM_MODEL[gen]
  const g = HBM_GENS[gen]
  const s = stackAt(m)

  const rows = [
    { k: 'Bandwidth per stack', v: fmtBW(s.gbs), how: `${m.busBits} bits × ${m.pinGbps} Gb/s ÷ 8`, f: s.gbs / MAX.gbs },
    { k: 'Capacity per stack', v: `${s.gb} GB`, how: `${m.dies} dies × ${m.dieGb} Gb ÷ 8`, f: s.gb / MAX.gb },
    { k: 'Read every byte once', v: `${s.readMs.toFixed(0)} ms`, how: `${s.gb} GB ÷ ${fmtBW(s.gbs)}`, f: s.readMs / MAX.ms },
  ]

  return (
    <div className="hbmx" {...tour.bind}>
      <div className="hbmx__view-wrap panel ticks">
        <View className="hbmx__view tour-drag">
          <PerspectiveCamera makeDefault position={[3.2, 2.6, 5.4]} fov={40} />
          <FitToView narrow={44} />
          <Stage accent={g.accent} sparkles={false} />
          <HbmStack model={m} accent={g.accent} explode={explode} motion={!reduce} />
          <OrbitControls
            makeDefault
            enableZoom={false}
            enablePan={false}
            target={[0, 0.85, 0]}
            minPolarAngle={Math.PI / 5}
            maxPolarAngle={Math.PI / 1.9}
          />
        </View>
        <div className="hbmx__badge" aria-hidden style={{ ['--c' as string]: g.accent }}>
          <span className="mono">{g.name} · per stack</span>
          <strong className="display">{fmtBW(s.gbs)}</strong>
        </div>
        <TourHint tour={tour} idle="one line = 64 bits of bus · drag to rotate" />
      </div>

      <div className="hbmx__side panel ticks">
        <div className="estimator__gpus" role="group" aria-label="HBM generation">
          {HBM_GENS.map((x, i) => {
            const on = i === gen
            return (
              <button
                key={x.name}
                className={`estimator__gpu mono ${on ? 'estimator__gpu--active' : ''}`}
                style={on ? { borderColor: x.accent, color: '#fff', boxShadow: `0 0 10px ${x.accent}55` } : undefined}
                onClick={() => setGen(i)}
                aria-pressed={on}
              >
                <span className="estimator__gpu-dot" style={{ background: x.accent }} />
                {x.name}
              </button>
            )
          })}
        </div>

        <div className="hbmx__head">
          <span className="display hbmx__name" style={{ color: g.accent }}>
            {g.name}
          </span>
          <span className="mono hbmx__year">{g.year}</span>
        </div>
        <p className="hbmx__note">{m.note}</p>

        <dl className="hbmx__rows">
          {rows.map((r) => (
            <div key={r.k} style={{ ['--c' as string]: g.accent }}>
              <dt className="mono">{r.k}</dt>
              <dd>
                <span className="hbmx__v mono">{r.v}</span>
                <span className="hbmx__how mono">{r.how}</span>
              </dd>
              <span className="hbmx__meter">
                <span style={{ transform: `scaleX(${Math.min(1, r.f)})` }} />
              </span>
            </div>
          ))}
        </dl>
        <p className="hbmx__aside">
          That last row barely moved from 2016 to 2024: capacity grew about as fast as bandwidth. HBM4 is the first
          generation to cut it, by doubling the bus before the stacks grew taller. A GPU whose memory is full
          of weights needs about 24 ms to read them once (H100: 80 GB ÷ 3.35 TB/s), so no user gets tokens faster than
          that. That’s the memory wall.
        </p>

        <div className="anatomy__slider hbmx__slider">
          <span className="mono">STACKED</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explode}
            onChange={(e) => setExplode(parseFloat(e.target.value))}
            aria-label="Pull the dies apart"
          />
          <span className="mono">APART</span>
        </div>
      </div>
    </div>
  )
}
