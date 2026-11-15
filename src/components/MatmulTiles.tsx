import { useEffect, useState } from 'react'
import { Figure } from './Figure'
import { useTour } from '../lib/useTour'
import TourHint from './TourHint'
import TryThis from './TryThis'
import { useReducedMotion } from '../lib/useReducedMotion'
import { Reveal } from './Reveal'
import { Gloss } from './Gloss'

// How a GPU runs C = A × B. The output is cut into tiles and every tile goes
// to its own Streaming Multiprocessor, so they all compute at once. Each SM
// walks along the shared dimension in blocks: load a block of A and a block of
// B into on-chip memory, multiply them on the Tensor Cores, accumulate, move on.
// A tile of size t reuses every loaded value t times, so bigger tiles mean more
// math per byte fetched from HBM.

const N = 16 // matrix side, in cells
const CELL = 13
const GAP = 30
const M = N * CELL // matrix side, px
const OX = 34 // left margin for labels
const OY = 26
const SIZE = OX + M + GAP + M + 6
const SVG_H = OY + M + GAP + M + 32

const TILES = [2, 4, 8]
// the tour: one pass at each tile size, long enough to finish it (900 ms a block, 1.6 s on the finished tile)
const TOUR = [
  { t: 4, ms: 5600 },
  { t: 8, ms: 3800 },
  { t: 2, ms: 9200 },
]

export default function MatmulTiles() {
  const reduce = useReducedMotion()
  const [t, setT] = useState(4)
  const [k, setK] = useState(0) // completed k-blocks
  const [playing, setPlaying] = useState(false)
  const [focus, setFocus] = useState({ i: 1, j: 2 })

  const steps = N / t
  const tilesPerSide = N / t

  // plays itself while on screen and left alone (never for reduced motion)
  const tour = useTour(TOUR, !reduce, (b) => {
    pickT(b.t)
    setPlaying(true)
  })

  useEffect(() => {
    if (!playing) return
    const id = setTimeout(() => {
      if (k >= steps) {
        setK(0)
      } else setK((v) => v + 1)
    }, k >= steps ? 1600 : 900)
    return () => clearTimeout(id)
  }, [playing, k, steps])

  const pickT = (v: number) => {
    setT(v)
    setK(0)
    setFocus({ i: Math.min(1, N / v - 1), j: Math.min(2, N / v - 1) })
  }

  const ax = OX
  const ay = OY + M + GAP
  const bx = OX + M + GAP
  const by = OY
  const cx = bx
  const cy = ay

  const active = k < steps ? k : -1 // block currently being loaded
  const frac = Math.min(k, steps) / steps

  const macs = N * N * N
  const reuse = t
  const loadsNaive = 2 * N * N * N
  const loadsTiled = (2 * N * N * N) / t

  return (
    <section id="matmul" className="section">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">Why matrices</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2>
            One multiply, <span className="neon" style={{ color: 'var(--magenta)' }}>tiled</span> across the chip.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p>
            <Gloss>
              Nearly all of a transformer’s work is matrix multiplication: activations times weights, layer after layer.
              Every output value is a dot product of one row and one column, and none depends on another. A GPU exploits
              that by cutting the output into tiles and handing each tile to its own Streaming Multiprocessor. Every tile
              then marches along the shared dimension in lockstep, feeding blocks of A and B into its Tensor Cores.
            </Gloss>
          </p>
        </Reveal>
      </div>

      <Reveal delay={0.12}>
        <Figure
          n="0.2"
          caption="One matrix multiply cut into output tiles, one tile per Streaming Multiprocessor. Bigger tiles mean fewer trips to memory for the same work: every block of A and B fetched is reused across a whole tile."
        >
          <div className="viz panel ticks matmul" {...tour.bind}>
            <div className="matmul__body">
              <svg
                viewBox={`0 0 ${SIZE} ${SVG_H}`}
                className="matmul__svg"
                role="img"
                aria-label={`Matrix multiply C = A × B, ${N} by ${N}, split into ${tilesPerSide * tilesPerSide} tiles of ${t} by ${t}. Step ${Math.min(k, steps)} of ${steps}.`}
              >
                {/* labels */}
                <text x={ax + M / 2} y={ay + M + 20} className="matmul__label" textAnchor="middle">
                  A · activations
                </text>
                <text x={bx + M / 2} y={by - 10} className="matmul__label" textAnchor="middle">
                  B · weights
                </text>
                <text x={cx + M / 2} y={cy + M + 20} className="matmul__label" textAnchor="middle">
                  C = A × B
                </text>

                {/* A: rows of the output tile, columns = shared dim */}
                {Array.from({ length: N * N }, (_, n) => {
                  const r = Math.floor(n / N)
                  const c = n % N
                  const inStrip = active >= 0 && Math.floor(c / t) === active
                  const inFocus = Math.floor(r / t) === focus.i
                  return (
                    <rect
                      key={`a${n}`}
                      x={ax + c * CELL + 1}
                      y={ay + r * CELL + 1}
                      width={CELL - 2}
                      height={CELL - 2}
                      rx={1.5}
                      className={`matmul__cell ${inStrip ? 'matmul__cell--a' : ''} ${inStrip && inFocus ? 'matmul__cell--hot' : ''}`}
                    />
                  )
                })}
                {/* B: rows = shared dim, columns of the output tile */}
                {Array.from({ length: N * N }, (_, n) => {
                  const r = Math.floor(n / N)
                  const c = n % N
                  const inStrip = active >= 0 && Math.floor(r / t) === active
                  const inFocus = Math.floor(c / t) === focus.j
                  return (
                    <rect
                      key={`b${n}`}
                      x={bx + c * CELL + 1}
                      y={by + r * CELL + 1}
                      width={CELL - 2}
                      height={CELL - 2}
                      rx={1.5}
                      className={`matmul__cell ${inStrip ? 'matmul__cell--b' : ''} ${inStrip && inFocus ? 'matmul__cell--hot' : ''}`}
                    />
                  )
                })}

                {/* C tiles */}
                {Array.from({ length: tilesPerSide * tilesPerSide }, (_, n) => {
                  const i = Math.floor(n / tilesPerSide)
                  const j = n % tilesPerSide
                  const isFocus = i === focus.i && j === focus.j
                  return (
                    <g key={`c${n}`} onMouseEnter={() => setFocus({ i, j })} onFocus={() => setFocus({ i, j })} tabIndex={0} className="matmul__tile">
                      <rect
                        x={cx + j * t * CELL + 1}
                        y={cy + i * t * CELL + 1}
                        width={t * CELL - 2}
                        height={t * CELL - 2}
                        rx={2}
                        fill={`rgba(0, 229, 255, ${0.06 + 0.6 * frac})`}
                        className="matmul__tilefill"
                      />
                      {t >= 4 && (
                        <text x={cx + j * t * CELL + (t * CELL) / 2} y={cy + i * t * CELL + (t * CELL) / 2 + 4} className="matmul__sm" textAnchor="middle">
                          SM{n + 1}
                        </text>
                      )}
                      {isFocus && (
                        <rect
                          x={cx + j * t * CELL}
                          y={cy + i * t * CELL}
                          width={t * CELL}
                          height={t * CELL}
                          rx={2}
                          className="matmul__focus"
                        />
                      )}
                    </g>
                  )
                })}

                {/* guides from the focused tile back to its row-block of A and column-block of B */}
                <rect x={ax - 2} y={ay + focus.i * t * CELL - 1} width={M + 4} height={t * CELL + 2} className="matmul__guide" />
                <rect x={bx + focus.j * t * CELL - 1} y={by - 2} width={t * CELL + 2} height={M + 4} className="matmul__guide" />
              </svg>

              <div className="matmul__side">
                <div className="estimator__field">
                  <span className="estimator__field-head mono">
                    <span className="viz__head-label">
                      Tile size <strong>{t} × {t}</strong>
                    </span>
                  </span>
                  <div className="seg" role="group" aria-label="Tile size">
                    {TILES.map((v) => (
                      <button
                        key={v}
                        className={`seg__btn mono ${v === t ? 'seg__btn--on' : ''}`}
                        style={v === t ? { borderColor: 'var(--magenta)', color: '#fff', boxShadow: 'inset 0 -2px 0 var(--magenta)' } : undefined}
                        onClick={() => pickT(v)}
                        aria-pressed={v === t}
                      >
                        {v}×{v}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ring__buttons matmul__buttons">
                  <button className="btn ring__btn" onClick={() => setPlaying((v) => !v)}>
                    {playing ? 'Pause' : 'Play'}
                  </button>
                  <button
                    className="btn ring__btn"
                    onClick={() => {
                      setPlaying(false)
                      setK((v) => (v >= steps ? 0 : v + 1))
                    }}
                  >
                    Step →
                  </button>
                </div>

                <div className="matmul__progress mono">
                  <span>
                    {k >= steps ? 'Tile complete' : `Loading block ${k + 1} of ${steps}`}
                  </span>
                  <span className="matmul__track">
                    <span style={{ width: `${frac * 100}%` }} />
                  </span>
                </div>

                <dl className="matmul__stats">
                  <div>
                    <dt className="mono">SMs working at once</dt>
                    <dd>{tilesPerSide * tilesPerSide}</dd>
                  </div>
                  <div>
                    <dt className="mono">Reuse of each loaded value</dt>
                    <dd>{reuse}×</dd>
                  </div>
                  <div>
                    <dt className="mono">Values fetched from memory</dt>
                    <dd>
                      {loadsTiled.toLocaleString()} <span className="matmul__vs">vs {loadsNaive.toLocaleString()} untiled</span>
                    </dd>
                  </div>
                </dl>

                <p className="matmul__note">
                  Bigger tiles mean fewer, busier SMs but less traffic to memory: every value pulled in is used {t} times instead of once. Real
                  kernels use tiles around 128 × 128 for exactly this reason. Hover any output tile to see which slices of A and B it needs.
                </p>
              </div>
            </div>
            <p className="estimator__foot mono">
              {N}×{N} toy matrices: {macs.toLocaleString()} multiply-adds either way. Only the data movement changes. In a real H100 kernel the
              output is thousands of tiles spread over 132 SMs, and each SM’s four Tensor Cores consume small blocks per instruction.
            </p>
            <TourHint tour={tour} idle="Pick a tile size, play or step" className="tour-hint--inline" />
          </div>
        </Figure>
      </Reveal>
      <TryThis
        items={[
          { k: 'Try this', text: 'Pick 2 × 2 tiles and press play. Sixty-four SMs each work on a tiny tile, and every value they load is used only twice.' },
          { k: 'Then this', text: 'Switch to 8 × 8. Four SMs now do the same multiply-adds, but “Values fetched from memory” drops to a quarter: each loaded value feeds eight results.' },
          { k: 'Why it matters', text: 'The arithmetic never changed, only the traffic to memory did. That is the whole guide in one picture: speed is set by how few bytes you have to move.' },
        ]}
      />
    </section>
  )
}
