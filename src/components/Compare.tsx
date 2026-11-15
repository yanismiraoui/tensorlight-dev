import { GPUS, COMPARE_ROWS } from '../data/gpus'
import { Figure } from './Figure'
import { Reveal } from './Reveal'
import { inWords, capital } from '../lib/words'

export default function Compare() {
  return (
    <section id="compare" className="section">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">The matrix</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2>Spec for spec.</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p>
            {capital(inWords(GPUS.length))} accelerators, side by side. Note how the recent leaps are about <em>memory</em> and{' '}
            <em>interconnect</em> as much as raw compute — the model got too big for the chip, so the
            chip grew to meet it.
          </p>
        </Reveal>
      </div>

      <Reveal>
        <Figure
          n="5.2"
          caption="Nine accelerators side by side, dense figures unless marked. Read the memory row across: AMD has put more memory on each GPU than its NVIDIA contemporary in every generation here."
        >
          <div className="compare-wrap panel ticks">
            <table className="compare">
              <thead>
                <tr>
                  <th className="compare__corner mono">METRIC</th>
                  {GPUS.map((g) => (
                    <th key={g.id} className="compare__head">
                      <span className="display compare__head-name" style={{ color: g.accent }}>
                        {g.name}
                      </span>
                      <span className="mono compare__head-vendor">{g.vendor}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map((row) => (
                  <tr key={row.label}>
                    <th scope="row" className="compare__metric mono">
                      {row.label}
                    </th>
                    {GPUS.map((g) => (
                      <td key={g.id} className="compare__cell">
                        {g.specs[row.key]?.value ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Figure>
      </Reveal>

      <Reveal delay={0.1}>
        <p className="compare__note mono">
          * Figures are vendor peak specs for relative comparison. Tensor throughput is dense unless
          marked sparse. GB200 figures are per GPU. Power for the 2026 parts (Rubin,
          MI455X) is estimated; neither vendor publishes it.
        </p>
      </Reveal>
    </section>
  )
}
