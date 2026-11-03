import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react'
import { useThree } from '@react-three/fiber'
import { useReducedMotion } from 'framer-motion'
import type * as THREE from 'three'
import { View, PerspectiveCamera, OrbitControls } from '@react-three/drei'
import RackModel from '../three/RackModel'
import { Stage } from '../three/Scene'
import { RACK_LAYERS, RACK_PEAK, COOLANT_IN_C, rackAt, type RackPart, type RackState } from '../data/rack'
import '../styles/rack.css'

type Beat = { focus: RackPart; slide: number; load: number; ms: number }

// the tour: wake the rack up, open a tray, then follow the load to the back
const TOUR: Beat[] = [
  { focus: 'rack', slide: 0, load: 0.05, ms: 2500 },
  { focus: 'rack', slide: 0, load: 1, ms: 4000 },
  { focus: 'compute', slide: 1, load: 1, ms: 4500 },
  { focus: 'nvlink', slide: 0, load: 1, ms: 4500 },
  { focus: 'nvlink', slide: 0, load: 0.15, ms: 3500 },
  { focus: 'cooling', slide: 0, load: 0.15, ms: 2500 },
  { focus: 'cooling', slide: 0, load: 1, ms: 4500 },
  { focus: 'power', slide: 0, load: 1, ms: 4500 },
]
// how long the visitor has to leave it alone before the tour comes back
const QUIET_MS = 25_000

/** GB200 NVL72 in 3D: pick a layer to light it up, slide a tray out, push the load. */
export default function RackExplorer() {
  const reduce = useReducedMotion()
  const [focus, setFocus] = useState<RackPart>('rack')
  const [slide, setSlide] = useState(0)
  const [load, setLoad] = useState(0.6)
  const live = useRef(load)
  const layer = RACK_LAYERS.find((l) => l.id === focus)!
  const tour = useTour(!reduce, (b) => {
    setFocus(b.focus)
    setSlide(b.slide)
    setLoad(b.load)
  })

  const pick = (id: RackPart) => {
    setFocus(id)
    // the compute layer is about what's inside a tray, so open one
    if (id === 'compute' && slide < 0.5) setSlide(1)
  }

  return (
    <div
      className="rack"
      ref={tour.root}
      onPointerDown={tour.takeOver}
      onKeyDown={tour.takeOver}
    >
      <div className="rack__view-wrap panel ticks">
        <View className="rack__view">
          <PerspectiveCamera makeDefault position={[3.3, 2.0, 4.6]} fov={40} />
          <FitToView />
          <Stage accent="#00e5ff" sparkles={false} />
          <RackModel focus={focus} slide={slide} load={load} live={live} motion={!reduce} />
          <OrbitControls
            makeDefault
            target={[0, 0, 0]}
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 4}
            maxPolarAngle={Math.PI / 1.8}
          />
        </View>
        <Readouts live={live} only={1} className="rack__badge" />
        {tour.on ? (
          <span className="splat__hint rack__hint mono">
            <span className="rack__rec" /> Auto tour · click anything to take over
          </span>
        ) : (
          <span className="splat__hint rack__hint mono">
            GB200 NVL72 · drag to rotate
            {!reduce && (
              <button className="rack__play mono" onClick={tour.play}>
                ▶ Tour
              </button>
            )}
          </span>
        )}
      </div>

      <div className="rack__side panel ticks">
        <div className="estimator__gpus rack__layers" role="group" aria-label="Rack layer">
          {RACK_LAYERS.map((l) => {
            const on = l.id === focus
            return (
              <button
                key={l.id}
                className={`estimator__gpu mono ${on ? 'estimator__gpu--active' : ''}`}
                style={on ? { borderColor: l.accent, color: '#fff', boxShadow: `0 0 10px ${l.accent}55` } : undefined}
                onClick={() => pick(l.id)}
                aria-pressed={on}
              >
                <span className="estimator__gpu-dot" style={{ background: l.accent }} />
                {l.label}
              </button>
            )
          })}
        </div>

        <p className="rack__blurb">{layer.blurb}</p>

        <dl className="rack__facts">
          {layer.facts.map((f) => (
            <div key={f.k}>
              <dt className="mono">{f.k}</dt>
              <dd style={{ ['--c' as string]: layer.accent }}>{f.v}</dd>
            </div>
          ))}
        </dl>

        <div className="rack__load">
          <Readouts live={live} />
          <div className="anatomy__slider rack__slider rack__slider--load">
            <span className="mono">IDLE</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={load}
              onChange={(e) => setLoad(parseFloat(e.target.value))}
              aria-label="Rack load"
              aria-valuetext={`${Math.round(load * 100)}% load`}
            />
            <span className="mono">FULL</span>
          </div>
          <p className="rack__note">
            Peaks are NVIDIA’s. Idle draw (20% of peak), the ~85% of heat the liquid takes, and the coolant loop (180 L/min
            of water in at {COOLANT_IN_C} °C) are our estimates; everything scales linearly in between.
          </p>
        </div>

        <div className="anatomy__slider rack__slider">
          <span className="mono">RACKED</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={slide}
            onChange={(e) => setSlide(parseFloat(e.target.value))}
            aria-label="Slide the trays out"
          />
          <span className="mono">PULLED</span>
        </div>
      </div>
    </div>
  )
}

const READOUTS: { k: string; c: string; v: (s: RackState) => string; f: (s: RackState) => number }[] = [
  { k: 'Rack draw', c: '#ff7a00', v: (s) => `${s.kw.toFixed(0)} kW`, f: (s) => s.kw / RACK_PEAK.kw },
  { k: 'FP4 dense', c: '#00e5ff', v: (s) => `${s.pflops.toFixed(0)} PFLOPS`, f: (s) => s.pflops / RACK_PEAK.pflops },
  { k: 'NVLink traffic', c: '#a855ff', v: (s) => `${s.nvlinkTBs.toFixed(0)} TB/s`, f: (s) => s.nvlinkTBs / RACK_PEAK.nvlinkTBs },
  { k: 'Coolant out · est.', c: '#ff2d9b', v: (s) => `${s.coolantOutC.toFixed(1)} °C`, f: (s) => s.heat },
]

/** live numbers, read straight off the load the 3D rack is showing; written to the DOM without re-rendering */
function Readouts({ live, only, className = 'rack__readouts' }: { live: MutableRefObject<number>; only?: number; className?: string }) {
  const shown = READOUTS.slice(0, only)
  const vals = useRef<(HTMLElement | null)[]>([])
  const bars = useRef<(HTMLElement | null)[]>([])
  useEffect(() => {
    let raf = 0
    let last = -1
    const tick = () => {
      const l = live.current
      if (Math.abs(l - last) > 0.0005) {
        last = l
        const s = rackAt(l)
        shown.forEach((r, i) => {
          const v = vals.current[i]
          const b = bars.current[i]
          if (v) v.textContent = r.v(s)
          if (b) b.style.transform = `scaleX(${r.f(s)})`
        })
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live])

  const s = rackAt(live.current)
  return (
    <dl className={className} aria-hidden={only ? true : undefined}>
      {shown.map((r, i) => (
        <div key={r.k} style={{ ['--c' as string]: r.c }}>
          <dt className="mono">{r.k}</dt>
          <dd
            className="mono"
            ref={(el) => {
              vals.current[i] = el
            }}
          >
            {r.v(s)}
          </dd>
          <span className="rack__meter">
            <span
              ref={(el) => {
                bars.current[i] = el
              }}
              style={{ transform: `scaleX(${r.f(s)})` }}
            />
          </span>
        </div>
      ))}
    </dl>
  )
}

/**
 * Plays TOUR while the rack is on screen and the visitor has been quiet for
 * QUIET_MS. Any click or key inside the rack hands control back.
 */
function useTour(enabled: boolean, apply: (b: Beat) => void) {
  const root = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  const [beat, setBeat] = useState(0)
  const lastInput = useRef(-Infinity)
  const visible = useRef(false)
  const applyRef = useRef(apply)
  applyRef.current = apply

  // start (or resume) once the rack is in view and nobody has touched it lately
  useEffect(() => {
    if (!enabled || !root.current) return
    // watch the 3D view, not the whole block: on a phone the side panel sits below it,
    // and its text shouldn't change while someone is reading it
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting
      if (!e.isIntersecting) setOn(false)
    }, { threshold: 0.5 })
    io.observe(root.current.querySelector('.rack__view-wrap') ?? root.current)
    const id = setInterval(() => {
      if (visible.current && !document.hidden && performance.now() - lastInput.current > QUIET_MS) setOn(true)
    }, 500)
    return () => {
      io.disconnect()
      clearInterval(id)
    }
  }, [enabled])

  useEffect(() => {
    if (!on) return
    applyRef.current(TOUR[beat])
    const id = setTimeout(() => setBeat((b) => (b + 1) % TOUR.length), TOUR[beat].ms)
    return () => clearTimeout(id)
  }, [on, beat])

  const takeOver = useCallback(() => {
    lastInput.current = performance.now()
    setOn(false)
  }, [])
  // the tour button: start over from the top
  const play = useCallback(() => {
    lastInput.current = -Infinity
    setBeat(0)
    setOn(true)
  }, [])

  return { root, on: enabled && on, takeOver, play }
}

/** a phone-shaped view is narrow, so widen the lens to keep a pulled-out tray in frame */
function FitToView() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const { width, height } = useThree((s) => s.size)
  useEffect(() => {
    camera.fov = width / height < 0.9 ? 48 : 40
    camera.updateProjectionMatrix()
  }, [camera, width, height])
  return null
}
