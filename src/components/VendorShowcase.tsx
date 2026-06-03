import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { View, PerspectiveCamera, Float, OrbitControls } from '@react-three/drei'
import GpuModel from '../three/GpuModel'
import { Stage } from '../three/Scene'
import { BY_VENDOR, GPU_FORM, type Vendor } from '../data/gpus'
import { Reveal } from './Reveal'

const META: Record<Vendor, { num: string; blurb: string; line: string }> = {
  NVIDIA: {
    num: '03',
    blurb:
      'The default platform for AI. From Ampere to Hopper to Blackwell, each generation roughly tripled effective training throughput — driven by lower-precision Tensor Cores, faster HBM, and the NVLink fabric that turns racks into one machine.',
    line: 'Ampere → Hopper → Blackwell',
  },
  AMD: {
    num: '04',
    blurb:
      'The challenger. CDNA 3 bets on chiplets and memory: the MI300X and MI325X ship with more HBM capacity and bandwidth than their NVIDIA contemporaries, targeting memory-bound inference and the open ROCm software stack.',
    line: 'CDNA 3 · Instinct',
  },
}

export default function VendorShowcase({ vendor }: { vendor: Vendor }) {
  const gpus = BY_VENDOR[vendor]
  const [idx, setIdx] = useState(0)
  const gpu = gpus[idx]
  const meta = META[vendor]
  const id = vendor.toLowerCase()

  return (
    <section id={id} className="section vendor">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">
            {meta.num} — {vendor}
          </span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2>
            {vendor}{' '}
            <span className="vendor__line mono">{meta.line}</span>
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p>{meta.blurb}</p>
        </Reveal>
      </div>

      {/* model selector */}
      <div className="vendor__tabs">
        {gpus.map((g, i) => (
          <button
            key={g.id}
            className={`vendor__tab ${i === idx ? 'vendor__tab--active' : ''}`}
            onClick={() => setIdx(i)}
            style={{ ['--c' as string]: g.accent }}
          >
            <span className="vendor__tab-name display">{g.name}</span>
            <span className="vendor__tab-year mono">{g.year}</span>
          </button>
        ))}
      </div>

      <div className="vendor__stage panel ticks">
        {/* 3D view */}
        <div className="vendor__view-wrap">
          <View className="vendor__view">
            <PerspectiveCamera makeDefault position={[0, 0.6, 6.2]} fov={40} />
            <Stage accent={gpu.accent} />
            <Float speed={1.3} rotationIntensity={0.3} floatIntensity={0.45}>
              <GpuModel key={gpu.id} accent={gpu.accent} spin={0.35} form={GPU_FORM[gpu.id] ?? 'sxm'} />
            </Float>
            <OrbitControls
              makeDefault
              target={[0, 0.05, 0]}
              enableZoom={false}
              enablePan={false}
              minPolarAngle={Math.PI / 3.4}
              maxPolarAngle={Math.PI / 1.9}
            />
          </View>
          <span className="vendor__diehint mono">{gpu.die} · {gpu.process}</span>
        </div>

        {/* details */}
        <AnimatePresence mode="wait">
          <motion.div
            key={gpu.id}
            className="vendor__detail"
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="vendor__detail-head">
              <h3 className="neon" style={{ color: gpu.accent }}>
                {gpu.name}
              </h3>
              <span className="chip" style={{ borderColor: gpu.accent, color: gpu.accent }}>
                {gpu.tag}
              </span>
            </div>

            <div className="vendor__headline">
              {Object.entries(gpu.headline).map(([k, v]) => (
                <div className="vendor__stat" key={k}>
                  <span className="mono vendor__stat-k">{k}</span>
                  <span className="vendor__stat-v">{v}</span>
                </div>
              ))}
            </div>

            <p className="vendor__blurb">{gpu.blurb}</p>

            <div className="vendor__bars">
              {gpu.specs
                .filter((s) => s.bar !== undefined)
                .map((s) => (
                  <div className="bar" key={s.label}>
                    <span className="bar__label mono">{s.label}</span>
                    <div className="bar__track">
                      <motion.span
                        className="bar__fill"
                        style={{ background: gpu.accent, boxShadow: `0 0 12px ${gpu.accent}` }}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (s.bar ?? 0) * 100)}%` }}
                        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                    <span className="bar__val mono">{s.value}</span>
                  </div>
                ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  )
}
