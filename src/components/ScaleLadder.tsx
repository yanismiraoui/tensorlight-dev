import { Link } from 'react-router-dom'
import { Figure } from './Figure'
import { Reveal } from './Reveal'
import { DEVICES } from '../data/hardware'
import { RACK_PEAK } from '../data/rack'

const h100 = DEVICES.find((d) => d.id === 'h100')!
const GPU_W = h100.watts ?? 700
const SERVER_W = 10_200 // NVIDIA DGX H100, eight GPUs: 10.2 kW maximum
const RACK_W = RACK_PEAK.kw * 1000
const CLUSTER_GPUS = 100_000
const RACKS = Math.ceil(CLUSTER_GPUS / 72)
const CLUSTER_W = RACKS * RACK_W
const HOME_W = 1200 // average US household draw, about 10,500 kWh a year
// energy of one multiply-add at peak: the whole board's watts ÷ multiply-adds per
// second, and TFLOPS counts each multiply-add as two FLOPs
const PJ = ((GPU_W / ((h100.bf16 ?? 989) * 1e12)) * 2) * 1e12

// the axis runs 100 W … 1 GW, one tick per power of ten
const LO = 2
const HI = 9
const at = (w: number) => ((Math.log10(w) - LO) / (HI - LO)) * 100
const TICKS = ['100 W', '1 kW', '10 kW', '100 kW', '1 MW', '10 MW', '100 MW', '1 GW']

const power = (w: number) =>
  w >= 1e6 ? `${Math.round(w / 1e6)} MW` : w >= 1e4 ? `${Math.round(w / 1000)} kW` : w >= 1000 ? `${(w / 1000).toFixed(1)} kW` : `${w} W`
const homes = (w: number) => {
  const n = w / HOME_W
  return n < 1 ? 'half a home' : `${n >= 1000 ? (Math.round(n / 1000) * 1000).toLocaleString('en-US') : n >= 20 ? Math.round(n / 10) * 10 : Math.round(n)} homes`
}

const RUNGS: {
  name: string
  what: string
  count: string
  w: number | null
  limit: string
  to: string
  go: string
  c: string
}[] = [
  {
    name: 'One multiply-add',
    what: 'a × b + c, the only thing a neural network asks for',
    count: `≈ ${PJ.toFixed(1)} picojoules`,
    w: null,
    limit: 'Nothing yet. It’s trivially cheap, until you need a quadrillion of them.',
    to: '/#matmul',
    go: 'Watch one',
    c: 'var(--lime)',
  },
  {
    name: 'One GPU',
    what: 'H100: 80 billion transistors on 814 mm² of silicon',
    count: '1 chip',
    w: GPU_W,
    limit: 'Memory bandwidth. The cores outrun the bytes.',
    to: '/anatomy',
    go: 'Take it apart',
    c: 'var(--violet)',
  },
  {
    name: 'One server',
    what: 'Eight GPUs sharing a chassis and a fast link',
    count: '8 GPUs',
    w: SERVER_W,
    limit: 'The links between GPUs. A model split eight ways waits on its slowest hop.',
    to: '/scaling',
    go: 'How they’re wired',
    c: 'var(--cyan)',
  },
  {
    name: 'One rack',
    what: 'GB200 NVL72: 72 GPUs that software treats as one',
    count: '72 GPUs',
    w: RACK_W,
    limit: 'Heat. Air can’t carry this much away, so water runs through every tray.',
    to: '/scaling',
    go: 'Open the rack',
    c: 'var(--magenta)',
  },
  {
    name: 'One cluster',
    what: `${CLUSTER_GPUS.toLocaleString('en-US')} GPUs in about ${RACKS.toLocaleString('en-US')} such racks`,
    count: '100,000 GPUs',
    w: CLUSTER_W,
    limit: 'Electricity. The grid connection, not the chips, decides when it switches on.',
    to: '/ecosystem',
    go: 'What holds it back',
    c: 'var(--amber)',
  },
]

/** The same operation at five scales, on one power axis, with what runs out at each. */
export default function ScaleLadder() {
  return (
    <section id="scale" className="section ladder">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">Powers of ten</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2>
            From one multiply to a <span className="neon" style={{ color: 'var(--amber)' }}>power plant</span>.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p>
            Everything in this guide is the same small operation, repeated. What changes with scale is which thing runs
            out first. Each step up is a later stop on the route.
          </p>
        </Reveal>
      </div>

      <Reveal>
        <Figure
          n="0.4"
          caption="From one multiply-add to a 100,000-GPU cluster, power on a logarithmic axis. Notice how the thing that runs out first changes at every rung."
        >
          <div className="ladder__box panel ticks">
            <ol className="ladder__rungs">
              {RUNGS.map((r, i) => (
                <li key={r.name} className="ladder__rung" style={{ ['--c' as string]: r.c }}>
                  <div className="ladder__id">
                    <span className="ladder__n mono">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <strong className="ladder__name display">{r.name}</strong>
                      <span className="ladder__what">{r.what}</span>
                    </div>
                  </div>
                  <div className="ladder__power">
                    <span className="ladder__w mono">{r.w ? power(r.w) : r.count}</span>
                    <span className="ladder__eq mono">{r.w ? `≈ ${homes(r.w)}` : 'whole-chip power, at peak'}</span>
                  </div>
                  <div className="ladder__axis" aria-hidden>
                    {r.w ? (
                      <>
                        <span className="ladder__fill" style={{ width: `${at(r.w)}%` }} />
                        <span className="ladder__dot" style={{ left: `${at(r.w)}%` }} />
                      </>
                    ) : (
                      <span className="ladder__off mono">far below the axis</span>
                    )}
                  </div>
                  <p className="ladder__limit">
                    <span className="mono">Runs out first</span>
                    {r.limit}{' '}
                    <Link to={r.to} className="ladder__go mono">
                      {r.go} →
                    </Link>
                  </p>
                </li>
              ))}
            </ol>
            <div className="ladder__scale mono" aria-hidden>
              {TICKS.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <p className="ladder__note">
              The power axis is logarithmic: each tick is ten times the one before. GPU and server figures are for the
              H100 and NVIDIA’s eight-GPU DGX; the rack is NVIDIA’s figure of about 120 kW for a GB200 NVL72. The multiply-add is the H100’s 700 W divided by its peak BF16 rate, so it includes the memory and wiring, not just the arithmetic. The cluster is our arithmetic
              ({RACKS.toLocaleString('en-US')} racks × {RACK_PEAK.kw} kW) and counts the computers only, before cooling
              and power-conversion losses. A US home averages about 1.2 kW.
            </p>
          </div>
        </Figure>
      </Reveal>
    </section>
  )
}
