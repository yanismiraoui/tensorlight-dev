import PageIntro from '../components/PageIntro'
import VendorShowcase from '../components/VendorShowcase'
import Timeline from '../components/Timeline'
import Compare from '../components/Compare'
import Sources from '../components/Sources'

export default function LineupPage() {
  return (
    <>
      <PageIntro eyebrow="The Lineup" title={<>The chips that train the world.</>}>
        From Ampere to Rubin and AMD’s CDNA 3 to CDNA 5, these are the accelerators behind modern AI. Pick a
        model to inspect its silicon and specs, then see them all side by side.
      </PageIntro>
      <VendorShowcase vendor="NVIDIA" />
      <VendorShowcase vendor="AMD" />
      <Timeline />
      <Compare />
      <Sources
        note="Figures are vendor “peak” marketing numbers for relative comparison, not procurement. Tensor throughput is quoted dense unless marked sparse; GB200 figures are per GPU. Power for Rubin and MI455X is estimated, since neither vendor publishes it (as of November 2026)."
        items={[
          { label: 'NVIDIA A100 / H100 / H200 / Blackwell architecture whitepapers', href: 'https://www.nvidia.com/en-us/data-center/' },
          { label: 'AMD Instinct MI300 / MI325 / CDNA datasheets', href: 'https://www.amd.com/en/products/accelerators/instinct.html' },
          { label: 'TechPowerUp GPU database (transistor counts, die sizes)', href: 'https://www.techpowerup.com/gpu-specs/' },
        ]}
      />
    </>
  )
}
