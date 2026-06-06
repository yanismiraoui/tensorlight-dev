import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { View, PerspectiveCamera, OrbitControls } from '@react-three/drei'
import GpuModel from '../three/GpuModel'
import { Stage } from '../three/Scene'
import { PARTS, type Part } from '../data/gpus'
import { Reveal } from './Reveal'
import DeepDive from './DeepDive'

export default function Anatomy() {
  const reduce = useReducedMotion()
  const [explode, setExplode] = useState(0.35)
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
      <div className="anatomy__stage">
        {/* 3D exploded view (sticky on desktop) */}
        <div className="anatomy__view-wrap panel ticks">
          <View className="anatomy__view">
            <PerspectiveCamera makeDefault position={[3.0, 2.3, 5.0]} fov={40} />
            <Stage accent="#a855ff" sparkles={false} />
            <GpuModel accent="#a855ff" exploded={explode} spin={reduce ? 0 : 0.18} />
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
          <span className="anatomy__hint mono">drag to rotate · pull the slider to explode</span>
        </div>

        {/* parts list */}
        <div className="anatomy__parts">
          <Reveal>
            <p className="anatomy__lead">
              Tap any layer to open its deep dive — what it does, why it matters, and where it’s
              headed.
            </p>
          </Reveal>
          <div className="anatomy__list">
            {PARTS.map((p, i) => (
              <button key={p.id} className="part-row mono" onClick={() => setOpen(p)}>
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

      <DeepDive part={open} onClose={() => setOpen(null)} />
    </section>
  )
}
