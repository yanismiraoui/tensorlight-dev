import { motion, useReducedMotion } from 'framer-motion'
import { View, Float, Grid, PerspectiveCamera, OrbitControls } from '@react-three/drei'
import GpuModel from '../three/GpuModel'
import { Stage } from '../three/Scene'

export default function Hero() {
  const reduce = useReducedMotion()
  return (
    <header id="top" className="hero">
      {/* full-bleed 3D view behind the headline */}
      <View className="hero__view">
        <PerspectiveCamera makeDefault position={[1.6, 2.1, 6.4]} fov={42} />
        <Stage accent="#00e5ff" />
        <group position={[1.5, 0.5, 0]}>
          <Float speed={reduce ? 0 : 1.4} rotationIntensity={reduce ? 0 : 0.25} floatIntensity={reduce ? 0 : 0.5}>
            <GpuModel accent="#00e5ff" spin={0} />
          </Float>
        </group>
        <OrbitControls
          makeDefault
          target={[1.5, 0.5, 0]}
          enableZoom={false}
          enablePan={false}
          autoRotate={!reduce}
          autoRotateSpeed={0.8}
          minPolarAngle={Math.PI / 3.4}
          maxPolarAngle={Math.PI / 1.9}
        />
        <Grid
          position={[0, -1.6, 0]}
          args={[30, 30]}
          cellSize={0.6}
          cellThickness={0.6}
          cellColor="#16365c"
          sectionSize={3}
          sectionThickness={1.1}
          sectionColor="#00e5ff"
          fadeDistance={26}
          fadeStrength={2}
          infiniteGrid
        />
      </View>

      <div className="hero__scrim" />

      <div className="hero__copy">
        <motion.span
          className="eyebrow"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
        >
          The chips that think
        </motion.span>

        <motion.h1
          className="hero__title"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="glitch-line">TENSORLIGHT</span>
          <span className="hero__title-sub">the anatomy of the AI GPU</span>
        </motion.h1>

        <motion.p
          className="hero__lede"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.5 }}
        >
          Every large language model on Earth is trained on a few square centimeters of silicon.
          Spin the chip, take it apart, and meet the NVIDIA and AMD accelerators powering the AI era.
        </motion.p>

        <motion.div
          className="hero__cta"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.7 }}
        >
          <a className="btn" href="#what">
            Start the teardown ↓
          </a>
          <span className="hero__hint mono">drag the chip to inspect</span>
        </motion.div>
      </div>

      <div className="hero__scroll mono">SCROLL</div>
    </header>
  )
}
