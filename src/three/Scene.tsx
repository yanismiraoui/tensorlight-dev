import { Suspense, type MutableRefObject } from 'react'
import { Canvas } from '@react-three/fiber'
import { View, Sparkles } from '@react-three/drei'
import { useReducedMotion } from 'framer-motion'
import * as THREE from 'three'

/**
 * One Canvas for the whole page. Every section mounts a drei <View> that
 * scissors a region of this single context — far cheaper than many canvases.
 */
export function SharedCanvas({ eventSource }: { eventSource: MutableRefObject<HTMLElement | null> }) {
  return (
    <Canvas
      className="gl-canvas"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: -1,
        pointerEvents: 'none',
      }}
      eventSource={eventSource as MutableRefObject<HTMLElement>}
      eventPrefix="client"
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.NoToneMapping,
      }}
    >
      <Suspense fallback={null}>
        <View.Port />
      </Suspense>
    </Canvas>
  )
}

/** Shared lighting rig + faint particles for use inside any <View>. */
export function Stage({ accent = '#00e5ff', sparkles = true }: { accent?: string; sparkles?: boolean }) {
  const reduce = useReducedMotion()
  return (
    <>
      <hemisphereLight args={['#9fc7ff', '#1a0a3e', 0.6]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 6, 3]} intensity={1.8} color={'#ffffff'} />
      <pointLight position={[-4, 2, -3]} intensity={45} color={accent} distance={16} />
      <pointLight position={[4, -1, 4]} intensity={32} color={'#ff2d9b'} distance={16} />
      <pointLight position={[0, 4, 2]} intensity={18} color={'#a855ff'} distance={14} />
      {sparkles && (
        <Sparkles count={40} scale={9} size={2} speed={reduce ? 0 : 0.3} color={accent} opacity={0.5} />
      )}
    </>
  )
}
