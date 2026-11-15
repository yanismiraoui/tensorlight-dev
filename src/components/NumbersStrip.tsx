import { useState } from 'react'
import { Figure } from './Figure'
import { Link } from 'react-router-dom'
import { Reveal } from './Reveal'
import { DEVICES } from '../data/hardware'

// a spread of chips: old and new datacenter parts, another vendor, a TPU, a gaming card, a desktop
const PICK = ['h100', 'b200', 'mi355x', 'ironwood', 'rtx-5090', 'mac-studio-m5-ultra']
const CHIPS = PICK.map((id) => DEVICES.find((d) => d.id === id)).filter((d): d is (typeof DEVICES)[number] => !!d)

const FORMATS = [
  { id: 'bf16', label: '16-bit', bytes: 2 },
  { id: 'fp8', label: '8-bit', bytes: 1 },
  { id: 'fp4', label: '4-bit', bytes: 0.5 },
] as const

const UNITS = [
  { u: 'GB', d: 'A billion bytes. A model’s weights take 2 bytes per parameter at 16-bit, so 80 GB holds about 40 billion of them.' },
  { u: 'TB/s', d: 'A trillion bytes per second: how fast the chip can read its own memory. Also written GB/s (1 TB/s = 1,000 GB/s).' },
  { u: 'TFLOPS', d: 'A trillion floating-point operations (one multiply or one add) per second. 1,000 TFLOPS = 1 PFLOPS.' },
  { u: 'FP16 · FP8 · FP4', d: 'How many bits store each number. Fewer bits: smaller model, faster maths, slightly rougher answers.' },
  { u: 'W', d: 'Watts of electrical power. All of it leaves the chip as heat that something has to carry away.' },
]

const round = (n: number) => (n >= 100 ? Math.round(n / 10) * 10 : n >= 10 ? Math.round(n) : Math.round(n * 10) / 10)
const num = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: n < 10 ? 2 : 0 })

/**
 * Spec sheets quote three numbers. This turns each into the thing it limits,
 * for a chip you pick: what fits, how fast it can be read, how much maths is left over.
 */
export default function NumbersStrip() {
  const [id, setId] = useState(CHIPS[0].id)
  const [fmt, setFmt] = useState<(typeof FORMATS)[number]['id']>('bf16')
  const chip = CHIPS.find((c) => c.id === id) ?? CHIPS[0]
  const f = FORMATS.find((x) => x.id === fmt)!

  const room = chip.memGB * chip.usable
  // the biggest model that fits, read once: one token's worth of work for one user
  const readMs = room / chip.bwTBs
  const passes = 1000 / readMs
  const tflops = chip[f.id]
  // operations the chip can do per byte it reads, against the 2 per parameter one user needs
  const perByte = tflops ? tflops / chip.bwTBs : null
  const need = 2 / f.bytes
  const users = perByte ? perByte / need : null

  return (
    <section id="numbers" className="section numbers">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">Reading the numbers</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2>
            Three numbers describe <span className="neon" style={{ color: 'var(--lime)' }}>every</span> chip.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p>
            Every spec sheet in this guide quotes the same three: how much memory, how fast it can be read, and how
            much arithmetic the chip can do. Pick a chip and see what each one buys.
          </p>
        </Reveal>
      </div>

      <Reveal>
        <Figure
          n="0.3"
          caption="Three spec-sheet numbers turned into what they limit: memory is the biggest model that fits, bandwidth caps tokens per second, and compute ÷ bandwidth says how many users can share each read before the maths becomes the limit."
        >
          <div className="numbers__box panel ticks">
            <div className="numbers__pick" role="group" aria-label="Chip">
              {CHIPS.map((c) => (
                <button
                  key={c.id}
                  className={`numbers__chip mono ${c.id === chip.id ? 'numbers__chip--on' : ''}`}
                  onClick={() => setId(c.id)}
                  aria-pressed={c.id === chip.id}
                >
                  {c.name.replace(' (512 GB)', '').replace('GeForce ', '')}
                </button>
              ))}
            </div>

            <div className="numbers__grid">
              <article className="numbers__card" style={{ ['--c' as string]: 'var(--violet)' }}>
                <span className="numbers__k mono">Memory · what fits</span>
                <strong className="numbers__v display">
                  {num(chip.memGB)} <small>GB</small>
                </strong>
                <p>
                  Room for a model of about <b>{num(round(room / 2))} billion</b> parameters at 16-bit, or{' '}
                  <b>{num(round(room * 2))} billion</b> squeezed to 4-bit.
                </p>
                <span className="numbers__how mono">
                  {num(chip.memGB)} GB × {Math.round(chip.usable * 100)}% usable ÷ 2 bytes each
                </span>
              </article>

              <article className="numbers__card numbers__card--key" style={{ ['--c' as string]: 'var(--cyan)' }}>
                <span className="numbers__k mono">Bandwidth · the speed limit</span>
                <strong className="numbers__v display">
                  {num(chip.bwTBs)} <small>TB/s</small>
                </strong>
                <p>
                  Reading the biggest model that fits takes <b>{num(round(readMs))} ms</b>, and it has to be read once per
                  token, so no user of that model gets more than about <b>{num(round(passes))} tokens a second</b>.
                </p>
                <span className="numbers__how mono">
                  {num(round(room))} GB ÷ {num(chip.bwTBs)} TB/s = {num(round(readMs))} ms
                </span>
              </article>

              <article className="numbers__card" style={{ ['--c' as string]: 'var(--magenta)' }}>
                <span className="numbers__k mono">Compute · what’s left over</span>
                <strong className="numbers__v display">
                  {tflops ? num(tflops) : '—'} <small>TFLOPS</small>
                </strong>
                <div className="numbers__fmt" role="group" aria-label="Number format">
                  {FORMATS.map((x) => (
                    <button
                      key={x.id}
                      className={`numbers__fmt-btn mono ${x.id === fmt ? 'numbers__fmt-btn--on' : ''}`}
                      onClick={() => setFmt(x.id)}
                      aria-pressed={x.id === fmt}
                    >
                      {x.label}
                    </button>
                  ))}
                </div>
                {users && perByte ? (
                  <>
                    <p>
                      That is <b>{num(round(perByte))} operations</b> for every byte it can read. One user needs{' '}
                      {num(need)}, so the arithmetic for roughly <b>{num(round(users))} users</b> fits in the time of one
                      pass.
                    </p>
                    <span className="numbers__how mono">
                      {num(tflops!)} TFLOPS ÷ {num(chip.bwTBs)} TB/s ÷ {num(need)} per byte
                    </span>
                  </>
                ) : (
                  <p>
                    {chip.vendor} publishes no {f.label} figure for this chip, so there’s nothing honest to compute here.
                    Try another format.
                  </p>
                )}
              </article>
            </div>

            <p className="numbers__moral">
              <span className="numbers__moral-k mono">The pattern</span>
              On every chip the middle number runs out first. Compute sits idle waiting for bytes, which is why servers
              batch many users into one pass, and why <Link to="/memory">memory</Link> gets its own stop. These are
              first-order ceilings; <Link to="/models">the estimator</Link> does the full sum.
            </p>
          </div>
        </Figure>
      </Reveal>

      <dl className="units">
        {UNITS.map((x) => (
          <div key={x.u} className="units__item">
            <dt className="mono">{x.u}</dt>
            <dd>{x.d}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
