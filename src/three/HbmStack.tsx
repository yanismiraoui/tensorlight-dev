import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Edges } from '@react-three/drei'
import { useReducedMotion } from 'framer-motion'
import * as THREE from 'three'

/** A stylized HBM stack: DRAM dies stacked on a base logic die, threaded by TSVs. */
export default function HbmStack({ accent = '#ff2d9b', layers = 8 }: { accent?: string; layers?: number }) {
  const g = useRef<THREE.Group>(null)
  const color = new THREE.Color(accent)
  const reduce = useReducedMotion()
  useFrame((_, dt) => {
    if (g.current && !reduce) g.current.rotation.y += dt * 0.3
  })

  const gap = 0.34
  return (
    <group ref={g} rotation={[0.2, 0.5, 0]} position={[0, -0.6, 0]}>
      {/* base logic die */}
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[2.0, 0.18, 2.0]} />
        <meshStandardMaterial color={'#10203a'} emissive={color} emissiveIntensity={0.25} metalness={0.4} roughness={0.5} />
        <Edges color={accent} />
      </mesh>

      {/* interposer hint */}
      <mesh position={[0, -0.24, 0]}>
        <boxGeometry args={[2.6, 0.08, 2.6]} />
        <meshStandardMaterial color={'#1c2336'} metalness={0.5} roughness={0.4} />
        <Edges color={accent} />
      </mesh>

      {/* stacked DRAM dies */}
      {Array.from({ length: layers }).map((_, i) => (
        <mesh key={i} position={[0, 0.15 + i * gap, 0]}>
          <boxGeometry args={[1.7, 0.2, 1.7]} />
          <meshStandardMaterial
            color={'#080a12'}
            emissive={color}
            emissiveIntensity={0.7 + (i / layers) * 0.6}
            metalness={0.55}
            roughness={0.3}
          />
          <Edges color={accent} />
        </mesh>
      ))}

      {/* TSVs — vertical vias threading the stack */}
      {[
        [-0.55, -0.55],
        [0.55, -0.55],
        [-0.55, 0.55],
        [0.55, 0.55],
        [0, 0],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.15 + (layers * gap) / 2 - 0.1, z]}>
          <cylinderGeometry args={[0.04, 0.04, layers * gap + 0.2, 8]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
