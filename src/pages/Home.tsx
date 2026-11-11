import Hero from '../components/Hero'
import WhatIsGpu from '../components/WhatIsGpu'
import MatmulTiles from '../components/MatmulTiles'
import NumbersStrip from '../components/NumbersStrip'
import ScaleLadder from '../components/ScaleLadder'
import ExploreHub from '../components/ExploreHub'

export default function Home() {
  return (
    <>
      <Hero />
      <WhatIsGpu />
      <MatmulTiles />
      <NumbersStrip />
      <ScaleLadder />
      <ExploreHub />
    </>
  )
}
