import { Link } from 'react-router-dom'
import { Reveal } from './Reveal'

const CARDS = [
  { to: '/anatomy', n: '01', title: 'Anatomy', desc: 'Tear down a datacenter GPU layer by layer — die, tensor cores, HBM, interconnect, power.', accent: '#a855ff' },
  { to: '/memory', n: '02', title: 'HBM Memory', desc: 'The bandwidth that feeds the cores. HBM2 → HBM4, and why memory is the real bottleneck.', accent: '#ff2d9b' },
  { to: '/lineup', n: '03', title: 'The Lineup', desc: 'A100 → H100 → H200 → GB200, and AMD’s MI300X / MI325X, compared spec for spec.', accent: '#00e5ff' },
  { to: '/ecosystem', n: '04', title: 'Ecosystem', desc: 'The companies, trends and bottlenecks behind every chip — from TSMC to Credo.', accent: '#76ff03' },
  { to: '/markets', n: '05', title: 'Markets', desc: 'Live stock trends of the companies building the AI hardware stack.', accent: '#ff7a00' },
]

export default function ExploreHub() {
  return (
    <section id="explore" className="section">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">Explore</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2>Five ways in.</h2>
        </Reveal>
      </div>
      <div className="hub">
        {CARDS.map((c, i) => (
          <Reveal key={c.to} delay={0.05 * i} className="hub__cell">
            <Link to={c.to} className="hub__card panel ticks" style={{ ['--c' as string]: c.accent }}>
              <span className="mono hub__n">{c.n}</span>
              <h3 className="hub__title">{c.title}</h3>
              <p className="hub__desc">{c.desc}</p>
              <span className="hub__go mono">Enter →</span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
