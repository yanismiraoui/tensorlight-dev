import { View, Float, Grid, PerspectiveCamera, OrbitControls } from '@react-three/drei'
import GpuModel from '../three/GpuModel'
import { Stage } from '../three/Scene'
import { useReducedMotion } from '../lib/useReducedMotion'
import { useCanvas } from '../lib/canvasGate'

/** The spinning chip behind the headline. Its own chunk, so the words never wait for the 3D engine. */
export default function HeroScene() {
  const reduce = useReducedMotion()
  useCanvas()
  return (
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
  )
}
