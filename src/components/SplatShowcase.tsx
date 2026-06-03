import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Float } from '@react-three/drei'
import * as THREE from 'three'
import SplatModel from '../three/SplatModel'
import GpuModel from '../three/GpuModel'
import { Stage } from '../three/Scene'
import { Reveal } from './Reveal'

export default function SplatShowcase() {
  const [mode, setMode] = useState<'scanned' | 'schematic'>('scanned')

  return (
    <section id="scan" className="section">
      <div className="splat">
        <div className="splat__copy">
          <Reveal>
            <span className="eyebrow">Captured in 3D</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              A real GPU, rebuilt from <span className="neon" style={{ color: 'var(--magenta)' }}>light</span>.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              This isn’t a polygon model — it’s a <strong>3D Gaussian splat</strong>: roughly a
              quarter-million tiny, colored, semi-transparent blobs floating in space that together
              reconstruct a real graphics card. It was generated from a <em>single photograph</em> by
              VAST-AI’s TripoSplat and is rendered live in your browser. Drag to orbit it, then toggle
              to the schematic to compare this captured hardware with the idealized model used across
              the rest of the site.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="splat__toggle">
              <button className={`btn ${mode === 'scanned' ? 'btn--on' : ''}`} onClick={() => setMode('scanned')}>
                Scanned (splat)
              </button>
              <button className={`btn ${mode === 'schematic' ? 'btn--on' : ''}`} onClick={() => setMode('schematic')}>
                Schematic
              </button>
            </div>
          </Reveal>
        </div>

        <div className="splat__view-wrap panel ticks">
          {/* dedicated canvas so we can sit the dark card on a lighter backing */}
          <Canvas
            className="splat__canvas"
            camera={{ position: [0, 0.2, 4.4], fov: 42 }}
            dpr={[1, 1.8]}
            gl={{ alpha: true, antialias: true, toneMapping: THREE.NoToneMapping }}
          >
            <Stage accent="#ff2d9b" sparkles={mode === 'schematic'} />
            {mode === 'scanned' ? (
              <SplatModel />
            ) : (
              <Float speed={1.3} rotationIntensity={0.3} floatIntensity={0.5}>
                <GpuModel accent="#ff2d9b" spin={0} />
              </Float>
            )}
            <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.7} />
          </Canvas>
          <span className="splat__hint mono">
            drag to orbit · {mode === 'scanned' ? '262,144 gaussians' : 'procedural mesh'}
          </span>
        </div>
      </div>
    </section>
  )
}
