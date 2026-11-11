import PageIntro from '../components/PageIntro'
import Anatomy from '../components/Anatomy'

export default function AnatomyPage() {
  return (
    <>
      <PageIntro eyebrow="Teardown" title={<>What is it made of?</>}>
        A datacenter GPU is not one chip but a package: a processor die, towers of memory, a silicon
        baseplate wiring them together, and a power-and-cooling system built to remove a kilowatt of
        heat. Follow a single multiply through it, then open any layer.
      </PageIntro>
      <Anatomy />
    </>
  )
}
