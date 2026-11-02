import { useEffect, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { useReducedMotion } from 'framer-motion'
import type * as THREE from 'three'
import { View, PerspectiveCamera, OrbitControls } from '@react-three/drei'
import RackModel from '../three/RackModel'
import { Stage } from '../three/Scene'
import { RACK_LAYERS, type RackPart } from '../data/rack'
import '../styles/rack.css'

/** GB200 NVL72 in 3D: pick a layer to light it up, slide a tray out to look inside. */
export default function RackExplorer() {
  const reduce = useReducedMotion()
  const [focus, setFocus] = useState<RackPart>('rack')
  const [slide, setSlide] = useState(0)
  const layer = RACK_LAYERS.find((l) => l.id === focus)!

  const pick = (id: RackPart) => {
    setFocus(id)
    // the compute layer is about what's inside a tray, so open one
    if (id === 'compute' && slide < 0.5) setSlide(1)
  }

  return (
    <div className="rack">
      <div className="rack__view-wrap panel ticks">
        <View className="rack__view">
          <PerspectiveCamera makeDefault position={[3.3, 2.0, 4.6]} fov={40} />
          <FitToView />
          <Stage accent="#00e5ff" sparkles={false} />
          <RackModel focus={focus} slide={slide} motion={!reduce} />
          <OrbitControls
            makeDefault
            target={[0, 0, 0]}
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 4}
            maxPolarAngle={Math.PI / 1.8}
          />
        </View>
        <span className="splat__hint mono">GB200 NVL72 · drag to rotate</span>
      </div>

      <div className="rack__side panel ticks">
        <div className="estimator__gpus rack__layers" role="group" aria-label="Rack layer">
          {RACK_LAYERS.map((l) => {
            const on = l.id === focus
            return (
              <button
                key={l.id}
                className={`estimator__gpu mono ${on ? 'estimator__gpu--active' : ''}`}
                style={on ? { borderColor: l.accent, color: '#fff', boxShadow: `0 0 10px ${l.accent}55` } : undefined}
                onClick={() => pick(l.id)}
                aria-pressed={on}
              >
                <span className="estimator__gpu-dot" style={{ background: l.accent }} />
                {l.label}
              </button>
            )
          })}
        </div>

        <p className="rack__blurb">{layer.blurb}</p>

        <dl className="rack__facts">
          {layer.facts.map((f) => (
            <div key={f.k}>
              <dt className="mono">{f.k}</dt>
              <dd style={{ ['--c' as string]: layer.accent }}>{f.v}</dd>
            </div>
          ))}
        </dl>

        <div className="anatomy__slider rack__slider">
          <span className="mono">RACKED</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={slide}
            onChange={(e) => setSlide(parseFloat(e.target.value))}
            aria-label="Slide the trays out"
          />
          <span className="mono">PULLED</span>
        </div>
      </div>
    </div>
  )
}

/** a phone-shaped view is narrow, so widen the lens to keep a pulled-out tray in frame */
function FitToView() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const { width, height } = useThree((s) => s.size)
  useEffect(() => {
    camera.fov = width / height < 0.9 ? 48 : 40
    camera.updateProjectionMatrix()
  }, [camera, width, height])
  return null
}
