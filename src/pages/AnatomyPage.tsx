import PageIntro from '../components/PageIntro'
import Anatomy from '../components/Anatomy'

export default function AnatomyPage() {
  return (
    <>
      <PageIntro eyebrow="Teardown" title={<>What is it made of?</>}>
        A datacenter GPU is not one chip but a whole package: a processor die, towers of memory, a
        silicon baseplate, gold interconnects, and a power-and-cooling system to tame a kilowatt of
        heat. Pull the teardown slider, rotate it, and open any layer.
      </PageIntro>
      <Anatomy />
    </>
  )
}
