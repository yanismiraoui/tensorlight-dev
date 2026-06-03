import { Component, Suspense, type ReactNode } from 'react'
import { Splat } from '@react-three/drei'
import GpuModel from './GpuModel'

/** Catches a failed splat load (missing file / WebGL issue) and shows the
 *  procedural model instead, so the page never breaks. */
class SplatBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

type Props = {
  src?: string
  scale?: number
  rotation?: [number, number, number]
  position?: [number, number, number]
}

/** Photogrammetric 3D Gaussian-splat of a real GPU (generated via TripoSplat). */
export default function SplatModel({
  src = '/splats/gpu.splat',
  scale = 3.2,
  rotation = [Math.PI / 2, 0, 0],
  position = [0, 0.1, 0],
}: Props) {
  return (
    <SplatBoundary fallback={<GpuModel accent="#00e5ff" spin={0.3} />}>
      <Suspense fallback={null}>
        <group rotation={rotation} position={position} scale={scale}>
          <Splat src={src} />
        </group>
      </Suspense>
    </SplatBoundary>
  )
}
