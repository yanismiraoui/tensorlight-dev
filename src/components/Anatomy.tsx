import { useState } from 'react'
import { Figure } from './Figure'
import { Link, useSearchParams } from 'react-router-dom'
import { useReducedMotion } from '../lib/useReducedMotion'
import { View, PerspectiveCamera, OrbitControls } from '@react-three/drei'
import GpuModel from '../three/GpuModel'
import { Stage } from '../three/Scene'
import { PARTS, type Part } from '../data/gpus'
import { Reveal } from './Reveal'
import DeepDive from './DeepDive'
import TourHint from './TourHint'
import { useTour } from '../lib/useTour'
import { useCanvas } from '../lib/canvasGate'

// One multiply-add, followed through the package in the order the data moves.
const JOURNEY: { part: string; k: string; d: string; to: string; go: string }[] = [
  {
    part: 'hbm',
    k: 'The weights wait in memory',
    d: 'Before anything is multiplied, the model’s numbers (its weights) sit in the HBM stacks beside the processor: 80 GB of them on an H100. No arithmetic happens here.',
    to: '/memory',
    go: 'How HBM is built',
  },
  {
    part: 'interposer',
    k: 'Across the interposer',
    d: 'To be used, a weight travels a few millimetres through the silicon baseplate into the processor. All of those wires together carry at most 3.35 TB/s on an H100. This is the narrowest point of the trip, and it sets the chip’s speed limit.',
    to: '/memory',
    go: 'Why this is the bottleneck',
  },
  {
    part: 'die',
    k: 'Into the die',
    d: 'The processor pulls weights in small tiles into its own fast on-chip memory, right beside the cores, so each one is fetched once and reused while it’s there.',
    to: '/#matmul',
    go: 'Watch the tiles move',
  },
  {
    part: 'tensor',
    k: 'The tensor cores multiply',
    d: 'This is the only stage that computes anything. A tensor core multiplies a small block of weights by a block of the input and adds up the result in one step. Everything else in the package moves data or heat.',
    to: '/inference',
    go: 'What that buys you',
  },
  {
    part: 'power',
    k: 'The heat leaves',
    d: 'Every operation ends as heat. At full load an H100 turns 700 W of electricity into heat on a patch of silicon about 3 cm across, and a cold plate has to carry it away as fast as it appears.',
    to: '/scaling',
    go: 'Cooling a whole rack',
  },
  {
    part: 'nvlink',
    k: 'On to the next GPU',
    d: 'A large model doesn’t fit on one chip. The result leaves through the high-speed links at the package edge for a neighbouring GPU, which runs the next part.',
    to: '/scaling',
    go: 'How GPUs are wired together',
  },
]

type Beat = { step: number | null; explode: number; ms: number }

// the tour: take the package apart, then follow the data through it
const TOUR: Beat[] = [
  { step: null, explode: 0, ms: 2500 },
  { step: null, explode: 0.75, ms: 2500 },
  ...JOURNEY.map((_, i) => ({ step: i, explode: 0.75, ms: 4200 })),
  { step: null, explode: 0.35, ms: 2500 },
]

export default function Anatomy() {
  const reduce = useReducedMotion()
  useCanvas()
  const [explode, setExplode] = useState(0.35)
  // the part lit up in 3D: the row under the pointer, or the tour's current stop
  const [focus, setFocus] = useState<string | null>(null)
  // where the journey is, and the part it keeps lit when the pointer leaves a row
  const [step, setStep] = useState(0)
  const [held, setHeld] = useState<string | null>(null)
  const go = (i: number) => {
    const n = (i + JOURNEY.length) % JOURNEY.length
    setStep(n)
    setHeld(JOURNEY[n].part)
    setFocus(JOURNEY[n].part)
    setExplode((e) => Math.max(e, 0.75))
  }
  const tour = useTour(
    TOUR,
    !reduce,
    (b) => {
      const part = b.step === null ? null : JOURNEY[b.step].part
      if (b.step !== null) setStep(b.step)
      setHeld(part)
      setFocus(part)
      setExplode(b.explode)
    },
    '.anatomy__view-wrap',
  )
  const here = JOURNEY[step]
  const lit = PARTS.find((p) => p.id === focus)
  // the open deep-dive lives in the URL (?part=hbm) so it's deep-linkable
  const [params, setParams] = useSearchParams()
  const open = PARTS.find((p) => p.id === params.get('part')) ?? null
  const setOpen = (p: Part | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (p) next.set('part', p.id)
        else next.delete('part')
        return next
      },
      { replace: true },
    )

  return (
    <section id="anatomy" className="section anatomy">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">Follow the data</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2>
            Follow one <span className="neon" style={{ color: 'var(--violet)' }}>multiply</span> through the package.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p>
            A model’s answer is billions of multiply-adds. Each one makes the same six-stage trip, and each stage is a
            part you can see. Step through it and the model lights up the part doing the work.
          </p>
        </Reveal>
      </div>

      <Figure
        n="1.1"
        caption="An accelerator package taken apart layer by layer. Pick a part to light it up and follow a number from the HBM stacks, across the interposer, into the compute die and back out as heat."
      >
        <div className="anatomy__stage" {...tour.bind}>
          {/* 3D exploded view (sticky on desktop) */}
          <div className="anatomy__view-wrap panel ticks">
            <View className="anatomy__view tour-drag">
              <PerspectiveCamera makeDefault position={[3.0, 2.3, 5.0]} fov={40} />
              <Stage accent="#a855ff" sparkles={false} />
              <GpuModel accent="#a855ff" exploded={explode} spin={reduce || focus ? 0 : 0.18} focus={focus} />
              <OrbitControls
                makeDefault
                target={[0, 0.3, 0]}
                enableZoom={false}
                enablePan={false}
                autoRotate={!reduce && explode < 0.05}
                autoRotateSpeed={0.6}
                minPolarAngle={Math.PI / 5}
                maxPolarAngle={Math.PI / 1.8}
              />
            </View>

            <div className="anatomy__slider">
              <span className="mono">ASSEMBLED</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => setExplode(parseFloat(e.target.value))}
                aria-label="Teardown amount"
              />
              <span className="mono">EXPLODED</span>
            </div>
            {lit && (
              <div className="anatomy__badge" aria-hidden>
                <span className="mono">{String(PARTS.indexOf(lit) + 1).padStart(2, '0')} · {lit.name}</span>
                <p>{lit.short}</p>
              </div>
            )}
            <TourHint tour={tour} idle="drag to rotate · pull the slider to explode" className="tour-hint--inline anatomy__hint" />
          </div>

          {/* parts list */}
          <div className="anatomy__parts">
            <div className="journey panel ticks">
              <ol className="journey__steps" aria-label="Stages of the trip">
                {JOURNEY.map((j, i) => (
                  <li key={j.part}>
                    <button
                      className={`journey__step mono ${i === step ? 'journey__step--on' : ''} ${i < step ? 'journey__step--done' : ''}`}
                      onClick={() => go(i)}
                      aria-current={i === step ? 'step' : undefined}
                      aria-label={`Stage ${i + 1}: ${j.k}`}
                    >
                      {i + 1}
                    </button>
                  </li>
                ))}
              </ol>
              <div className="journey__body" aria-live="polite">
                <span className="journey__k mono">
                  Stage {step + 1} of {JOURNEY.length} · {PARTS.find((p) => p.id === here.part)?.name}
                </span>
                <h3 className="journey__t display">{here.k}</h3>
                <p className="journey__d">{here.d}</p>
                <Link to={here.to} className="journey__more mono">
                  {here.go} →
                </Link>
              </div>
              <div className="journey__nav">
                <button className="btn journey__btn" onClick={() => go(step - 1)} disabled={step === 0}>
                  ← Back
                </button>
                <button className="btn btn--solid journey__btn" onClick={() => go(held === null ? step : step + 1)}>
                  {held === null ? 'Start the trip' : step === JOURNEY.length - 1 ? 'Start again ↺' : 'Next stage →'}
                </button>
              </div>
            </div>

            <Reveal>
              <h2 className="anatomy__h">Every layer, one at a time.</h2>
              <p className="anatomy__lead">
                Open any part for what it does, why it matters, and where it’s headed.
              </p>
            </Reveal>
            <div className="anatomy__list">
              {PARTS.map((p, i) => (
                <button
                  key={p.id}
                  className={`part-row mono ${focus === p.id ? 'part-row--active' : ''}`}
                  onClick={() => setOpen(p)}
                  onMouseEnter={() => !tour.on && setFocus(p.id)}
                  onMouseLeave={() => !tour.on && setFocus(held)}
                  onFocus={() => setFocus(p.id)}
                  onBlur={() => setFocus(held)}
                >
                  <span className="part-row__idx">{String(i + 1).padStart(2, '0')}</span>
                  <span className="part-row__name">{p.name}</span>
                  <span className="part-row__short">{p.short}</span>
                  <span className="part-row__go" aria-hidden>
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Figure>

      <div className="notice">
        <div className="notice__item" style={{ ['--c' as string]: 'var(--magenta)' }}>
          <span className="notice__k mono">Try this</span>
          <p>Step through all six stages and count how many do arithmetic. One does. The other five move bytes or heat.</p>
        </div>
        <div className="notice__item" style={{ ['--c' as string]: 'var(--cyan)' }}>
          <span className="notice__k mono">Then this</span>
          <p>Pull the slider to EXPLODED and rotate the package. The memory stacks sit beside the die, not on top of it: every weight has to cross the baseplate between them.</p>
        </div>
        <div className="notice__item" style={{ ['--c' as string]: 'var(--violet)' }}>
          <span className="notice__k mono">Why it matters</span>
          <p>Stage 2 is the slow one. The cores can multiply far faster than the interposer can deliver weights, which is why the next stop is about memory.</p>
        </div>
      </div>

      <DeepDive part={open} onClose={() => setOpen(null)} />
    </section>
  )
}
