import { Canvas } from '@react-three/fiber'
import { OrbitControls, Float } from '@react-three/drei'
import * as THREE from 'three'
import GpuModel from '../three/GpuModel'
import { Stage } from '../three/Scene'
import { Reveal } from './Reveal'

export default function SplatShowcase() {
  return (
    <section id="scan" className="section">
      <div className="splat">
        <div className="splat__copy">
          <Reveal>
            <span className="eyebrow">Built in 3D</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              Not a picture — a live <span className="neon" style={{ color: 'var(--magenta)' }}>model</span>.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              Every graphics card on this site is <strong>real-time 3D geometry</strong>, drawn in your
              browser with WebGL — no photographs, no pre-rendered images. This is the idealized
              schematic used throughout the rest of the page: drag to orbit it and look at the package,
              die, and memory stacks from any angle.
            </p>
          </Reveal>
        </div>

        <div className="splat__view-wrap panel ticks">
          <Canvas
            className="splat__canvas"
            camera={{ position: [0, 0.2, 4.4], fov: 42 }}
            dpr={[1, 1.8]}
            gl={{ alpha: true, antialias: true, toneMapping: THREE.NoToneMapping }}
          >
            <Stage accent="#ff2d9b" sparkles />
            <Float speed={1.3} rotationIntensity={0.3} floatIntensity={0.5}>
              <GpuModel accent="#ff2d9b" spin={0} />
            </Float>
            <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.7} />
          </Canvas>
          <span className="splat__hint mono">drag to orbit · real-time WebGL</span>
        </div>
      </div>
    </section>
  )
}
