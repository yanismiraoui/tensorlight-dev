import PageIntro from '../components/PageIntro'
import VendorShowcase from '../components/VendorShowcase'
import Compare from '../components/Compare'

export default function LineupPage() {
  return (
    <>
      <PageIntro eyebrow="The Lineup" title={<>The chips that train the world.</>}>
        From Ampere to Blackwell and AMD’s CDNA 3, these are the accelerators behind modern AI. Pick a
        model to inspect its silicon and specs, then see them all side by side.
      </PageIntro>
      <VendorShowcase vendor="NVIDIA" />
      <VendorShowcase vendor="AMD" />
      <Compare />
    </>
  )
}
